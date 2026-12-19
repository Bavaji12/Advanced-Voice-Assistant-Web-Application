from fastapi.testclient import TestClient

from app.main import app


def test_voice_websocket_events():
    client = TestClient(app)
    with client.websocket_connect("/ws/voice/test-session") as websocket:
        connection = websocket.receive_json()
        assert connection["type"] == "connection"

        websocket.send_json({"type": "transcript_final", "text": "hello"})
        transcription = websocket.receive_json()
        assert transcription["type"] == "transcription"
        assert transcription["text"] == "hello"

        websocket.send_json({"type": "interrupt", "request_id": "request-1"})
        interruption = websocket.receive_json()
        assert interruption["type"] == "interruption"
        assert interruption["accepted"] is True
