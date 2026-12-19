export type WebSocketStatus = "connecting" | "connected" | "disconnected" | "unconfigured";

export class VoiceWebSocket {
  private socket: WebSocket | null = null;
  private reconnectTimer: number | undefined;
  private attempt = 0;
  private closed = false;

  constructor(
    private sessionId: string,
    private onEvent: (event: Record<string, unknown>) => void,
    private onStatus: (status: WebSocketStatus) => void = () => undefined,
  ) {}

  connect() {
    if (this.closed) return;
    const configuredUrl = import.meta.env.VITE_WS_BASE_URL?.trim();
    const base = configuredUrl || (import.meta.env.DEV ? "ws://localhost:8000" : "");
    if (!base) {
      this.onStatus("unconfigured");
      return;
    }

    try {
      const url = new URL(base);
      if (url.protocol === "https:") url.protocol = "wss:";
      if (url.protocol === "http:") url.protocol = "ws:";
      if (url.protocol !== "ws:" && url.protocol !== "wss:") {
        throw new Error("WebSocket URL must use ws:// or wss://.");
      }
      if (window.location.protocol === "https:" && url.protocol !== "wss:") {
        throw new Error("A secure wss:// WebSocket URL is required on HTTPS sites.");
      }
      url.pathname = `${url.pathname.replace(/\/+$/, "")}/ws/voice/${encodeURIComponent(this.sessionId)}`;

      this.onStatus("connecting");
      const socket = new WebSocket(url);
      this.socket = socket;
      socket.onopen = () => {
        this.attempt = 0;
        this.onStatus("connected");
      };
      socket.onmessage = (message) => {
        try {
          this.onEvent(JSON.parse(message.data) as Record<string, unknown>);
        } catch {
          this.onStatus("disconnected");
        }
      };
      socket.onerror = () => this.onStatus("disconnected");
      socket.onclose = () => {
        this.onStatus("disconnected");
        this.scheduleReconnect();
      };
    } catch {
      this.onStatus("disconnected");
      this.scheduleReconnect();
    }
  }

  send(event: Record<string, unknown>) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(event));
      return true;
    }
    return false;
  }

  private scheduleReconnect() {
    if (this.closed || this.reconnectTimer !== undefined) return;
    const delay = Math.min(1000 * 2 ** this.attempt, 30_000);
    this.attempt += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = undefined;
      this.connect();
    }, delay);
  }

  close() {
    this.closed = true;
    if (this.reconnectTimer !== undefined) window.clearTimeout(this.reconnectTimer);
    this.reconnectTimer = undefined;
    this.socket?.close(1000, "Session closed");
    this.socket = null;
  }
}
