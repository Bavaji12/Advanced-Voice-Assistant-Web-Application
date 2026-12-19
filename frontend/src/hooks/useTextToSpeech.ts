import { useCallback, useRef } from "react";

export function useTextToSpeech(volume = 1) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const cancelUtteranceRef = useRef<(() => void) | null>(null);
  const cancelAudioRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    cancelUtteranceRef.current?.();
    cancelUtteranceRef.current = null;
    cancelAudioRef.current?.();
    cancelAudioRef.current = null;
    window.speechSynthesis?.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  const speakBrowser = useCallback((text: string, voiceName: string, speed: number) =>
    new Promise<void>((resolve, reject) => {
      if (!("speechSynthesis" in window)) {
        reject(new Error("Browser speech synthesis is unavailable."));
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      if (voiceName) utterance.voice = voices.find((voice) => voice.name === voiceName) || null;
      utterance.rate = speed;
      utterance.volume = volume;
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        cancelUtteranceRef.current = null;
        if (error) reject(error);
        else resolve();
      };
      cancelUtteranceRef.current = () => finish();
      utterance.onend = () => finish();
      utterance.onerror = (event) => {
        if (event.error !== "canceled" && event.error !== "interrupted") {
          finish(new Error("Browser speech playback failed."));
        } else {
          finish();
        }
      };
      window.speechSynthesis.speak(utterance);
    }), [volume]);

  const speakNeural = useCallback((blob: Blob) =>
    new Promise<void>((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.volume = volume;
      audioRef.current = audio;
      audioUrlRef.current = url;
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        audio.onended = null;
        audio.onerror = null;
        cancelAudioRef.current = null;
        audioRef.current = null;
        if (audioUrlRef.current === url) {
          URL.revokeObjectURL(url);
          audioUrlRef.current = null;
        }
        if (error) reject(error);
        else resolve();
      };
      cancelAudioRef.current = () => {
        audio.pause();
        finish();
      };
      audio.onended = () => finish();
      audio.onerror = () => finish(new Error("Neural speech playback failed."));
      audio.play().catch(() => finish(new Error("Audio playback was blocked by the browser.")));
    }), [volume]);

  return { stop, speakBrowser, speakNeural };
}
