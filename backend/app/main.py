import os

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.websockets import WebSocket
from sqlalchemy import text

from .api import chat, conversations, voice
from .database import engine
from .database import Base
from .models import Conversation, Message
from .websocket.voice_handler import voice_websocket

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Voice AI", version="1.0.0")
origins = [
    item.strip()
    for item in os.getenv(
        "FRONTEND_ORIGIN",
        "https://bavaji12.github.io,http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

app.include_router(chat.router)
app.include_router(conversations.router)
app.include_router(voice.router)


@app.get("/api/health")
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Database is unavailable") from exc
    return {"status": "ok", "gemini_configured": bool(os.getenv("GEMINI_API_KEY"))}


@app.websocket("/ws/voice/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    await voice_websocket(websocket, session_id)
