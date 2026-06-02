import json
import re
from collections import Counter
from typing import List, Tuple

from app.services.gemini import gemini_service

STOP_WORDS = {
    "the", "and", "for", "with", "you", "your", "our", "will", "this", "that", "from",
    "are", "have", "has", "been", "was", "were", "into", "about", "their", "they",
    "who", "what", "when", "where", "which", "while", "would", "should", "could",
    "able", "work", "team", "role", "job", "using", "use", "used", "including",
    "such", "other", "than", "then", "them", "these", "those", "through", "during",
    "within", "across", "well", "also", "may", "must", "can", "all", "any", "each",
}

TECH_SKILL_HINTS = [
    "python", "javascript", "typescript", "java", "react", "node", "sql", "aws",
    "docker", "kubernetes", "agile", "scrum", "api", "rest", "graphql", "django",
    "fastapi", "flask", "spring", "angular", "vue", "git", "ci/cd", "ml", "ai",
    "data", "analytics", "excel", "tableau", "power bi", "figma", "linux",
    "communication", "leadership", "management", "problem solving",
]


def _tokenize(text: str) -> List[str]:
    tokens = re.findall(r"[a-zA-Z+#/]{2,}", text.lower())
    return [t for t in tokens if t not in STOP_WORDS and len(t) > 2]


def _heuristic_analysis(content: str) -> Tuple[List[str], List[str]]:
    tokens = _tokenize(content)
    bigrams = [f"{tokens[i]} {tokens[i+1]}" for i in range(len(tokens) - 1)]
    counter = Counter(tokens + bigrams)
    keywords = [word for word, _ in counter.most_common(25) if word not in STOP_WORDS]

    content_lower = content.lower()
    skills = []
    for skill in TECH_SKILL_HINTS:
        if skill in content_lower:
            skills.append(skill.title() if len(skill) > 3 else skill.upper())

    requirements_section = ""
    for header in ["requirements", "qualifications", "must have", "required"]:
        idx = content_lower.find(header)
        if idx != -1:
            requirements_section = content[idx : idx + 2000]
            break

    if requirements_section:
        req_tokens = _tokenize(requirements_section)
        skills.extend([t for t in req_tokens if t in TECH_SKILL_HINTS or len(t) > 4][:15])

    skills = list(dict.fromkeys(skills))[:20]
    return keywords[:30], skills


def analyze_job_description(content: str) -> Tuple[List[str], List[str]]:
    if gemini_service.is_available:
        result = gemini_service.generate_json(
            f"""Analyze this job description. Return JSON with:
keywords: array of 20 important ATS keywords/phrases,
required_skills: array of required technical and soft skills.

Job description:
{content[:10000]}
"""
        )
        if result:
            keywords = result.get("keywords", [])
            skills = result.get("required_skills", result.get("skills", []))
            if keywords or skills:
                return list(keywords)[:30], list(skills)[:25]

    return _heuristic_analysis(content)


def lists_to_json(keywords: List[str], skills: List[str]) -> Tuple[str, str]:
    return json.dumps(keywords), json.dumps(skills)
