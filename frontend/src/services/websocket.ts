export class VoiceWebSocket {
  private socket: WebSocket | null = null;
  private reconnectTimer: number | undefined;
  private attempt = 0;

  constructor(private sessionId: string, private onEvent: (event: Record<string, unknown>) => void) {}

  connect() {
    const base = import.meta.env.VITE_WS_BASE_URL || "ws://localhost:8000";
    this.socket = new WebSocket(`${base}/ws/voice/${this.sessionId}`);
    this.socket.onmessage = (message) => this.onEvent(JSON.parse(message.data));
    this.socket.onclose = () => this.scheduleReconnect();
  }

  send(event: Record<string, unknown>) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(event));
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    const delay = Math.min(1000 * 2 ** this.attempt, 30000);
    this.attempt += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = undefined;
      this.connect();
    }, delay);
  }

  close() {
    if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
    this.socket?.close();
  }
}
