from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class ResumeResponse(BaseModel):
    id: int
    filename: str
    file_type: str
    raw_text: str
    parsed_data: Dict[str, Any]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ResumeListItem(BaseModel):
    id: int
    filename: str
    file_type: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ParsedResumeData(BaseModel):
    summary: str = ""
    skills: List[str] = Field(default_factory=list)
    experience: List[Dict[str, Any]] = Field(default_factory=list)
    education: List[Dict[str, Any]] = Field(default_factory=list)
    contact: Dict[str, str] = Field(default_factory=dict)
