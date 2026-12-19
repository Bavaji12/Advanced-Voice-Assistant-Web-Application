import { useCallback, useRef, useState } from "react";

export function useMicrophone() {
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const [level, setLevel] = useState(0);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const analyserFrame = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (analyserFrame.current !== null) cancelAnimationFrame(analyserFrame.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== "closed") void context.close();
    setLevel(0);
  }, []);

  const start = useCallback(async (deviceId?: string) => {
    stop();
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Microphone access is not available in this browser.");
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: deviceId ? { deviceId: { exact: deviceId } } : true,
    });
    streamRef.current = stream;
    const context = new AudioContext();
    audioContextRef.current = context;
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    context.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const sample = () => {
      analyser.getByteFrequencyData(data);
      setLevel(data.reduce((sum, value) => sum + value, 0) / data.length / 255);
      analyserFrame.current = requestAnimationFrame(sample);
    };
    sample();
    try {
      setDevices((await navigator.mediaDevices.enumerateDevices()).filter((item) => item.kind === "audioinput"));
    } catch (error) {
      stop();
      throw error;
    }
    return stream;
  }, [stop]);

  return { level, devices, start, stop };
}
