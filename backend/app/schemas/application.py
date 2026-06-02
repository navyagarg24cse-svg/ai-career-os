from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, Field


class ApplicationCreate(BaseModel):
    company_name: str = Field(min_length=1, max_length=512)
    role: str = Field(min_length=1, max_length=512)
    status: str = Field(default="applied", max_length=64)
    application_date: Optional[date] = None
    notes: str = ""
    resume_id: Optional[int] = None
    job_id: Optional[int] = None


class ApplicationUpdate(BaseModel):
    company_name: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    application_date: Optional[date] = None
    notes: Optional[str] = None
    resume_id: Optional[int] = None
    job_id: Optional[int] = None


class ApplicationResponse(BaseModel):
    id: int
    company_name: str
    role: str
    status: str
    application_date: date
    notes: str
    resume_id: Optional[int]
    job_id: Optional[int]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
