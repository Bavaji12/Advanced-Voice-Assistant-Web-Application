import { useEffect, useRef, useState } from "react";

interface SpeechRecognitionEventLike extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}
interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

export function useSpeechRecognition(language: string) {
  const [interim, setInterim] = useState("");
  const [finalText, setFinalText] = useState("");
  const [supported, setSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const SpeechRecognitionCtor =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setSupported(false);
      return;
    }
    setSupported(true);
    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interimText = "";
      let completed = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const part = event.results[i][0].transcript;
        if (event.results[i].isFinal) completed += part;
        else interimText += part;
      }
      setInterim(interimText);
      if (completed) setFinalText((previous) => `${previous} ${completed}`.trim());
    };
    recognitionRef.current = recognition;
    return () => recognition.abort();
  }, [language]);

  const start = () => recognitionRef.current?.start();
  const stop = () => recognitionRef.current?.stop();
  const reset = () => {
    setInterim("");
    setFinalText("");
  };
  return { supported, interim, finalText, start, stop, reset };
}
