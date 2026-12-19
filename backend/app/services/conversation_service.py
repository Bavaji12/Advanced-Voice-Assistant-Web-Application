from sqlalchemy.orm import Session

from ..models import Conversation, Message
from .gemini_service import GeminiService


class ConversationService:
    def __init__(self, db: Session, gemini: GeminiService):
        self.db = db
        self.gemini = gemini

    def create(self) -> Conversation:
        conversation = Conversation(title="New conversation")
        self.db.add(conversation)
        self.db.commit()
        self.db.refresh(conversation)
        return conversation

    def get(self, conversation_id: str) -> Conversation | None:
        return self.db.get(Conversation, conversation_id)

    def list(self) -> list[Conversation]:
        return self.db.query(Conversation).order_by(Conversation.updated_at.desc()).all()

    def delete(self, conversation_id: str) -> bool:
        conversation = self.get(conversation_id)
        if not conversation:
            return False
        self.db.delete(conversation)
        self.db.commit()
        return True

    async def chat(self, conversation_id: str | None, message: str, system_prompt: str | None,
                   model: str | None, temperature: float, response_length: str) -> tuple[Conversation, Message]:
        conversation = self.get(conversation_id) if conversation_id else Conversation(title="New conversation")
        if conversation_id and not conversation:
            raise ValueError("Conversation not found")
        if conversation is None:
            raise RuntimeError("Conversation could not be created")

        self.db.add(conversation)
        self.db.flush()
        user_message = Message(conversation_id=conversation.id, role="user", content=message)
        self.db.add(user_message)
        self.db.flush()

        history = [{"role": item.role, "content": item.content} for item in conversation.messages]
        try:
            text = await self.gemini.generate(
                history, system_prompt, temperature, response_length, model
            )
        except Exception:
            self.db.rollback()
            raise

        assistant_message = Message(conversation_id=conversation.id, role="assistant", content=text)
        conversation.title = message[:80] if conversation.title == "New conversation" else conversation.title
        self.db.add(assistant_message)
        self.db.commit()
        self.db.refresh(conversation)
        return conversation, assistant_message
