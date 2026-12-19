import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.gemini_service import GeminiService


client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_create_list_and_delete_conversation():
    created = client.post("/api/conversations")
    assert created.status_code == 200
    conversation_id = created.json()["id"]

    listed = client.get("/api/conversations")
    assert any(item["id"] == conversation_id for item in listed.json())

    deleted = client.delete(f"/api/conversations/{conversation_id}")
    assert deleted.status_code == 200
    assert deleted.json() == {"deleted": True}


@pytest.mark.asyncio
async def test_gemini_missing_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with pytest.raises(RuntimeError, match="GEMINI_API_KEY"):
        await GeminiService().generate([{"role": "user", "content": "Hello"}])


def test_chat_uses_mocked_gemini(monkeypatch):
    async def fake_generate(self, history, system_prompt=None, temperature=0.7, response_length="concise"):
        return "Hello! How can I help?"

    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setattr(GeminiService, "generate", fake_generate)

    response = client.post("/api/chat", json={"message": "Hello"})
    assert response.status_code == 200
    body = response.json()
    assert body["message"]["role"] == "assistant"
    assert body["message"]["content"] == "Hello! How can I help?"


def test_conversation_context(monkeypatch):
    async def fake_generate(self, history, system_prompt=None, temperature=0.7, response_length="concise"):
        contents = [item["content"] for item in history]
        return f"Context: {' | '.join(contents)}"

    monkeypatch.setattr(GeminiService, "generate", fake_generate)
    first = client.post("/api/chat", json={"message": "My name is Sam"})
    conversation_id = first.json()["conversation_id"]
    second = client.post("/api/chat", json={"conversation_id": conversation_id, "message": "What is my name?"})
    assert "Sam" in second.json()["message"]["content"]
    assert second.json()["conversation_id"] == conversation_id
