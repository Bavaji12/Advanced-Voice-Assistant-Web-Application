export type VoiceState =
  | "IDLE"
  | "CONNECTING"
  | "LISTENING"
  | "PROCESSING"
  | "THINKING"
  | "SPEAKING"
  | "INTERRUPTED"
  | "ERROR";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  title: string;
  summary: string | null;
  created_at: string;
  updated_at: string;
  messages: Message[];
}

export interface VoiceSettings {
  model: string;
  voiceProvider: "browser" | "neural";
  voice: string;
  language: string;
  speed: number;
  volume: number;
  continuous: boolean;
  automaticListening: boolean;
  theme: "dark" | "light";
  verbosity: "concise" | "balanced" | "detailed";
  systemPrompt: string;
}

export interface ChatRequest {
  message: string;
  conversation_id: string | null;
  system_prompt?: string;
  model?: string;
  temperature: number;
  response_length: VoiceSettings["verbosity"];
  request_id?: string;
}

export type BackendStatus =
  | "checking"
  | "connected"
  | "degraded"
  | "unavailable"
  | "unconfigured";

export interface ChatResponse {
  conversation_id: string;
  message: Message;
  request_id?: string;
}

declare global {
  interface SpeechRecognitionEvent extends Event {
    readonly resultIndex: number;
    readonly results: SpeechRecognitionResultList;
  }
  interface SpeechRecognitionErrorEvent extends Event {
    readonly error: string;
  }
  interface SpeechRecognition {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onresult: ((event: SpeechRecognitionEvent) => void) | null;
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
    onstart: (() => void) | null;
    onend: (() => void) | null;
    start(): void;
    stop(): void;
    abort(): void;
  }
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  }
}
