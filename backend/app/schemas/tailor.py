from typing import List

from pydantic import BaseModel, Field


class TailorRequest(BaseModel):
    resume_id: int
    job_id: int | None = None
    job_description: str | None = Field(default=None, min_length=10)


class TailorResponse(BaseModel):
    optimized_bullets: List[str]
    improvements: List[str]
    customized_summary: str
    skills_to_highlight: List[str]
