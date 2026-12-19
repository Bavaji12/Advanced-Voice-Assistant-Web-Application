import { ArrowLeft } from "lucide-react";

import type { VoiceSettings } from "../types/voice";

export function SettingsPage({
  settings,
  onChange,
  onBack,
}: {
  settings: VoiceSettings;
  onChange: (settings: VoiceSettings) => void;
  onBack: () => void;
}) {
  const set = <K extends keyof VoiceSettings>(key: K, value: VoiceSettings[K]) =>
    onChange({ ...settings, [key]: value });
  return (
    <main className="settings-page">
      <header><button onClick={onBack} aria-label="Back"><ArrowLeft size={20} /></button><h1>Settings</h1></header>
      <section>
        <h2>AI</h2>
        <label>Model<select value={settings.model} onChange={(e) => set("model", e.target.value)}>
          <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite</option>
          <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro Preview</option>
        </select></label>
        <label>Response verbosity<select value={settings.verbosity} onChange={(e) => set("verbosity", e.target.value as VoiceSettings["verbosity"])}>
          <option value="concise">Concise</option><option value="balanced">Balanced</option><option value="detailed">Detailed</option>
        </select></label>
      </section>
      <section>
        <h2>Voice</h2>
        <label>Provider<select value={settings.voiceProvider} onChange={(e) => set("voiceProvider", e.target.value as VoiceSettings["voiceProvider"])}>
          <option value="browser">Browser speech (fallback)</option><option value="neural">Backend neural voice</option>
        </select></label>
        <label>Voice<select value={settings.voice} onChange={(e) => set("voice", e.target.value)}>
          <option value="alloy">Alloy</option><option value="nova">Nova</option><option value="echo">Echo</option><option value="onyx">Onyx</option>
        </select></label>
        <label>Language<select value={settings.language} onChange={(e) => set("language", e.target.value)}>
          <option value="en-US">English (US)</option><option value="en-GB">English (UK)</option><option value="es-ES">Español</option><option value="fr-FR">Français</option>
        </select></label>
        <label>Speed <span>{settings.speed.toFixed(1)}x</span><input type="range" min="0.5" max="2" step="0.1" value={settings.speed} onChange={(e) => set("speed", Number(e.target.value))} /></label>
        <label>Volume <span>{Math.round(settings.volume * 100)}%</span><input type="range" min="0" max="1" step="0.05" value={settings.volume} onChange={(e) => set("volume", Number(e.target.value))} /></label>
      </section>
      <section>
        <h2>Conversation</h2>
        <label className="toggle-row"><span>Continuous conversation</span><input type="checkbox" checked={settings.continuous} onChange={(e) => set("continuous", e.target.checked)} /></label>
        <label className="toggle-row"><span>Automatic listening</span><input type="checkbox" checked={settings.automaticListening} onChange={(e) => set("automaticListening", e.target.checked)} /></label>
        <label>Theme<select value={settings.theme} onChange={(e) => set("theme", e.target.value as VoiceSettings["theme"])}>
          <option value="dark">Dark</option><option value="light">Light</option>
        </select></label>
      </section>
    </main>
  );
}
