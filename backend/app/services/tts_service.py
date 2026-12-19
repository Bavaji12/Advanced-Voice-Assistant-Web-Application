import os

import httpx


class TtsService:
    async def synthesize(self, text: str, voice: str = "alloy", speed: float = 1.0) -> tuple[bytes, str]:
        eleven_key = os.getenv("ELEVENLABS_API_KEY", "")
        if eleven_key:
            voice_id = os.getenv("ELEVENLABS_VOICE_ID", voice)
            url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
            async with httpx.AsyncClient(timeout=60) as client:
                response = await client.post(url, headers={"xi-api-key": eleven_key},
                    json={"text": text, "voice_settings": {"speed": speed}})
            if response.status_code >= 400:
                raise RuntimeError("ElevenLabs synthesis request failed")
            return response.content, "audio/mpeg"

        openai_key = os.getenv("OPENAI_API_KEY", "")
        if openai_key:
            async with httpx.AsyncClient(timeout=60) as client:
                response = await client.post(
                    "https://api.openai.com/v1/audio/speech",
                    headers={"Authorization": f"Bearer {openai_key}"},
                    json={"model": os.getenv("OPENAI_TTS_MODEL", "tts-1"),
                          "voice": voice if voice in {"alloy","echo","fable","onyx","nova","shimmer"} else "alloy",
                          "input": text, "speed": speed},
                )
            if response.status_code >= 400:
                raise RuntimeError("OpenAI synthesis request failed")
            return response.content, "audio/mpeg"

        raise RuntimeError("No neural TTS provider configured")
