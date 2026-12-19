import { afterEach, describe, expect, it, vi } from "vitest";

import { VoiceWebSocket } from "./websocket";

class FakeWebSocket {
  static OPEN = 1;
  static instances: FakeWebSocket[] = [];
  readyState = 0;
  onopen: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;

  constructor(readonly url: URL) {
    FakeWebSocket.instances.push(this);
  }

  send() {}

  close() {
    this.readyState = 3;
    this.onclose?.({} as CloseEvent);
  }
}

describe("VoiceWebSocket", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    FakeWebSocket.instances = [];
  });

  it("uses the local WebSocket in development and reconnects after disconnect", () => {
    vi.useFakeTimers();
    vi.stubGlobal("WebSocket", FakeWebSocket);
    vi.stubGlobal("window", {
      location: { protocol: "http:" },
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
    });
    const statuses: string[] = [];
    const client = new VoiceWebSocket("conversation-1", () => undefined, (status) => statuses.push(status));

    client.connect();
    expect(FakeWebSocket.instances[0].url.href).toBe(
      "ws://localhost:8000/ws/voice/conversation-1",
    );
    FakeWebSocket.instances[0].onclose?.({} as CloseEvent);
    vi.advanceTimersByTime(1000);
    expect(FakeWebSocket.instances).toHaveLength(2);
    expect(statuses).toContain("disconnected");

    client.close();
    vi.advanceTimersByTime(60_000);
    expect(FakeWebSocket.instances).toHaveLength(2);
  });
});
