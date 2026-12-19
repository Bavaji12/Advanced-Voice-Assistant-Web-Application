import { useRef } from "react";

export function useTextToSpeech(volume = 1) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stop = () => {
    window.speechSynthesis?.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
  };

  const speakBrowser = (text: string, voiceName: string, speed: number) =>
    new Promise<void>((resolve, reject) => {
      if (!("speechSynthesis" in window)) {
        reject(new Error("Browser speech synthesis is unavailable"));
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      if (voiceName) utterance.voice = voices.find((voice) => voice.name === voiceName) || null;
      utterance.rate = speed;
      utterance.volume = volume;
      utterance.onend = () => resolve();
      utterance.onerror = () => reject(new Error("Browser speech playback failed"));
      window.speechSynthesis.speak(utterance);
    });

  const speakNeural = async (blob: Blob) =>
    new Promise<void>((resolve, reject) => {
      const audio = new Audio(URL.createObjectURL(blob));
      audio.volume = volume;
      audioRef.current = audio;
      audio.onended = () => resolve();
      audio.onerror = () => reject(new Error("Neural speech playback failed"));
      audio.play().catch(reject);
    });

  return { stop, speakBrowser, speakNeural };
}
