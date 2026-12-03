
# resume_parser_service
import logging
import time

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.repositories.resume_repository import ResumeRepository
from app.services.service_container import ServiceContainer

logger = logging.getLogger(__name__)


class ResumeParserService:

    PARSER_VERSION = "v1"

    @staticmethod
    def parse_resume(
        db: Session,
        user_id: int,
        resume_id: int,
        force: bool = False,
    ):
        logger.info(
            f"Starting resume parsing for user {user_id}, resume {resume_id}"
        )

        # Fetch only the resume owned by this user.
        resume = ResumeRepository.get_by_id(
            db,
            resume_id,
            user_id,
        )

        if resume is None:
            logger.warning(
                f"Resume {resume_id} not found for user {user_id}"
            )
            raise HTTPException(
                status_code=404,
                detail="Resume not found.",
            )

        if (
            not resume.resume_text
            or len(resume.resume_text.strip()) < 100
        ):
            logger.warning(
                f"Resume text missing or too short for resume {resume_id}"
            )
            raise HTTPException(
                status_code=400,
                detail="Resume text has not been extracted or is invalid.",
            )

        if resume.parsed_resume and not force:
            logger.info(f"Resume {resume_id} already parsed")
            return {
                "message": "Resume already parsed.",
                "parser_version": resume.parser_version,
                "resume": resume.parsed_resume,
            }

        start_time = time.time()

        try:
            parsed_resume = ServiceContainer.groq().parse_resume(
                resume.resume_text
            )
        except Exception:
            logger.exception(
                f"Failed to parse resume {resume_id}"
            )
            raise HTTPException(
                status_code=500,
                detail="Failed to parse resume.",
            )

        elapsed = round(time.time() - start_time, 2)

        ResumeRepository.save_parsed_resume(
            db=db,
            resume_id=resume.id,
            user_id=user_id,
            parsed_resume=parsed_resume,
            parser_version=ResumeParserService.PARSER_VERSION,
        )

        logger.info(
            f"Resume {resume_id} parsed in {elapsed} seconds"
        )

        return {
            "message": "Resume parsed successfully.",
            "parser_version": ResumeParserService.PARSER_VERSION,
            "parse_time": elapsed,
            "resume": parsed_resume,
        }