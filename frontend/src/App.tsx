import { useEffect, useState } from "react";

import { Dashboard } from "./pages/Dashboard";
import { SettingsPage } from "./pages/Settings";
import type { VoiceSettings } from "./types/voice";

const defaults: VoiceSettings = {
  model: "gemini-3.5-flash-lite",
  voiceProvider: "browser",
  voice: "alloy",
  language: "en-US",
  speed: 1,
  volume: 0.85,
  continuous: true,
  automaticListening: true,
  theme: "dark",
  verbosity: "concise",
  systemPrompt: "You are a highly intelligent, friendly, professional AI voice assistant. Respond naturally and conversationally, keep answers clear and concise unless detail is requested, never invent facts, and maintain context.",
};

export default function App() {
  const [settings, setSettings] = useState<VoiceSettings>(() => {
    const saved = localStorage.getItem("voice-ai-settings");
    return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
  });
  const [page, setPage] = useState<"dashboard" | "settings">("dashboard");

  useEffect(() => {
    localStorage.setItem("voice-ai-settings", JSON.stringify(settings));
  }, [settings]);

  if (page === "settings") {
    return <SettingsPage settings={settings} onChange={setSettings} onBack={() => setPage("dashboard")} />;
  }
  return <Dashboard settings={settings} onSettings={() => setPage("settings")} />;
}
