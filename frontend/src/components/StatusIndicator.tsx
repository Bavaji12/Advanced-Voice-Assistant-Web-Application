import type { VoiceState } from "../types/voice";

export function StatusIndicator({ state, interim }: { state: VoiceState; interim: string }) {
  const labels: Record<VoiceState, string> = {
    IDLE: "Ready",
    CONNECTING: "Connecting",
    LISTENING: interim ? interim : "Listening...",
    PROCESSING: "Processing",
    THINKING: "Thinking...",
    SPEAKING: "Speaking",
    INTERRUPTED: "Interrupted",
    ERROR: "Something went wrong",
  };
  return (
    <div className="text-center">
      <div className="text-xs font-semibold uppercase tracking-[0.28em] text-zinc-500">{labels[state]}</div>
    </div>
  );
}
