from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.repositories.resume_repository import ResumeRepository
from app.database.dependencies import get_db
from app.services.ats_matching import ATSMatchingService
from app.schemas.ats_match import ATSMatchResponse
from app.schemas.resume import ResumeResponse
from typing import List
router = APIRouter(
    prefix="/ats",
    tags=["ATS Matching"],
)
@router.get("/", response_model=list[ResumeResponse])
def get_all_resumes(
    user_id: int,
    db: Session = Depends(get_db),
):
    return ResumeRepository.get_all(db, user_id)

@router.post("/match/{user_id}/{job_id}/{resume_id}")
def match_resume_with_job(
    user_id: int,
    job_id: int,
    resume_id: int,
    db: Session = Depends(get_db)
):
    return ATSMatchingService.match_resume_with_job(
        db, user_id, job_id, resume_id
    )

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e),
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


@router.get(
    "/{match_id}",
    response_model=ATSMatchResponse,
)
def get_match(
    match_id: int,
    db: Session = Depends(get_db),
):
    try:
        return ATSMatchingService.get_match(
            db=db,
            match_id=match_id,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e),
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


@router.get(
    "/resume/{user_id}",
    response_model=List[ATSMatchResponse],
)
def get_resume_matches(
    user_id: int,
    db: Session = Depends(get_db),
):
    try:
        return ATSMatchingService.get_all_resume_matches(
            db=db,
            user_id=user_id,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e),
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )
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
@router.get(
    "/job/{job_id}",
    response_model=List[ATSMatchResponse],
)
def get_job_matches(
    job_id: int,
    db: Session = Depends(get_db),
):
    try:
        return ATSMatchingService.get_all_job_matches(
            db=db,
            job_id=job_id,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e),
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


@router.delete("/{match_id}")
def delete_match(
    match_id: int,
    db: Session = Depends(get_db),
):
    try:
        return ATSMatchingService.delete_match(
            db=db,
            match_id=match_id,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e),
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )
