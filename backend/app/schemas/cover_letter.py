from pydantic import BaseModel, Field


class CoverLetterRequest(BaseModel):
    resume_id: int
    job_id: int | None = None
    job_description: str | None = Field(default=None, min_length=10)
    company_name: str = ""
    role_title: str = ""


class CoverLetterResponse(BaseModel):
    cover_letter: str
    tone: str = "professional"
