import os

import httpx


class SttService:
    async def transcribe(self, audio: bytes, mime_type: str, language: str = "en-US") -> str:
        api_key = os.getenv("GEMINI_API_KEY", "")
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured")

        model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
        import base64
        payload = {
            "contents": [{"role": "user", "parts": [
                {"text": f"Transcribe this audio exactly. Use language code {language}. Return only the transcript."},
                {"inline_data": {"mime_type": mime_type, "data": base64.b64encode(audio).decode("ascii")}},
            ]}],
        }
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(url, params={"key": api_key}, json=payload)
        if response.status_code >= 400:
            raise RuntimeError("Speech transcription provider request failed")
        data = response.json()
        try:
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()
        except (KeyError, IndexError, TypeError):
            raise RuntimeError("Speech transcription returned no text")
