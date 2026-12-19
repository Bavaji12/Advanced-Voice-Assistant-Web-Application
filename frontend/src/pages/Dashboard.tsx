import { Menu } from "lucide-react";
import { useState } from "react";

import { ChatInput } from "../components/ChatInput";
import { ConversationSidebar } from "../components/ConversationSidebar";
import { MicrophoneButton } from "../components/MicrophoneButton";
import { StatusIndicator } from "../components/StatusIndicator";
import { TranscriptPanel } from "../components/TranscriptPanel";
import { VoiceOrb } from "../components/VoiceOrb";
import { useVoiceAgent } from "../hooks/useVoiceAgent";
import type { VoiceSettings } from "../types/voice";

export function Dashboard({
  settings,
  onSettings,
}: {
  settings: VoiceSettings;
  onSettings: () => void;
}) {
  const agent = useVoiceAgent(settings);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className={`app-shell ${settings.theme}`}>
      <button className="mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
        <Menu size={20} />
      </button>
      {sidebarOpen && <button className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />}
      <div className={sidebarOpen ? "sidebar-wrap open" : "sidebar-wrap"}>
        <ConversationSidebar
          conversations={agent.conversations}
          activeId={agent.conversation?.id}
          onNew={() => { agent.newConversation(); setSidebarOpen(false); }}
          onOpen={(id) => { agent.openConversation(id); setSidebarOpen(false); }}
          onDelete={agent.deleteConversation}
          onSettings={() => { onSettings(); setSidebarOpen(false); }}
        />
      </div>
      <main className="voice-stage">
        {agent.error && <div className="toast">{agent.error}</div>}
        <div className={`backend-notice ${agent.backendStatus}`} role="status">
          <strong>
            {{
              checking: "Connecting to Voice AI…",
              connected: "Voice AI backend connected",
              degraded: "Backend connected; Gemini is not configured",
              unavailable: "Voice AI backend unavailable",
              unconfigured: "Voice AI backend is not configured",
            }[agent.backendStatus]}
          </strong>
          <span>
            {{
              checking: "The service may be waking from sleep; the first connection can take a little longer.",
              connected: agent.webSocketStatus === "connected" ? "REST and secure WebSocket are connected." : "Ready for chat and saved conversations.",
              degraded: "Check the Gemini API key in the backend environment.",
              unavailable: "Check the backend URL or retry after the service wakes up.",
              unconfigured: "Configure VITE_API_BASE_URL and VITE_WS_BASE_URL in the GitHub Pages build environment.",
            }[agent.backendStatus]}
          </span>
          {agent.backendStatus === "unavailable" && (
            <button type="button" onClick={() => void agent.checkBackend()}>Retry connection</button>
          )}
        </div>
        <VoiceOrb state={agent.state} level={agent.microphoneLevel} />
        <StatusIndicator state={agent.state} interim={agent.recognitionInterim} />
        <TranscriptPanel messages={agent.messages} />
        <MicrophoneButton
          state={agent.state}
          muted={agent.muted}
          onToggleMute={() => agent.setMuted((value) => !value)}
          onStart={agent.startListening}
          onStop={agent.stopListening}
          onEnd={agent.endConversation}
        />
        <ChatInput onSend={agent.sendMessage} disabled={agent.isBusy} />
      </main>
    </div>
  );
}
