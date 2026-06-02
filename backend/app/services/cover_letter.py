from typing import Any, Dict

from app.services.gemini import gemini_service


def generate_cover_letter(
    resume_text: str,
    parsed_data: Dict[str, Any],
    job_description: str,
    company_name: str = "",
    role_title: str = "",
) -> dict:
    contact = parsed_data.get("contact", {}) if parsed_data else {}
    name_hint = contact.get("name", "Applicant")

    if gemini_service.is_available:
        letter = gemini_service.generate(
            f"""Write a professional cover letter (3-4 paragraphs) for this application.
Do not use placeholder brackets. Use a confident, specific tone.

Applicant context from resume:
{resume_text[:5000]}

Job description:
{job_description[:6000]}

Company: {company_name or 'the company'}
Role: {role_title or 'the position'}
"""
        )
        if letter:
            return {"cover_letter": letter, "tone": "professional"}

    company = company_name or "your organization"
    role = role_title or "the open position"
    skills = ", ".join((parsed_data or {}).get("skills", [])[:5]) or "relevant technical and interpersonal skills"

    letter = f"""Dear Hiring Manager,

I am writing to express my strong interest in the {role} at {company}. With a background that aligns closely with your requirements, I am confident I can contribute meaningfully to your team from day one.

My experience includes work highlighted in my resume, with strengths in {skills}. I have consistently delivered results by combining technical execution with clear communication and collaboration. The responsibilities outlined in your job description resonate with my career trajectory and the impact I aim to make in my next role.

I would welcome the opportunity to discuss how my skills and enthusiasm can support {company}'s goals. Thank you for considering my application.

Sincerely,
{name_hint}
"""
    return {"cover_letter": letter.strip(), "tone": "professional"}
