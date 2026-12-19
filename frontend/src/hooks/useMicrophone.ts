import { useRef, useState } from "react";

export function useMicrophone() {
  const streamRef = useRef<MediaStream | null>(null);
  const [level, setLevel] = useState(0);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const analyserFrame = useRef<number | null>(null);

  const start = async (deviceId?: string) => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: deviceId ? { deviceId: { exact: deviceId } } : true,
    });
    streamRef.current = stream;
    const context = new AudioContext();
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
    setDevices(await navigator.mediaDevices.enumerateDevices());
    return stream;
  };

  const stop = () => {
    if (analyserFrame.current) cancelAnimationFrame(analyserFrame.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setLevel(0);
  };

  return { level, devices, start, stop };
}
