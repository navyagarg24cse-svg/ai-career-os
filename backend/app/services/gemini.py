import json
import re
from typing import Any, Dict, Optional

from app.config import get_settings

settings = get_settings()


class GeminiService:
    """Wrapper for Google Gemini API with graceful fallback."""

    def __init__(self):
        self._client = None
        self._configured = bool(settings.gemini_api_key)

    @property
    def is_available(self) -> bool:
        return self._configured

    def _get_model(self):
        if not self._configured:
            return None
        try:
            import google.generativeai as genai

            genai.configure(api_key=settings.gemini_api_key)
            return genai.GenerativeModel(settings.gemini_model)
        except Exception:
            return None

    def generate(self, prompt: str, system_hint: str = "") -> Optional[str]:
        model = self._get_model()
        if not model:
            return None
        try:
            full_prompt = f"{system_hint}\n\n{prompt}" if system_hint else prompt
            response = model.generate_content(full_prompt)
            return response.text.strip() if response and response.text else None
        except Exception:
            return None

    def generate_json(self, prompt: str, system_hint: str = "") -> Optional[Dict[str, Any]]:
        text = self.generate(
            prompt + "\n\nRespond with valid JSON only, no markdown fences.",
            system_hint=system_hint or "You are a career assistant. Return only valid JSON.",
        )
        if not text:
            return None
        cleaned = re.sub(r"^```(?:json)?\s*", "", text.strip())
        cleaned = re.sub(r"\s*```$", "", cleaned)
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            match = re.search(r"\{[\s\S]*\}", cleaned)
            if match:
                try:
                    return json.loads(match.group())
                except json.JSONDecodeError:
                    return None
        return None


gemini_service = GeminiService()
