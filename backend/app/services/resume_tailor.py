import json
from typing import Any, Dict, List

from app.services.gemini import gemini_service
from app.services.job_analyzer import analyze_job_description


def tailor_resume(resume_text: str, parsed_data: Dict[str, Any], job_description: str) -> dict:
    keywords, skills = analyze_job_description(job_description)

    if gemini_service.is_available:
        result = gemini_service.generate_json(
            f"""Tailor this resume for the job. Return JSON with:
optimized_bullets: array of 5-8 strong resume bullet points,
improvements: array of 4-6 specific improvement suggestions,
customized_summary: string professional summary paragraph,
skills_to_highlight: array of skills to emphasize.

Job description:
{job_description[:8000]}

Resume:
{resume_text[:8000]}
"""
        )
        if result:
            return {
                "optimized_bullets": result.get("optimized_bullets", [])[:10],
                "improvements": result.get("improvements", [])[:8],
                "customized_summary": result.get("customized_summary", ""),
                "skills_to_highlight": result.get("skills_to_highlight", skills[:10]),
            }

    existing_skills = parsed_data.get("skills", []) if parsed_data else []
    highlight = list(dict.fromkeys(skills + existing_skills))[:10]
    missing_focus = [s for s in skills if s.lower() not in resume_text.lower()][:5]

    bullets = [
        f"Delivered measurable outcomes aligned with {keywords[0] if keywords else 'role'} requirements.",
        "Collaborated cross-functionally to ship features on schedule with high quality.",
        "Improved processes and documentation to increase team efficiency.",
    ]
    if parsed_data.get("experience"):
        for exp in parsed_data["experience"][:2]:
            title = exp.get("title", "Professional")
            company = exp.get("company", "organization")
            bullets.append(f"As {title} at {company}, drove results matching job priorities.")

    improvements = [
        "Mirror exact phrases from the job description in your summary.",
        "Quantify achievements with metrics (%, $, time saved).",
        "Move the most relevant experience to the top.",
    ]
    if missing_focus:
        improvements.append(f"Add evidence of: {', '.join(missing_focus)}")

    summary = parsed_data.get("summary") or "Results-driven professional seeking to contribute expertise."
    customized = f"{summary} Focused on {', '.join(highlight[:5])} per role requirements."

    return {
        "optimized_bullets": bullets[:8],
        "improvements": improvements,
        "customized_summary": customized,
        "skills_to_highlight": highlight,
    }
