import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models.job import JobDescription
from app.models.resume import Resume
from app.models.user import User
from app.schemas.cover_letter import CoverLetterRequest, CoverLetterResponse
from app.services.cover_letter import generate_cover_letter

router = APIRouter(prefix="/cover-letters", tags=["Cover Letters"])


@router.post("/generate", response_model=CoverLetterResponse)
def generate(
    payload: CoverLetterRequest,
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

    job_description = ""
    company = payload.company_name
    role = payload.role_title

    if payload.job_id:
        job = (
            db.query(JobDescription)
            .filter(JobDescription.id == payload.job_id, JobDescription.user_id == current_user.id)
            .first()
        )
        if not job:
            raise HTTPException(status_code=404, detail="Job description not found")
        job_description = job.content
        company = company or job.company
        role = role or job.title
    elif payload.job_description:
        job_description = payload.job_description
    else:
        raise HTTPException(status_code=400, detail="Provide job_id or job_description")

    try:
        parsed = json.loads(resume.parsed_data or "{}")
    except json.JSONDecodeError:
        parsed = {}

    result = generate_cover_letter(
        resume.raw_text,
        parsed,
        job_description,
        company_name=company,
        role_title=role,
    )
    return CoverLetterResponse(**result)
