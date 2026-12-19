from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..schemas import ChatRequest, ChatResponse
from ..services.conversation_service import ConversationService
from ..services.gemini_service import GeminiService

router = APIRouter(prefix="/api", tags=["chat"])


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest, db: Session = Depends(get_db)):
    service = ConversationService(db, GeminiService())
    try:
        conversation, message = await service.chat(
            request.conversation_id,
            request.message,
            request.system_prompt,
            request.model,
            request.temperature,
            request.response_length,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return ChatResponse(conversation_id=conversation.id, message=message, request_id=request.request_id)
