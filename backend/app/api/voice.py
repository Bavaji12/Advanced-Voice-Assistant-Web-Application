from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response

from ..schemas import SynthesizeRequest
from ..services.stt_service import SttService
from ..services.tts_service import TtsService

router = APIRouter(prefix="/api/voice", tags=["voice"])


@router.post("/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    language: str = Form("en-US"),
):
    max_audio_bytes = 25 * 1024 * 1024
    audio = await file.read(max_audio_bytes + 1)
    if not audio:
        raise HTTPException(status_code=400, detail="Audio file is empty")
    if len(audio) > max_audio_bytes:
        raise HTTPException(status_code=413, detail="Audio file is too large")
    try:
        text = await SttService().transcribe(audio, file.content_type or "audio/webm", language)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"text": text}


@router.post("/synthesize")
async def synthesize(payload: SynthesizeRequest):
    try:
        audio, content_type = await TtsService().synthesize(
            payload.text,
            payload.voice,
            payload.speed,
        )
    except (RuntimeError, ValueError) as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return Response(content=audio, media_type=content_type)
