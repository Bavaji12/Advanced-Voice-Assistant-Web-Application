from datetime import datetime

from pydantic import BaseModel, Field


class MessageSchema(BaseModel):
    id: str
    role: str
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationSchema(BaseModel):
    id: str
    title: str
    summary: str | None = None
    created_at: datetime
    updated_at: datetime
    messages: list[MessageSchema] = []

    model_config = {"from_attributes": True}


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)
    conversation_id: str | None = None
    system_prompt: str | None = None
    temperature: float = Field(default=0.7, ge=0, le=2)
    response_length: str = "concise"
    request_id: str | None = None


class ChatResponse(BaseModel):
    conversation_id: str
    message: MessageSchema
    request_id: str | None = None
