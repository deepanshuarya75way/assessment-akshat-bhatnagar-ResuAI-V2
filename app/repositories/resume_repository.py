# from datetime import datetime

# from sqlalchemy.orm import Session

# from app.models.resume import Resume


# class ResumeRepository:

#     @staticmethod
#     def get_all(db: Session):

#         return db.query(Resume).all()

#     @staticmethod
#     def get_by_id(
#         db: Session,
#         resume_id: int,
#     ):

#         return (
#             db.query(Resume)
#             .filter(Resume.id == resume_id)
#             .first()
#         )

#     @staticmethod
#     def get_by_user_id(
#         db: Session,
#         user_id: int,
#     ):

#         return (
#             db.query(Resume)
#             .filter(Resume.user_id == user_id)
#             .first()
#         )

#     @staticmethod
#     def create(
#         db: Session,
#         user_id: int,
#         file_name: str,
#         file_path: str,
#     ):

#         resume = Resume(
#             user_id=user_id,
#             file_name=file_name,
#             file_path=file_path,
#         )

#         db.add(resume)

#         db.commit()

#         db.refresh(resume)

#         return resume

#     @staticmethod
#     def delete(
#         db: Session,
#         resume_id: int,
#     ):

#         resume = ResumeRepository.get_by_id(
#             db,
#             resume_id,
#         )

#         if resume:

#             db.delete(resume)

#             db.commit()

#         return resume

#     @staticmethod
#     def update_resume_file(
#         db: Session,
#         user_id: int,
#         filename: str,
#         filepath: str,
#     ):

#         resume = ResumeRepository.get_by_user_id(
#             db,
#             user_id,
#         )

#         if resume is None:
#             return None

#         resume.file_name = filename

#         resume.file_path = filepath

#         # New upload means old parsing is no longer valid
#         resume.resume_text = None
#         resume.parsed_resume = None
#         resume.parser_version = None
#         resume.last_parsed_at = None
#         resume.ats_score = None
#         resume.resume_feedback = None

#         db.commit()

#         db.refresh(resume)

#         return resume

#     @staticmethod
#     def update_resume_text(
#         db: Session,
#         user_id: int,
#         resume_text: str,
#     ):

#         resume = ResumeRepository.get_by_user_id(
#             db,
#             user_id,
#         )

#         if resume is None:
#             return None

#         resume.resume_text = resume_text

#         db.commit()

#         db.refresh(resume)

#         return resume

#     @staticmethod
#     def save_parsed_resume(
#         db: Session,
#         resume_id: int,
#         parsed_resume,
#         parser_version: str,
#     ):

#         resume = ResumeRepository.get_by_id(
#             db,
#             resume_id,
#         )

#         if resume is None:
#             return None

#         resume.parsed_resume = parsed_resume.model_dump()

#         resume.parser_version = parser_version

#         resume.last_parsed_at = datetime.utcnow()

#         db.commit()

#         db.refresh(resume)

#         return resume

#     @staticmethod
#     def get_parsed_resume(
#         db: Session,
#         user_id: int,
#     ):

#         resume = ResumeRepository.get_by_user_id(
#             db,
#             user_id,
#         )

#         if resume is None:
#             return None

#         return resume.parsed_resume



# app/repositories/resume_repository.py
# app/repositories/resume_repository.py

from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.resume import Resume
from datetime import datetime, timezone

class ResumeRepository:
    @staticmethod
    def update_labels(db: Session, resume_id: int, user_id: int, labels: list[str]):
        resume = ResumeRepository.get_by_id(db, resume_id, user_id)

        if resume is None:
            return None

        resume.labels = list(dict.fromkeys(
            label.strip() for label in labels if label.strip()
        ))

        db.commit()
        db.refresh(resume)
        return resume
    @staticmethod
    def get_vaults(db: Session, user_id: int):
        rows = (
            db.query(
                Resume.vault,
                func.count(Resume.id).label("resume_count"),
            )
            .filter(Resume.user_id == user_id)
            .group_by(Resume.vault)
            .order_by(Resume.vault)
            .all()
        )

        return [
            {
                "name": vault or "My Resumes",
                "resume_count": count,
            }
            for vault, count in rows
        ]


    @staticmethod
    def rename_vault(
        db: Session,
        user_id: int,
        old_name: str,
        new_name: str,
    ) -> int:
        updated = (
            db.query(Resume)
            .filter(
                Resume.user_id == user_id,
                Resume.vault == old_name,
            )
            .update(
                {Resume.vault: new_name},
                synchronize_session=False,
            )
        )

        db.commit()
        return updated


    @staticmethod
    def move_to_vault(
        db: Session,
        resume_id: int,
        user_id: int,
        vault: str,
    ):
        resume = ResumeRepository.get_by_id(db, resume_id, user_id)

        if resume is None:
            return None

        resume.vault = vault
        db.commit()
        db.refresh(resume)
        return resume



    @staticmethod
    def save_parsed_resume(
        db: Session,
        resume_id: int,
        user_id: int,
        parsed_resume,
        parser_version: str,
    ) -> Resume | None:
        resume = ResumeRepository.get_by_id(db, resume_id, user_id)

        if resume is None:
            return None

        resume.parsed_resume = (
            parsed_resume.model_dump()
            if hasattr(parsed_resume, "model_dump")
            else parsed_resume
        )
        resume.parser_version = parser_version
        resume.last_parsed_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(resume)
        return resume
    @staticmethod
    def get_all(db: Session, user_id: int) -> list[Resume]:
        return (
            db.query(Resume)
            .filter(Resume.user_id == user_id)
            .order_by(Resume.created_at.desc())
            .all()
        )

    @staticmethod
    def get_by_id(
        db: Session,
        resume_id: int,
        user_id: int,
    ) -> Resume | None:
        return (
            db.query(Resume)
            .filter(
                Resume.id == resume_id,
                Resume.user_id == user_id,
            )
            .first()
        )

    @staticmethod
    def get_by_user_id(db: Session, user_id: int) -> Resume | None:
        """Temporary compatibility helper; returns the latest resume."""
        return (
            db.query(Resume)
            .filter(Resume.user_id == user_id)
            .order_by(Resume.created_at.desc())
            .first()
        )

    @staticmethod
    def create(
        db: Session,
        user_id: int,
        file_name: str,
        file_path: str,
        vault: str = "My Resumes",
        labels: list[str] | None = None,
    ) -> Resume:
        resume = Resume(
            user_id=user_id,
            file_name=file_name,
            file_path=file_path,
            vault=vault.strip() or "My Resumes",
            labels=ResumeRepository._clean_labels(labels or []),
        )

        db.add(resume)
        db.commit()
        db.refresh(resume)
        return resume

    @staticmethod
    def update(
        db: Session,
        resume_id: int,
        user_id: int,
        **data,
    ) -> Resume | None:
        resume = ResumeRepository.get_by_id(db, resume_id, user_id)
        if resume is None:
            return None

        allowed_fields = {
            "file_name",
            "file_path",
            "resume_text",
            "parsed_resume",
            "parser_version",
            "last_parsed_at",
            "ats_score",
            "resume_feedback",
            "vault",
            "labels",
        }

        for key, value in data.items():
            if key not in allowed_fields:
                continue

            if key == "vault" and value is not None:
                value = value.strip() or "My Resumes"
            elif key == "labels" and value is not None:
                value = ResumeRepository._clean_labels(value)

            setattr(resume, key, value)

        db.commit()
        db.refresh(resume)
        return resume

    @staticmethod
    def update_resume_file(
        db: Session,
        resume_id: int,
        user_id: int,
        file_name: str,
        file_path: str,
    ) -> Resume | None:
        return ResumeRepository.update(
            db,
            resume_id,
            user_id,
            file_name=file_name,
            file_path=file_path,
        )

    @staticmethod
    def update_resume_text(
        db: Session,
        resume_id: int,
        user_id: int,
        resume_text: str,
    ) -> Resume | None:
        return ResumeRepository.update(
            db,
            resume_id,
            user_id,
            resume_text=resume_text,
        )

    @staticmethod
    def update_vault_and_labels(
        db: Session,
        resume_id: int,
        user_id: int,
        vault: str,
        labels: list[str],
    ) -> Resume | None:
        return ResumeRepository.update(
            db,
            resume_id,
            user_id,
            vault=vault,
            labels=labels,
        )

    @staticmethod
    def delete(db: Session, resume_id: int, user_id: int) -> bool:
        resume = ResumeRepository.get_by_id(db, resume_id, user_id)
        if resume is None:
            return False

        db.delete(resume)
        db.commit()
        return True

    @staticmethod
    def _clean_labels(labels: list[str]) -> list[str]:
        return list(dict.fromkeys(
            label.strip()
            for label in labels
            if isinstance(label, str) and label.strip()
        ))