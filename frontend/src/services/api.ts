import type { ChatRequest, ChatResponse, Conversation } from "../types/voice";

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
const BASE_URL = configuredBaseUrl || (import.meta.env.DEV ? "http://localhost:8000" : "");
const DEFAULT_TIMEOUT_MS = 120_000;
const MISSING_BACKEND_MESSAGE =
  "Backend URL is missing. Configure VITE_API_BASE_URL for the deployed frontend.";

export const isBackendConfigured = Boolean(BASE_URL);

async function fetchResponse(
  path: string,
  options?: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  if (!BASE_URL) throw new Error(MISSING_BACKEND_MESSAGE);

  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  const cancel = () => controller.abort();
  if (options?.signal?.aborted) controller.abort();
  else options?.signal?.addEventListener("abort", cancel, { once: true });

  try {
    return await fetch(`${BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
    });
  } catch {
    if (options?.signal?.aborted) throw new Error("Request cancelled.");
    if (controller.signal.aborted) {
      throw new Error("The backend took too long to respond. It may be waking from sleep; please retry.");
    }
    throw new Error("Cannot reach the Voice AI backend. Check the service status and try again.");
  } finally {
    globalThis.clearTimeout(timeout);
    options?.signal?.removeEventListener("abort", cancel);
  }
}

async function request<T>(
  path: string,
  options?: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const response = await fetchResponse(path, options, timeoutMs);
  if (!response.ok) {
    const body = await response.json().catch(() => ({ detail: "" }));
    const detail = typeof body.detail === "string" ? body.detail : "";
    if ([502, 503, 504].includes(response.status)) {
      throw new Error(detail || "The backend is waking up or temporarily unavailable. Please retry shortly.");
    }
    throw new Error(detail || `The backend request failed (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string; gemini_configured: boolean }>("/api/health"),
  createConversation: (signal?: AbortSignal) =>
    request<Conversation>("/api/conversations", { method: "POST", signal }),
  listConversations: () => request<Conversation[]>("/api/conversations"),
  getConversation: (id: string) => request<Conversation>(`/api/conversations/${id}`),
  deleteConversation: (id: string) =>
    request<{ deleted: boolean }>(`/api/conversations/${id}`, { method: "DELETE" }),
  chat: (body: ChatRequest, signal?: AbortSignal) =>
    request<ChatResponse>("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    }),
  transcribe: async (blob: Blob, language: string) => {
    const form = new FormData();
    form.append("file", blob, "recording.webm");
    form.append("language", language);
    const response = await fetchResponse("/api/voice/transcribe", { method: "POST", body: form });
    if (!response.ok) {
      const body = await response.json().catch(() => ({ detail: "" }));
      throw new Error(body.detail || `Speech transcription failed (${response.status}).`);
    }
    return response.json() as Promise<{ text: string }>;
  },
  synthesize: async (text: string, voice: string, speed: number) => {
    const response = await fetchResponse("/api/voice/synthesize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice, speed }),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({ detail: "" }));
      throw new Error(body.detail || `Speech synthesis failed (${response.status}).`);
    }
    return response.blob();
  },
};
