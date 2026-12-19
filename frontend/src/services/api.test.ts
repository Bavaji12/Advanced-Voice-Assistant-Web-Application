import { afterEach, describe, expect, it, vi } from "vitest";

import { api } from "./api";

describe("API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses the local backend during development when no URL is configured", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: "ok", gemini_configured: true }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await api.health();

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8000/api/health",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("sends the conversation and model in chat requests", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        conversation_id: "conversation-1",
        message: { id: "message-1", role: "assistant", content: "Hello", created_at: "2026-01-01T00:00:00Z" },
      }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const controller = new AbortController();

    await api.chat({
      message: "Hi",
      conversation_id: "conversation-1",
      model: "gemini-3.1-pro-preview",
      temperature: 0.7,
      response_length: "concise",
    }, controller.signal);

    const [, options] = fetchMock.mock.calls[0];
    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/chat");
    expect(JSON.parse(String(options.body))).toMatchObject({
      conversation_id: "conversation-1",
      model: "gemini-3.1-pro-preview",
    });
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it("surfaces backend cold-start responses clearly", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "The service is starting." }), { status: 503 }),
    ));

    await expect(api.health()).rejects.toThrow("The service is starting.");
  });
});
