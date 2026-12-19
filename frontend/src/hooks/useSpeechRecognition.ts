import { useCallback, useEffect, useRef, useState } from "react";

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
  const [recognizing, setRecognizing] = useState(false);
  const [error, setError] = useState("");
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const SpeechRecognitionCtor =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setSupported(false);
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.onstart = () => setRecognizing(true);
    recognition.onend = () => setRecognizing(false);
    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      setRecognizing(false);
      if (event.error !== "aborted" && event.error !== "no-speech") {
        setError(event.error);
      }
    };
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
    setSupported(true);
    return () => {
      recognition.abort();
      recognitionRef.current = null;
    };
  }, [language]);

  const start = useCallback(() => {
    if (!recognitionRef.current || recognizing) return;
    setError("");
    try {
      recognitionRef.current.start();
    } catch (error) {
      if (error instanceof DOMException && error.name === "InvalidStateError") return;
      throw error;
    }
  }, [recognizing]);

  const stop = useCallback(() => recognitionRef.current?.stop(), []);
  const reset = useCallback(() => {
    setInterim("");
    setFinalText("");
    setError("");
  }, []);

  return { supported, recognizing, interim, finalText, error, start, stop, reset };
}
