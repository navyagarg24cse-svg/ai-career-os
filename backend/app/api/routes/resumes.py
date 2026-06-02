import json
import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.config import get_settings
from app.database import get_db
from app.models.resume import Resume
from app.models.user import User
from app.schemas.resume import ResumeListItem, ResumeResponse
from app.services.resume_parser import parse_resume, parsed_to_json

router = APIRouter(prefix="/resumes", tags=["Resumes"])
settings = get_settings()
ALLOWED_EXTENSIONS = {".pdf", ".docx"}


@router.post("/upload", response_model=ResumeResponse, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")

    content = await file.read()
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(status_code=400, detail=f"File exceeds {settings.max_upload_size_mb}MB limit")

    upload_dir = Path(settings.upload_dir) / str(current_user.id)
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    file_path = upload_dir / safe_name

    with open(file_path, "wb") as f:
        f.write(content)

    try:
        raw_text, parsed = parse_resume(str(file_path), ext.lstrip("."))
    except ValueError as e:
        os.remove(file_path)
        raise HTTPException(status_code=400, detail=str(e)) from e
    except Exception as e:
        os.remove(file_path)
        raise HTTPException(status_code=500, detail="Failed to parse resume") from e

    resume = Resume(
        user_id=current_user.id,
        filename=file.filename,
        file_path=str(file_path),
        file_type=ext.lstrip("."),
        raw_text=raw_text,
        parsed_data=parsed_to_json(parsed),
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    return _to_response(resume)


@router.get("", response_model=list[ResumeListItem])
def list_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resumes = db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.created_at.desc()).all()
    return [ResumeListItem.model_validate(r) for r in resumes]


@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume = _get_user_resume(db, current_user.id, resume_id)
    return _to_response(resume)


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume = _get_user_resume(db, current_user.id, resume_id)
    if os.path.isfile(resume.file_path):
        os.remove(resume.file_path)
    db.delete(resume)
    db.commit()


def _get_user_resume(db: Session, user_id: int, resume_id: int) -> Resume:
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == user_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return resume


def _to_response(resume: Resume) -> ResumeResponse:
    try:
        parsed = json.loads(resume.parsed_data or "{}")
    except json.JSONDecodeError:
        parsed = {}
    return ResumeResponse(
        id=resume.id,
        filename=resume.filename,
        file_type=resume.file_type,
        raw_text=resume.raw_text,
        parsed_data=parsed,
        created_at=resume.created_at,
        updated_at=resume.updated_at,
    )
