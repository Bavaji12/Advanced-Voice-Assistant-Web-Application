import { Mic, MicOff, Square } from "lucide-react";
import type { VoiceState } from "../types/voice";

interface Props {
  state: VoiceState;
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  onStop: () => void;
  onEnd: () => void;
}

export function MicrophoneButton({ state, muted, onToggleMute, onStart, onStop, onEnd }: Props) {
  const listening = state === "LISTENING";
  return (
    <div className="voice-controls">
      <button className="round-control" onClick={onToggleMute} aria-label={muted ? "Unmute" : "Mute"}>
        {muted ? <MicOff size={20} /> : <Mic size={20} />}
      </button>
      <button
        className={`mic-button ${listening ? "active" : ""}`}
        onClick={listening ? onStop : onStart}
        aria-label={listening ? "Stop listening" : "Start listening"}
      >
        {listening ? <Square size={22} fill="currentColor" /> : <Mic size={26} />}
      </button>
      <button className="round-control end" onClick={onEnd} aria-label="End conversation">
        <Square size={16} fill="currentColor" />
      </button>
    </div>
  );
}
