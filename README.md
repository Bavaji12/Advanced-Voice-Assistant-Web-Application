# Voice AI

A complete real-time voice assistant built with React, FastAPI, SQLite, Web Speech API, and Gemini.

## Features

- Browser microphone capture and Web Speech recognition
- Gemini conversational responses with persistent SQLite history
- Browser SpeechSynthesis fallback and backend neural TTS providers
- OpenAI and ElevenLabs neural TTS configuration
- WebSocket voice event channel with automatic reconnection
- Interruption-safe request IDs and barge-in controls
- Responsive dark/light dashboard and persistent settings
- REST APIs for conversations, chat, transcription, and synthesis

## Prerequisites

- Node.js 20+
- Python 3.11+
- A Gemini API key
- A browser with microphone support (Chrome or Edge recommended)
- Optional: OpenAI or ElevenLabs API key for neural TTS

## Setup

### Backend

```powershell
cd backend
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Set `GEMINI_API_KEY` in `backend/.env`. Start the API:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

For Gemini, use a Google AI Studio key and set `GEMINI_MODEL` if needed. The default model is `gemini-2.0-flash`.

### Frontend

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173`. Microphone access requires localhost or HTTPS.

## Environment Variables

Backend:

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Required for chat and backend STT |
| `GEMINI_MODEL` | Gemini model name |
| `DATABASE_URL` | SQLAlchemy URL; defaults to SQLite |
| `FRONTEND_ORIGIN` | Allowed frontend origin(s), comma-separated |
| `OPENAI_API_KEY` | Optional neural TTS |
| `ELEVENLABS_API_KEY` | Optional neural TTS |
| `ELEVENLABS_VOICE_ID` | ElevenLabs voice ID |

Frontend:

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | FastAPI HTTP base URL |
| `VITE_WS_BASE_URL` | FastAPI WebSocket base URL |

## API

- `POST /api/chat`
- `POST /api/conversations`
- `GET /api/conversations`
- `GET /api/conversations/{id}`
- `DELETE /api/conversations/{id}`
- `POST /api/voice/transcribe`
- `POST /api/voice/synthesize`
- `GET /api/health`
- `WS /ws/voice/{session_id}`

## Testing

Backend:

```powershell
cd backend
$env:PYTHONPATH="."
pytest -q
```

Frontend:

```powershell
cd frontend
npm run build
npm test
```

## Speech Providers

Browser recognition and SpeechSynthesis require no backend credentials. They are useful fallbacks but may vary by browser.

Backend STT uses Gemini multimodal input. Neural TTS is selected under Settings; if an OpenAI or ElevenLabs key is configured, that provider is used. If no neural provider is configured, choose Browser speech in Settings.

## Production Notes

- Serve the frontend over HTTPS.
- Store the database and API secrets outside source control.
- Replace SQLite with PostgreSQL through `DATABASE_URL`.
- Configure reverse-proxy WebSocket upgrade support.
- Add provider-specific rate limiting and authentication before exposing publicly.
- Keep API keys server-side only.

## GitHub Pages

The frontend is deployed through `.github/workflows/pages.yml`. After the repository is pushed:

1. Open repository Settings.
2. Open Pages.
3. Set Source to **GitHub Actions**.
4. Use the Actions deployment URL:
   `https://bavaji12.github.io/Advanced-Voice-Assistant-Web-Application/`

GitHub Pages hosts the frontend. The FastAPI backend must be deployed separately with HTTPS (for example, Render or Railway), then set `VITE_API_BASE_URL` in the Pages workflow or build environment. The `GEMINI_API_KEY` must remain in the backend environment, never in the frontend.
