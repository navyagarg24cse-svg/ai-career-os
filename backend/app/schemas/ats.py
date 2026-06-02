from typing import List

from pydantic import BaseModel, Field


class ATSScoreRequest(BaseModel):
    resume_id: int
    job_id: int | None = None
    job_description: str | None = Field(default=None, min_length=10)


class ATSScoreResponse(BaseModel):
    match_percentage: float
    matched_keywords: List[str]
    missing_keywords: List[str]
    matched_skills: List[str]
    missing_skills: List[str]
    suggestions: List[str]
