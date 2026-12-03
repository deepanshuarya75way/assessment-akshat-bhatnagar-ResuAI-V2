import json
import re

from sqlalchemy.orm import Session

from app.repositories.ats_match import ATSMatchRepository
from app.repositories.job_repository import JobRepository
from app.repositories.resume_repository import ResumeRepository
from app.services.ats_scoring import match_resume_to_job
from app.services.service_container import ServiceContainer


def _resume_to_text(parsed_resume) -> str:
    """Convert parsed resume data into text for keyword and semantic matching."""
    if isinstance(parsed_resume, str):
        return parsed_resume

    if hasattr(parsed_resume, "model_dump"):
        parsed_resume = parsed_resume.model_dump()
    elif hasattr(parsed_resume, "dict") and not isinstance(parsed_resume, dict):
        parsed_resume = parsed_resume.dict()

    if isinstance(parsed_resume, dict):
        return json.dumps(parsed_resume, ensure_ascii=False, default=str)

    return str(parsed_resume)


def _get_requirements(skills_required, job_description) -> list[str]:
    """Extract a list of job requirements from the stored job fields."""
    if isinstance(skills_required, list):
        requirements = skills_required

    elif isinstance(skills_required, str):
        try:
            parsed = json.loads(skills_required)
            requirements = parsed if isinstance(parsed, list) else []
        except json.JSONDecodeError:
            requirements = re.split(r"[,;\n]+", skills_required)

    else:
        requirements = []

    requirements = [
        str(item).strip()
        for item in requirements
        if str(item).strip()
    ]

    if not requirements and job_description:
        requirements = re.split(r"(?<=[.!?])\s+", job_description)
        requirements = [
            item.strip()
            for item in requirements
            if item.strip()
        ]

    return requirements


class ATSMatchingService:
    
    @staticmethod
    def match_resume_with_job(
        db: Session,
        user_id: int,
        resume_id: int,
        job_id: int,
    ):
        print('************************************************************************************')
        print("------------",user_id,job_id,resume_id)
        print(db.bind.url)
        resume = ResumeRepository.get_by_id(
            db,
            resume_id,
            user_id,
        )
        print(resume)
        print('*************************************************************************************')
        if resume is None:
            raise ValueError("Resume not found.")

        if resume.parsed_resume is None:
            raise ValueError("Resume has not been parsed.")
        print("Resume found:", resume is not None)
        print("Parsed resume:", resume.parsed_resume is not None)
        print("Resume text length:", len(resume.resume_text or ""))

        job = JobRepository.get_by_id(db, job_id)
        print("Job found:", job is not None)

        job = JobRepository.get_by_id(
            db=db,
            job_id=job_id,
        )

        if job is None:
            raise ValueError("Job not found.")

        if not job.skills_required and not job.job_description:
            raise ValueError("Job information is incomplete.")

        parsed_job = {
            "company": job.company,
            "role": job.role,
            "job_type": job.job_type,
            "location": job.location,
            "ctc": job.ctc,
            "stipend": job.stipend,
            "minimum_cgpa": job.minimum_cgpa,
            "batch": job.batch,
            "application_deadline": job.application_deadline,
            "eligible_branches": job.eligible_branches,
            "selection_process": job.selection_process,
            "skills_required": job.skills_required,
            "job_description": job.job_description,
            "apply_url": job.apply_url,
        }

        # Existing Groq-based ATS analysis.
        ats_result = ServiceContainer.groq().match_resume_job(
            parsed_resume=resume.parsed_resume,
            parsed_job=parsed_job,
        )

        if hasattr(ats_result, "model_dump"):
            ats_result = ats_result.model_dump()
        elif hasattr(ats_result, "dict") and not isinstance(ats_result, dict):
            ats_result = ats_result.dict()

        if not isinstance(ats_result, dict):
            raise ValueError("ATS matching returned an invalid result.")

        # Deterministic keyword and semantic matching.
        resume_text = _resume_to_text(resume.parsed_resume)

        requirements = _get_requirements(
            skills_required=job.skills_required,
            job_description=job.job_description,
        )

        score_result = match_resume_to_job(
            resume_text=resume_text,
            requirements=requirements,
        )

        # Preserve Groq's result and add the scoring fields.
        ats_result.update(score_result)

        # Save the combined result.
        ats_match = ATSMatchRepository.upsert_match(
            db=db,
            resume_id=resume.id,
            job_id=job.id,
            result=ats_result,
        )

        return ats_match

    @staticmethod
    def match_user_with_job(
        db: Session,
        user_id: int,
        job_id: int,
    ):
        resume = ResumeRepository.get_by_user_id(
            db,
            user_id,
        )

        if resume is None:
            raise ValueError("Resume not found.")

        return ATSMatchingService.match_resume_with_job(
            db=db,
            user_id=user_id,
            resume_id=resume.id,
            job_id=job_id,
        )

    @staticmethod
    def get_match(
        db: Session,
        match_id: int,
    ):
        ats_match = ATSMatchRepository.get_by_id(
            db=db,
            match_id=match_id,
        )

        if ats_match is None:
            raise ValueError("ATS Match not found.")

        return ats_match

    @staticmethod
    def get_all_resume_matches(
        db: Session,
        user_id: int,
    ):
        resume = ResumeRepository.get_by_user_id(
            db=db,
            user_id=user_id,
        )

        if resume is None:
            raise ValueError("Resume not found.")

        return ATSMatchRepository.get_all_for_resume(
            db=db,
            resume_id=resume.id,
        )

    @staticmethod
    def get_all_job_matches(
        db: Session,
        job_id: int,
    ):
        job = JobRepository.get_by_id(
            db=db,
            job_id=job_id,
        )

        if job is None:
            raise ValueError("Job not found.")

        return ATSMatchRepository.get_all_for_job(
            db=db,
            job_id=job.id,
        )

    @staticmethod
    def delete_match(
        db: Session,
        match_id: int,
    ):
        deleted = ATSMatchRepository.delete(
            db=db,
            match_id=match_id,
        )

        if not deleted:
            raise ValueError("ATS Match not found.")

        return {
            "message": "ATS Match deleted successfully."
        }

    @staticmethod
    def recompute_for_user(
        db: Session,
        user_id: int,
    ):
        resumes = ResumeRepository.get_all(db, user_id)
        jobs = JobRepository.get_all(db)

        for resume in resumes:
            for job in jobs:
                try:
                    ATSMatchingService.match_resume_with_job(
                        db=db,
                        user_id=user_id,
                        resume_id=resume.id,
                        job_id=job.id,
                    )
                except ValueError:
                    continue