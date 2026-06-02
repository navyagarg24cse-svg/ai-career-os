import json

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models.job import JobDescription
from app.models.user import User
from app.schemas.job import JobDescriptionCreate, JobDescriptionResponse
from app.services.job_analyzer import analyze_job_description, lists_to_json

router = APIRouter(prefix="/jobs", tags=["Job Descriptions"])


@router.post("/analyze", response_model=JobDescriptionResponse, status_code=status.HTTP_201_CREATED)
def analyze_job(
    payload: JobDescriptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    keywords, skills = analyze_job_description(payload.content)
    kw_json, sk_json = lists_to_json(keywords, skills)

    job = JobDescription(
        user_id=current_user.id,
        title=payload.title or "Untitled Role",
        company=payload.company or "",
        content=payload.content,
        keywords=kw_json,
        required_skills=sk_json,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return _to_response(job)


@router.get("", response_model=list[JobDescriptionResponse])
def list_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    jobs = (
        db.query(JobDescription)
        .filter(JobDescription.user_id == current_user.id)
        .order_by(JobDescription.created_at.desc())
        .all()
    )
    return [_to_response(j) for j in jobs]


@router.get("/{job_id}", response_model=JobDescriptionResponse)
def get_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job = _get_user_job(db, current_user.id, job_id)
    return _to_response(job)


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job = _get_user_job(db, current_user.id, job_id)
    db.delete(job)
    db.commit()


def _get_user_job(db: Session, user_id: int, job_id: int) -> JobDescription:
    job = db.query(JobDescription).filter(JobDescription.id == job_id, JobDescription.user_id == user_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")
    return job


def _to_response(job: JobDescription) -> JobDescriptionResponse:
    try:
        keywords = json.loads(job.keywords or "[]")
    except json.JSONDecodeError:
        keywords = []
    try:
        skills = json.loads(job.required_skills or "[]")
    except json.JSONDecodeError:
        skills = []
    return JobDescriptionResponse(
        id=job.id,
        title=job.title,
        company=job.company,
        content=job.content,
        keywords=keywords,
        required_skills=skills,
        created_at=job.created_at,
    )
