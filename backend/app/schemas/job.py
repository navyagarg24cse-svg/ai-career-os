from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class JobDescriptionCreate(BaseModel):
    content: str = Field(min_length=10)
    title: Optional[str] = "Untitled Role"
    company: Optional[str] = ""


class JobDescriptionResponse(BaseModel):
    id: int
    title: str
    company: str
    content: str
    keywords: List[str]
    required_skills: List[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class JobAnalysisResult(BaseModel):
    keywords: List[str]
    required_skills: List[str]
