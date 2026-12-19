import type { Message } from "../types/voice";

export function TranscriptPanel({ messages }: { messages: Message[] }) {
  if (!messages.length) return null;
  return (
    <div className="transcript-panel" aria-live="polite">
      {messages.slice(-4).map((message) => (
        <div className={`transcript-message ${message.role}`} key={message.id}>
          <span>{message.role === "user" ? "You" : "Voice AI"}</span>
          <p>{message.content}</p>
        </div>
      ))}
    </div>
  );
}
