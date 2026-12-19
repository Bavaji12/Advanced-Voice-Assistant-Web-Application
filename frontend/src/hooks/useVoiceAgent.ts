import { useCallback, useEffect, useRef, useState } from "react";

import { api, isBackendConfigured } from "../services/api";
import { VoiceWebSocket } from "../services/websocket";
import type { Conversation, Message, VoiceSettings, VoiceState } from "../types/voice";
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
  const microphone = useMicrophone();
  const recognition = useSpeechRecognition(settings.language);
  const speech = useTextToSpeech(settings.volume);
  const ws = useRef<VoiceWebSocket | null>(null);
  const requestCounter = useRef(0);
  const activeRequest = useRef("");

  const refreshConversations = useCallback(async () => {
    if (!isBackendConfigured) return;
    try {
      setConversations(await api.listConversations());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load conversations");
    }
  }, []);

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  useEffect(() => {
    if (!conversation) return;
    ws.current?.close();
    ws.current = new VoiceWebSocket(conversation.id, () => undefined);
    ws.current.connect();
    return () => ws.current?.close();
  }, [conversation?.id]);

  const interrupt = useCallback(() => {
    speech.stop();
    activeRequest.current = "";
    ws.current?.send({ type: "interrupt", request_id: activeRequest.current });
    setState("INTERRUPTED");
  }, [speech]);

  const startListening = useCallback(async () => {
    setError("");
    setState("CONNECTING");
    try {
      await microphone.start();
      if (recognition.supported) {
        recognition.reset();
        recognition.start();
        setState("LISTENING");
      } else {
        setState("LISTENING");
      }
    } catch (err) {
      setState("ERROR");
      setError(err instanceof Error ? err.message : "Microphone access failed");
    }
  }, [microphone, recognition]);

  const stopListening = useCallback(() => {
    recognition.stop();
    microphone.stop();
  }, [microphone, recognition]);

  const sendMessage = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (!isBackendConfigured) {
      setError("Backend is not configured for this deployment. The API must be deployed before chat can be used.");
      setState("ERROR");
      return;
    }
    if (!conversation) {
      const created = await api.createConversation();
      setConversation(created);
    }
    const requestId = `request-${++requestCounter.current}`;
    activeRequest.current = requestId;
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: clean,
      created_at: new Date().toISOString(),
    };
    setMessages((previous) => [...previous, userMessage]);
    setState("THINKING");
    try {
      const response = await api.chat({
        message: clean,
        conversation_id: conversation?.id || null,
        system_prompt: settings.systemPrompt,
        temperature: 0.7,
        response_length: settings.verbosity,
        request_id: requestId,
      });
      if (activeRequest.current !== requestId) return;
      setConversation(await api.getConversation(response.conversation_id));
      setMessages((previous) => [...previous, response.message]);
      await refreshConversations();

      if (!muted) {
        setState("SPEAKING");
        try {
          if (settings.voiceProvider === "neural") {
            const blob = await api.synthesize(cleanReply(response.message.content), settings.voice, settings.speed);
            await speech.speakNeural(blob);
          } else {
            await speech.speakBrowser(response.message.content, settings.voice, settings.speed);
          }
        } catch (speechError) {
          setError(speechError instanceof Error ? speechError.message : "Speech output failed");
        }
      }
      if (activeRequest.current === requestId) {
        setState(settings.continuous ? "LISTENING" : "IDLE");
        if (settings.continuous && settings.automaticListening) recognition.start();
      }
    } catch (err) {
      setState("ERROR");
      setError(err instanceof Error ? err.message : "AI request failed");
    }
  }, [conversation, muted, recognition, refreshConversations, settings, speech]);

  useEffect(() => {
    if (recognition.finalText && state === "LISTENING") {
      const text = recognition.finalText;
      recognition.reset();
      stopListening();
      sendMessage(text);
    }
  }, [recognition.finalText, state, recognition, stopListening, sendMessage]);

  const newConversation = async () => {
    if (!isBackendConfigured) {
      setError("Backend is not configured for this deployment. Deploy the API before creating saved conversations.");
      return;
    }
    speech.stop();
    stopListening();
    const created = await api.createConversation();
    setConversation(created);
    setMessages([]);
    setState("IDLE");
    await refreshConversations();
  };

  const openConversation = async (id: string) => {
    if (!isBackendConfigured) return;
    const item = await api.getConversation(id);
    setConversation(item);
    setMessages(item.messages);
    setState("IDLE");
  };

  const deleteConversation = async (id: string) => {
    if (!isBackendConfigured) return;
    await api.deleteConversation(id);
    if (conversation?.id === id) {
      setConversation(null);
      setMessages([]);
    }
    await refreshConversations();
  };

  const endConversation = () => {
    interrupt();
    stopListening();
    setState("IDLE");
  };

  return {
    state, conversation, messages, conversations, error, muted, setMuted,
    microphoneLevel: microphone.level,
    microphones: microphone.devices,
    recognitionInterim: recognition.interim,
    recognitionSupported: recognition.supported,
    startListening, stopListening, sendMessage, interrupt, endConversation,
    newConversation, openConversation, deleteConversation,
  };
}

function cleanReply(text: string) {
  return text.replace(/\s+/g, " ").trim();
}
