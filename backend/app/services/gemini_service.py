import os

import httpx

DEFAULT_SYSTEM_PROMPT = (
    "You are a highly intelligent, friendly, professional AI voice assistant. "
    "Respond naturally and conversationally, keep answers clear and concise unless detail is requested, "
    "remember context in the current conversation, ask clarifying questions when needed, "
    "never invent facts, explain technical concepts simply, and maintain a natural spoken style."
)


class GeminiService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY", "")
        self.model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

    async def generate(self, history: list[dict], system_prompt: str | None = None,
                       temperature: float = 0.7, response_length: str = "concise") -> str:
        if not self.api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured")

        length_instruction = {
            "concise": "Keep the spoken response brief.",
            "balanced": "Use a moderate amount of detail.",
            "detailed": "Provide a complete detailed explanation.",
        }.get(response_length, "Keep the spoken response brief.")
        prompt = f"{system_prompt or DEFAULT_SYSTEM_PROMPT}\n{length_instruction}"
        contents = [{"role": ("model" if item["role"] == "assistant" else "user"),
                     "parts": [{"text": item["content"]}]} for item in history]

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
        payload = {
            "system_instruction": {"parts": [{"text": prompt}]},
            "contents": contents,
            "generationConfig": {"temperature": temperature, "maxOutputTokens": 800},
        }
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(url, params={"key": self.api_key}, json=payload)
            if response.status_code >= 400:
                detail = response.text[:500]
                raise RuntimeError(f"Gemini request failed ({response.status_code})")
            data = response.json()
        try:
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()
        except (KeyError, IndexError, TypeError):
            raise RuntimeError("Gemini returned no usable response")
