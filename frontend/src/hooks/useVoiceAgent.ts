import { useCallback, useEffect, useRef, useState } from "react";

import { api, isBackendConfigured } from "../services/api";
import { VoiceWebSocket, type WebSocketStatus } from "../services/websocket";
import type { BackendStatus, Conversation, Message, VoiceSettings, VoiceState } from "../types/voice";
import { useMicrophone } from "./useMicrophone";
import { useSpeechRecognition } from "./useSpeechRecognition";
import { useTextToSpeech } from "./useTextToSpeech";

export function useVoiceAgent(settings: VoiceSettings) {
  const [state, setState] = useState<VoiceState>("IDLE");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(false);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>(
    isBackendConfigured ? "checking" : "unconfigured",
  );
  const [webSocketStatus, setWebSocketStatus] = useState<WebSocketStatus>(
    isBackendConfigured ? "disconnected" : "unconfigured",
  );
  const microphone = useMicrophone();
  const recognition = useSpeechRecognition(settings.language);
  const speech = useTextToSpeech(settings.volume);
  const ws = useRef<VoiceWebSocket | null>(null);
  const requestCounter = useRef(0);
  const activeRequest = useRef("");
  const requestController = useRef<AbortController | null>(null);
  const submissionInFlight = useRef(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const recordingParts = useRef<Blob[]>([]);

  const refreshConversations = useCallback(async () => {
    if (!isBackendConfigured) return;
    try {
      setConversations(await api.listConversations());
    } catch (err) {
      setError(toUserMessage(err));
    }
  }, []);

  const checkBackend = useCallback(async () => {
    if (!isBackendConfigured) {
      setBackendStatus("unconfigured");
      setWebSocketStatus("unconfigured");
      return false;
    }
    setBackendStatus("checking");
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const health = await api.health();
        const ready = health.status === "ok";
        setBackendStatus(ready ? (health.gemini_configured ? "connected" : "degraded") : "unavailable");
        setError(health.gemini_configured ? "" : "The backend is online, but its Gemini API key is not configured.");
        return ready;
      } catch (err) {
        lastError = err;
        if (attempt === 0) await new Promise((resolve) => window.setTimeout(resolve, 1500));
      }
    }
    setBackendStatus("unavailable");
    setError(toUserMessage(lastError));
    return false;
  }, []);

  useEffect(() => {
    let disposed = false;
    const initialize = async () => {
      if (await checkBackend() && !disposed) await refreshConversations();
    };
    void initialize();

    const timer = window.setInterval(() => {
      if (!disposed && document.visibilityState === "visible") void checkBackend();
    }, 60_000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [checkBackend, refreshConversations]);

  useEffect(() => {
    if (!conversation) return;
    ws.current?.close();
    ws.current = new VoiceWebSocket(
      conversation.id,
      (event) => {
        if (event.type === "error" && typeof event.message === "string") setError(event.message);
      },
      setWebSocketStatus,
    );
    ws.current.connect();
    return () => ws.current?.close();
  }, [conversation?.id]);

  const interrupt = useCallback(() => {
    const interruptedRequest = activeRequest.current;
    activeRequest.current = "";
    requestController.current?.abort();
    requestController.current = null;
    submissionInFlight.current = false;
    speech.stop();
    if (interruptedRequest) ws.current?.send({ type: "interrupt", request_id: interruptedRequest });
    setState("INTERRUPTED");
  }, [speech.stop]);

  const sendMessage = useCallback(async (text: string): Promise<boolean> => {
    const clean = text.trim();
    if (!clean) return false;
    if (submissionInFlight.current) {
      if (state === "SPEAKING") interrupt();
      else return false;
    }
    if (!isBackendConfigured) {
      setError("Backend is not configured for this deployment. Configure the production API URL first.");
      setState("ERROR");
      return false;
    }

    submissionInFlight.current = true;
    const requestId = `request-${++requestCounter.current}`;
    const controller = new AbortController();
    requestController.current = controller;
    activeRequest.current = requestId;
    let requestFailed = false;

    try {
      setState("THINKING");

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: clean,
        created_at: new Date().toISOString(),
      };
      setMessages((previous) => [...previous, userMessage]);
      setError("");

      const response = await api.chat({
        message: clean,
        conversation_id: conversation?.id ?? null,
        system_prompt: settings.systemPrompt,
        model: settings.model,
        temperature: 0.7,
        response_length: settings.verbosity,
        request_id: requestId,
      }, controller.signal);
      if (activeRequest.current !== requestId || response.request_id && response.request_id !== requestId) {
        return false;
      }

      setMessages((previous) => [...previous, response.message]);
      if (conversation?.id !== response.conversation_id) {
        const now = response.message.created_at;
        setConversation({
          id: response.conversation_id,
          title: clean.slice(0, 80),
          summary: null,
          created_at: now,
          updated_at: now,
          messages: [userMessage, response.message],
        });
      }
      await refreshConversations();

      if (!muted) {
        setState("SPEAKING");
        try {
          if (settings.voiceProvider === "neural") {
            const audio = await api.synthesize(response.message.content, settings.voice, settings.speed);
            await speech.speakNeural(audio);
          } else {
            await speech.speakBrowser(response.message.content, settings.voice, settings.speed);
          }
        } catch (speechError) {
          if (activeRequest.current !== requestId) return false;
          if (settings.voiceProvider === "neural") {
            setError("Neural speech is unavailable; using browser speech instead.");
            try {
              await speech.speakBrowser(response.message.content, "", settings.speed);
            } catch (fallbackError) {
              setError(toUserMessage(fallbackError));
            }
          } else {
            setError(toUserMessage(speechError));
          }
        }
      }
      return true;
    } catch (err) {
      if (activeRequest.current === requestId) {
        requestFailed = true;
        setState("ERROR");
        setError(toUserMessage(err));
      }
      return false;
    } finally {
      if (activeRequest.current === requestId) {
        activeRequest.current = "";
        requestController.current = null;
        submissionInFlight.current = false;
        if (!requestFailed) {
          if (settings.continuous && settings.automaticListening && recognition.supported) {
            setState("LISTENING");
            try {
              recognition.start();
            } catch (err) {
              setState("ERROR");
              setError(toUserMessage(err));
            }
          } else {
            setState("IDLE");
          }
        }
      }
    }
  }, [
    conversation,
    interrupt,
    muted,
    recognition.start,
    recognition.supported,
    refreshConversations,
    settings,
    state,
    speech.speakBrowser,
    speech.speakNeural,
  ]);

  const startListening = useCallback(async () => {
    if (state === "CONNECTING") return;
    if (state === "SPEAKING" || state === "THINKING" || state === "PROCESSING") interrupt();
    setError("");
    setState("CONNECTING");
    try {
      const stream = await microphone.start();
      if (recognition.supported) {
        recognition.reset();
        recognition.start();
        setState("LISTENING");
        return;
      }
      if (!("MediaRecorder" in window)) {
        throw new Error("Speech recognition is unavailable and this browser cannot record fallback audio.");
      }
      recordingParts.current = [];
      const activeRecorder = new MediaRecorder(stream);
      activeRecorder.ondataavailable = (event) => {
        if (event.data.size) recordingParts.current.push(event.data);
      };
      activeRecorder.onstop = async () => {
        const audio = new Blob(recordingParts.current, {
          type: activeRecorder.mimeType || "audio/webm",
        });
        recordingParts.current = [];
        recorder.current = null;
        if (!audio.size) {
          setState("IDLE");
          setError("No audio was recorded. Try speaking again.");
          return;
        }
        setState("PROCESSING");
        try {
          const result = await api.transcribe(audio, settings.language);
          if (!result.text.trim()) {
            setState("IDLE");
            setError("No speech was recognized. Try again.");
            return;
          }
          await sendMessage(result.text);
        } catch (err) {
          setState("ERROR");
          setError(toUserMessage(err));
        }
      };
      activeRecorder.start();
      recorder.current = activeRecorder;
      setState("LISTENING");
    } catch (err) {
      microphone.stop();
      setState("ERROR");
      setError(toMicrophoneMessage(err));
    }
  }, [interrupt, microphone.start, microphone.stop, recognition, sendMessage, settings.language, state]);

  const stopListening = useCallback(() => {
    recognition.stop();
    const activeRecorder = recorder.current;
    if (activeRecorder?.state === "recording") activeRecorder.stop();
    microphone.stop();
  }, [microphone.stop, recognition.stop]);

  useEffect(() => {
    if (!recognition.finalText || state !== "LISTENING") return;
    const text = recognition.finalText;
    recognition.reset();
    stopListening();
    setState("PROCESSING");
    void sendMessage(text);
  }, [recognition.finalText, recognition.reset, sendMessage, state, stopListening]);

  useEffect(() => {
    if (recognition.error) {
      setError(toRecognitionMessage(recognition.error));
      setState("ERROR");
    }
  }, [recognition.error]);

  useEffect(() => {
    if (!recognition.supported && state === "LISTENING" && !recorder.current) {
      return;
    }
    if (recognition.supported && state === "LISTENING" && !recognition.recognizing && !recognition.finalText) {
      setState("IDLE");
    }
  }, [recognition.finalText, recognition.recognizing, recognition.supported, state]);

  const newConversation = useCallback(async () => {
    interrupt();
    stopListening();
    setMessages([]);
    setConversation(null);
    setError("");
    setState("IDLE");
    if (!isBackendConfigured) return;
    try {
      const created = await api.createConversation();
      setConversation(created);
      await refreshConversations();
    } catch (err) {
      setError(toUserMessage(err));
    }
  }, [interrupt, refreshConversations, stopListening]);

  const openConversation = useCallback(async (id: string) => {
    try {
      interrupt();
      stopListening();
      const item = await api.getConversation(id);
      setConversation(item);
      setMessages(item.messages);
      setError("");
      setState("IDLE");
    } catch (err) {
      setError(toUserMessage(err));
    }
  }, [interrupt, stopListening]);

  const deleteConversation = useCallback(async (id: string) => {
    try {
      await api.deleteConversation(id);
      if (conversation?.id === id) {
        interrupt();
        setConversation(null);
        setMessages([]);
      }
      await refreshConversations();
    } catch (err) {
      setError(toUserMessage(err));
    }
  }, [conversation?.id, interrupt, refreshConversations]);

  const endConversation = useCallback(() => {
    interrupt();
    stopListening();
    setState("IDLE");
  }, [interrupt, stopListening]);

  return {
    state,
    conversation,
    messages,
    conversations,
    error,
    muted,
    setMuted,
    backendStatus,
    webSocketStatus,
    checkBackend,
    isBusy: state === "THINKING" || state === "PROCESSING" || state === "CONNECTING",
    microphoneLevel: microphone.level,
    microphones: microphone.devices,
    recognitionInterim: recognition.interim,
    recognitionSupported: recognition.supported,
    startListening,
    stopListening,
    sendMessage,
    interrupt,
    endConversation,
    newConversation,
    openConversation,
    deleteConversation,
  };
}

function toUserMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "The request failed unexpectedly. Please try again.";
}

function toMicrophoneMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
      return "Microphone permission was denied. Allow microphone access in your browser and retry.";
    }
    if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
      return "No microphone was found. Connect a microphone and try again.";
    }
    if (error.name === "NotReadableError" || error.name === "TrackStartError") {
      return "The microphone is busy in another app. Close it and retry.";
    }
  }
  return toUserMessage(error);
}

function toRecognitionMessage(code: string): string {
  if (code === "not-allowed" || code === "service-not-allowed") {
    return "Speech recognition permission was denied. Allow microphone access and retry.";
  }
  if (code === "audio-capture") return "No microphone is available for speech recognition.";
  if (code === "network") return "Browser speech recognition is unavailable due to a network error.";
  return `Speech recognition failed (${code}). Try again or use text input.`;
}
