from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..schemas import ConversationSchema
from ..services.conversation_service import ConversationService
from ..services.gemini_service import GeminiService

router = APIRouter(prefix="/api/conversations", tags=["conversations"])


@router.post("", response_model=ConversationSchema)
def create_conversation(db: Session = Depends(get_db)):
    return ConversationService(db, GeminiService()).create()


@router.get("", response_model=list[ConversationSchema])
def list_conversations(db: Session = Depends(get_db)):
    return ConversationService(db, GeminiService()).list()


@router.get("/{conversation_id}", response_model=ConversationSchema)
def get_conversation(conversation_id: str, db: Session = Depends(get_db)):
    conversation = ConversationService(db, GeminiService()).get(conversation_id)
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.delete("/{conversation_id}")
def delete_conversation(conversation_id: str, db: Session = Depends(get_db)):
    deleted = ConversationService(db, GeminiService()).delete(conversation_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"deleted": True}
