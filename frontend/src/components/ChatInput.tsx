import { FormEvent, useState } from "react";
import { Send } from "lucide-react";

export function ChatInput({ onSend, disabled }: { onSend: (text: string) => void; disabled?: boolean }) {
  const [text, setText] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText("");
  };
  return (
    <form className="chat-input" onSubmit={submit}>
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Type a message..."
        disabled={disabled}
        aria-label="Text message"
      />
      <button type="submit" disabled={!text.trim() || disabled} aria-label="Send message">
        <Send size={17} />
      </button>
    </form>
  );
}
