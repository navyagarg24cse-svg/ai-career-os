import json
import re
from typing import List, Tuple

from app.services.gemini import gemini_service


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower()).strip()


def _match_items(resume_text: str, items: List[str]) -> Tuple[List[str], List[str]]:
    resume_norm = _normalize(resume_text)
    matched, missing = [], []
    for item in items:
        item_norm = _normalize(item)
        if not item_norm:
            continue
        if item_norm in resume_norm or any(part in resume_norm for part in item_norm.split() if len(part) > 3):
            matched.append(item)
        else:
            missing.append(item)
    return matched, missing


def score_ats(resume_text: str, keywords: List[str], skills: List[str]) -> dict:
    matched_kw, missing_kw = _match_items(resume_text, keywords)
    matched_sk, missing_sk = _match_items(resume_text, skills)

    total_items = len(keywords) + len(skills)
    matched_count = len(matched_kw) + len(matched_sk)
    match_percentage = round((matched_count / total_items * 100) if total_items else 0.0, 1)

    suggestions = []
    if missing_kw:
        suggestions.append(f"Add these keywords naturally: {', '.join(missing_kw[:8])}")
    if missing_sk:
        suggestions.append(f"Highlight these skills: {', '.join(missing_sk[:8])}")
    if match_percentage < 60:
        suggestions.append("Tailor your summary and experience bullets to mirror the job description language.")
    if match_percentage >= 80:
        suggestions.append("Strong ATS alignment. Fine-tune bullet metrics and role-specific achievements.")

    if gemini_service.is_available and (missing_kw or missing_sk):
        ai = gemini_service.generate_json(
            f"""Given resume excerpt and missing ATS terms, return JSON with suggestions: array of 3-5 actionable strings.

Missing keywords: {missing_kw[:15]}
Missing skills: {missing_sk[:15]}
Resume excerpt:
{resume_text[:6000]}
"""
        )
        if ai and ai.get("suggestions"):
            suggestions = ai["suggestions"][:5]

    return {
        "match_percentage": match_percentage,
        "matched_keywords": matched_kw,
        "missing_keywords": missing_kw,
        "matched_skills": matched_sk,
        "missing_skills": missing_sk,
        "suggestions": suggestions,
    }


def parse_stored_lists(keywords_json: str, skills_json: str) -> Tuple[List[str], List[str]]:
    try:
        keywords = json.loads(keywords_json or "[]")
    except json.JSONDecodeError:
        keywords = []
    try:
        skills = json.loads(skills_json or "[]")
    except json.JSONDecodeError:
        skills = []
    return keywords, skills
