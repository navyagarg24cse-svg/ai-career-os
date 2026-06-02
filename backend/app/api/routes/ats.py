import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models.job import JobDescription
from app.models.resume import Resume
from app.models.user import User
from app.schemas.ats import ATSScoreRequest, ATSScoreResponse
from app.services.ats_scorer import parse_stored_lists, score_ats
from app.services.job_analyzer import analyze_job_description

router = APIRouter(prefix="/ats", tags=["ATS Score"])


@router.post("/score", response_model=ATSScoreResponse)
def calculate_ats_score(
    payload: ATSScoreRequest,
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

    keywords, skills = [], []
    if payload.job_id:
        job = (
            db.query(JobDescription)
            .filter(JobDescription.id == payload.job_id, JobDescription.user_id == current_user.id)
            .first()
        )
        if not job:
            raise HTTPException(status_code=404, detail="Job description not found")
        keywords, skills = parse_stored_lists(job.keywords, job.required_skills)
        if not keywords and not skills:
            keywords, skills = analyze_job_description(job.content)
    elif payload.job_description:
        keywords, skills = analyze_job_description(payload.job_description)
    else:
        raise HTTPException(status_code=400, detail="Provide job_id or job_description")

    result = score_ats(resume.raw_text, keywords, skills)
    return ATSScoreResponse(**result)
