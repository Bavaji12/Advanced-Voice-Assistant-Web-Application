import type { ChatRequest, ChatResponse, Conversation } from "../types/voice";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(typeof body.detail === "string" ? body.detail : "Request failed");
  }
  return response.json();
}

export const api = {
  health: () => request<{ status: string; gemini_configured: boolean }>("/api/health"),
  createConversation: () =>
    request<Conversation>("/api/conversations", { method: "POST" }),
  listConversations: () => request<Conversation[]>("/api/conversations"),
  getConversation: (id: string) => request<Conversation>(`/api/conversations/${id}`),
  deleteConversation: (id: string) =>
    request<{ deleted: boolean }>(`/api/conversations/${id}`, { method: "DELETE" }),
  chat: (body: ChatRequest) =>
    request<ChatResponse>("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  transcribe: async (blob: Blob, language: string) => {
    const form = new FormData();
    form.append("file", blob, "recording.webm");
    form.append("language", language);
    const response = await fetch(`${BASE_URL}/api/voice/transcribe`, { method: "POST", body: form });
    if (!response.ok) throw new Error("Backend transcription failed");
    return response.json() as Promise<{ text: string }>;
  },
  synthesize: async (text: string, voice: string, speed: number) => {
    const response = await fetch(`${BASE_URL}/api/voice/synthesize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice, speed }),
    });
    if (!response.ok) throw new Error("Neural speech synthesis failed");
    return response.blob();
  },
};
