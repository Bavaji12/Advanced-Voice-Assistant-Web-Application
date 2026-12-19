import { Menu } from "lucide-react";
import { useState } from "react";

import { ChatInput } from "../components/ChatInput";
import { ConversationSidebar } from "../components/ConversationSidebar";
import { MicrophoneButton } from "../components/MicrophoneButton";
import { StatusIndicator } from "../components/StatusIndicator";
import { TranscriptPanel } from "../components/TranscriptPanel";
import { VoiceOrb } from "../components/VoiceOrb";
import { useVoiceAgent } from "../hooks/useVoiceAgent";
import { isBackendConfigured } from "../services/api";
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
        {agent.error && (
          <div className={`toast ${!isBackendConfigured ? "toast-below-notice" : ""}`}>
            {agent.error}
          </div>
        )}
        {!isBackendConfigured && (
          <div className="backend-notice" role="status">
            <strong>Voice AI backend is not connected</strong>
            <span>Deploy the backend and configure the GitHub repository variables to enable chat and history.</span>
          </div>
        )}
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
        <ChatInput onSend={agent.sendMessage} disabled={agent.state === "THINKING"} />
      </main>
    </div>
  );
}
