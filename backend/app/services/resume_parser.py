import json
import re
from pathlib import Path
from typing import Any, Dict, List

from docx import Document
from pypdf import PdfReader

from app.services.gemini import gemini_service

SKILL_PATTERNS = [
    r"\b(?:Python|JavaScript|TypeScript|Java|C\+\+|Go|Rust|SQL|React|Vue|Angular|Node\.js|FastAPI|Django|Flask|AWS|Azure|GCP|Docker|Kubernetes|Git|CI/CD|Agile|Scrum|REST|GraphQL|MongoDB|PostgreSQL|Redis|TensorFlow|PyTorch|Machine Learning|Data Analysis|Excel|Power BI|Tableau|Figma|HTML|CSS|Tailwind|Linux|Windows|Communication|Leadership|Project Management)\b",
]


def extract_text_from_pdf(file_path: str) -> str:
    reader = PdfReader(file_path)
    parts = []
    for page in reader.pages:
        text = page.extract_text()
        if text:
            parts.append(text)
    return "\n".join(parts).strip()


def extract_text_from_docx(file_path: str) -> str:
    doc = Document(file_path)
    return "\n".join(p.text for p in doc.paragraphs if p.text.strip()).strip()


def extract_text(file_path: str, file_type: str) -> str:
    path = Path(file_path)
    ext = file_type.lower() if file_type else path.suffix.lower()
    if ext in (".pdf", "pdf"):
        return extract_text_from_pdf(file_path)
    if ext in (".docx", "docx"):
        return extract_text_from_docx(file_path)
    raise ValueError(f"Unsupported file type: {file_type}")


def _extract_skills_heuristic(text: str) -> List[str]:
    found = set()
    for pattern in SKILL_PATTERNS:
        for match in re.finditer(pattern, text, re.IGNORECASE):
            found.add(match.group().strip())
    return sorted(found, key=str.lower)


def _extract_sections(text: str) -> Dict[str, Any]:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    email_match = re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", text)
    phone_match = re.search(r"(\+?\d[\d\s().-]{7,}\d)", text)

    contact = {}
    if email_match:
        contact["email"] = email_match.group()
    if phone_match:
        contact["phone"] = phone_match.group().strip()

    summary = ""
    for i, line in enumerate(lines[:8]):
        if len(line) > 40 and "experience" not in line.lower():
            summary = line
            break

    return {
        "summary": summary,
        "skills": _extract_skills_heuristic(text),
        "experience": [],
        "education": [],
        "contact": contact,
        "raw_line_count": len(lines),
    }


def parse_resume_with_ai(text: str) -> Dict[str, Any]:
    if not gemini_service.is_available:
        return _extract_sections(text)

    result = gemini_service.generate_json(
        f"""Parse this resume text into structured JSON with keys:
summary (string), skills (array of strings), experience (array of objects with title, company, dates, bullets),
education (array of objects with degree, school, year), contact (object with email, phone, linkedin).

Resume:
{text[:12000]}
"""
    )
    if result and isinstance(result, dict):
        return {
            "summary": result.get("summary", ""),
            "skills": result.get("skills", []) or _extract_skills_heuristic(text),
            "experience": result.get("experience", []),
            "education": result.get("education", []),
            "contact": result.get("contact", {}),
        }
    return _extract_sections(text)


def parse_resume(file_path: str, file_type: str) -> tuple[str, Dict[str, Any]]:
    raw_text = extract_text(file_path, file_type)
    if not raw_text:
        raise ValueError("Could not extract text from the uploaded file.")
    parsed = parse_resume_with_ai(raw_text)
    return raw_text, parsed


def parsed_to_json(parsed: Dict[str, Any]) -> str:
    return json.dumps(parsed)
