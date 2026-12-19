import asyncio
import uuid

from fastapi import WebSocket, WebSocketDisconnect


class VoiceConnectionManager:
    def __init__(self):
        self.connections: dict[str, WebSocket] = {}

    async def connect(self, session_id: str, websocket: WebSocket):
        await websocket.accept()
        self.connections[session_id] = websocket
        await self.send(session_id, {"type": "connection", "connected": True, "session_id": session_id})

    def disconnect(self, session_id: str):
        self.connections.pop(session_id, None)

    async def send(self, session_id: str, event: dict):
        websocket = self.connections.get(session_id)
        if websocket:
            await websocket.send_json(event)


manager = VoiceConnectionManager()


async def voice_websocket(websocket: WebSocket, session_id: str):
    await manager.connect(session_id, websocket)
    try:
        while True:
            event = await websocket.receive_json()
            event_type = event.get("type")
            if event_type == "interrupt":
                await manager.send(session_id, {
                    "type": "interruption",
                    "request_id": event.get("request_id"),
                    "accepted": True,
                })
            elif event_type == "transcript_final":
                await manager.send(session_id, {
                    "type": "transcription",
                    "text": str(event.get("text", "")).strip(),
                    "final": True,
                })
            elif event_type == "ping":
                await manager.send(session_id, {"type": "pong"})
            else:
                await manager.send(session_id, {"type": "error", "message": "Unsupported event type"})
    except WebSocketDisconnect:
        manager.disconnect(session_id)
    except Exception:
        await websocket.close(code=1011)
        manager.disconnect(session_id)
