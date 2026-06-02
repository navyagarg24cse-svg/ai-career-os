from datetime import date as date_type

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models.application import Application
from app.models.user import User
from app.schemas.application import ApplicationCreate, ApplicationResponse, ApplicationUpdate

router = APIRouter(prefix="/applications", tags=["Application Tracker"])


@router.post("", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def create_application(
    payload: ApplicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app_record = Application(
        user_id=current_user.id,
        company_name=payload.company_name,
        role=payload.role,
        status=payload.status,
        application_date=payload.application_date or date_type.today(),
        notes=payload.notes or "",
        resume_id=payload.resume_id,
        job_id=payload.job_id,
    )
    db.add(app_record)
    db.commit()
    db.refresh(app_record)
    return ApplicationResponse.model_validate(app_record)


@router.get("", response_model=list[ApplicationResponse])
def list_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    apps = (
        db.query(Application)
        .filter(Application.user_id == current_user.id)
        .order_by(Application.application_date.desc())
        .all()
    )
    return [ApplicationResponse.model_validate(a) for a in apps]


@router.get("/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app_record = _get_user_application(db, current_user.id, application_id)
    return ApplicationResponse.model_validate(app_record)


@router.patch("/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: int,
    payload: ApplicationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app_record = _get_user_application(db, current_user.id, application_id)
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(app_record, key, value)
    db.commit()
    db.refresh(app_record)
    return ApplicationResponse.model_validate(app_record)


@router.delete("/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app_record = _get_user_application(db, current_user.id, application_id)
    db.delete(app_record)
    db.commit()


def _get_user_application(db: Session, user_id: int, application_id: int) -> Application:
    app_record = (
        db.query(Application)
        .filter(Application.id == application_id, Application.user_id == user_id)
        .first()
    )
    if not app_record:
        raise HTTPException(status_code=404, detail="Application not found")
    return app_record
