from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    Form,
)
from app.schemas.vault import VaultRenameRequest, VaultMoveRequest
from sqlalchemy.orm import Session
from app.services.service_container import ServiceContainer
from app.schemas.resume_suggestions import ResumeSuggestions
from app.database.dependencies import get_db
from app.repositories.resume_repository import ResumeRepository
from app.services.resume_service import ResumeService
from app.services.resume_parser_service import ResumeParserService
from app.services.ats_matching import ATSMatchingService
from app.schemas.resume import ResumeResponse

router = APIRouter(prefix="/resumes", tags=["Resume"])
@router.get("/vaults")
def get_vaults(
    user_id: int,
    db: Session = Depends(get_db),
):
    return ResumeRepository.get_vaults(db, user_id)


@router.patch("/vaults/{vault_name}")
def rename_vault(
    vault_name: str,
    payload: VaultRenameRequest,
    user_id: int,
    db: Session = Depends(get_db),
):
    old_name = vault_name.strip()
    new_name = payload.new_name.strip()

    if not old_name or not new_name:
        raise HTTPException(
            status_code=400,
            detail="Vault names cannot be empty.",
        )

    if old_name == new_name:
        return {"message": "Vault name unchanged."}

    updated = ResumeRepository.rename_vault(
        db=db,
        user_id=user_id,
        old_name=old_name,
        new_name=new_name,
    )

    if updated == 0:
        raise HTTPException(status_code=404, detail="Vault not found.")

    return {
        "message": "Vault renamed successfully.",
        "updated_resumes": updated,
    }


@router.patch("/{resume_id}/vault")
def move_resume_to_vault(
    resume_id: int,
    payload: VaultMoveRequest,
    user_id: int,
    db: Session = Depends(get_db),
):
    vault = payload.vault.strip()

    if not vault:
        raise HTTPException(
            status_code=400,
            detail="Vault name cannot be empty.",
        )

    resume = ResumeRepository.move_to_vault(
        db=db,
        resume_id=resume_id,
        user_id=user_id,
        vault=vault,
    )

    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found.")

    return {
        "message": "Resume moved successfully.",
        "resume_id": resume.id,
        "vault": resume.vault,
    }
@router.get(
    "/{resume_id}/suggestions/{user_id}",
    response_model=ResumeSuggestions,
)
def get_resume_suggestions(
    resume_id: int,
    user_id: int,
    db: Session = Depends(get_db),
):
    resume = ResumeRepository.get_by_id(db, resume_id, user_id)

    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found.")

    if not resume.parsed_resume:
        raise HTTPException(
            status_code=400,
            detail="Resume has not been parsed yet.",
        )

    try:
        return ServiceContainer.groq().suggest_resume_improvements(
            parsed_resume=resume.parsed_resume,
        )
    except Exception as e:
        raise HTTPException(
            status_code=502,
            detail="Could not generate resume suggestions.",
        ) from e
# Get all resumes owned by this user
@router.get("/", response_model=list[ResumeResponse])
def get_all_resumes(
    user_id: int,
    db: Session = Depends(get_db),
):
    return ResumeRepository.get_all(db, user_id)


# Get one resume, only if it belongs to this user
@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume(
    resume_id: int,
    user_id: int,
    db: Session = Depends(get_db),
):
    resume = ResumeRepository.get_by_id(db, resume_id, user_id)

    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found.")

    return resume


# Delete one resume, only if it belongs to this user
@router.delete("/{resume_id}")
def delete_resume(
    resume_id: int,
    user_id: int,
    db: Session = Depends(get_db),
):
    deleted = ResumeRepository.delete(db, resume_id, user_id)

    if not deleted:
        raise HTTPException(status_code=404, detail="Resume not found.")

    return {"message": "Resume deleted successfully."}


# Uploading always creates a new resume record
@router.post("/upload/{user_id}")
async def upload_resume(
    user_id: int,
    file: UploadFile = File(...),
    vault: str = Form("My Resumes"),
    labels: list[str] = Form([]),
    db: Session = Depends(get_db),
):
    try:
        filename, filepath = await ResumeService.save_resume(file)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    resume = ResumeRepository.create(
        db=db,
        user_id=user_id,
        file_name=filename,
        file_path=filepath,
        vault=vault,
        labels=labels,
    )

    text = ResumeService.extract_text(resume.file_path)

    resume = ResumeRepository.update_resume_text(
        db,
        resume.id,
        user_id,
        text,
    )

    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found.")


    parse_result = ResumeParserService.parse_resume(
    db=db,
    resume_id=resume.id,
    user_id=user_id,
    force=True,
)

    # Reload resume to verify parsed data was persisted.
    db.refresh(resume)

    if resume.parsed_resume is None:
        raise HTTPException(
            status_code=422,
            detail={
                "message": "Resume parsing failed. Parsed data was not saved.",
                "parse_result": str(parse_result),
                "resume_id": resume.id,
            },
        )

    ATSMatchingService.recompute_for_user(
        db=db,
        user_id=user_id,
    )

    ATSMatchingService.recompute_for_user(
        db=db,
        user_id=user_id,
    )

    return {
        "message": "Resume uploaded, parsed and ATS updated successfully.",
        "resume": resume,
        "parse_result": parse_result,
    }


# Extract text from one selected resume
@router.post("/{resume_id}/extract/{user_id}")
def extract_resume_text(
    resume_id: int,
    user_id: int,
    db: Session = Depends(get_db),
):
    resume = ResumeRepository.get_by_id(db, resume_id, user_id)

    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found.")

    if not resume.file_path:
        raise HTTPException(status_code=400, detail="Resume PDF not uploaded.")

    text = ResumeService.extract_text(resume.file_path)

    ResumeRepository.update_resume_text(
        db,
        resume_id,
        user_id,
        text,
    )

    return {
        "message": "Resume text extracted successfully.",
        "characters": len(text),
    }


# Parse one selected resume
@router.post("/{resume_id}/parse/{user_id}")
def parse_resume(
    resume_id: int,
    user_id: int,
    force: bool = False,
    db: Session = Depends(get_db),
):
    resume = ResumeRepository.get_by_id(db, resume_id, user_id)

    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found.")

    return ResumeParserService.parse_resume(
        db=db,
        resume_id=resume_id,
        user_id=user_id,
        force=force,
    )


# Get parsed data for one selected resume
@router.get("/{resume_id}/parsed/{user_id}")
def get_parsed_resume(
    resume_id: int,
    user_id: int,
    db: Session = Depends(get_db),
):
    resume = ResumeRepository.get_by_id(db, resume_id, user_id)

    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found.")

    if resume.parsed_resume is None:
        raise HTTPException(status_code=404, detail="Parsed resume not found.")

    return resume.parsed_resume