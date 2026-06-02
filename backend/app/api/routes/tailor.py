import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models.job import JobDescription
from app.models.resume import Resume
from app.models.user import User
from app.schemas.tailor import TailorRequest, TailorResponse
from app.services.resume_tailor import tailor_resume

router = APIRouter(prefix="/tailor", tags=["Resume Tailoring"])


@router.post("", response_model=TailorResponse)
def tailor(
    payload: TailorRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume = (
        db.query(Resume)
        .filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    job_description = _resolve_job_description(db, current_user.id, payload)
    try:
        parsed = json.loads(resume.parsed_data or "{}")
    except json.JSONDecodeError:
        parsed = {}

    result = tailor_resume(resume.raw_text, parsed, job_description)
    return TailorResponse(**result)


def _resolve_job_description(db: Session, user_id: int, payload: TailorRequest) -> str:
    if payload.job_id:
        job = (
            db.query(JobDescription)
            .filter(JobDescription.id == payload.job_id, JobDescription.user_id == user_id)
            .first()
        )
        if not job:
            raise HTTPException(status_code=404, detail="Job description not found")
        return job.content
    if payload.job_description:
        return payload.job_description
    raise HTTPException(status_code=400, detail="Provide job_id or job_description")
