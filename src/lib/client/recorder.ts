import { MAX_RECORDING_MS } from "@/config/limits";

export type MicProblem = "refused" | "missing";

/** Chrome and Firefox record WebM or Ogg. Safari records MP4. */
const FORMATS = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];

export async function openMicrophone(): Promise<MediaStream | MicProblem> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return "missing";
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  } catch (error) {
    return (error as Error).name === "NotAllowedError" ? "refused" : "missing";
  }
}

export type Recording = {
  /** Ends the recording. The clip lives in memory only. */
  stop: () => Promise<{ audio: Blob; ms: number }>;
  cancel: () => void;
};

/** Null if the microphone has been unplugged or switched off. */
export function record(stream: MediaStream, onLimit: () => void): Recording | null {
  if (!stream.getAudioTracks().some((t) => t.readyState === "live")) return null;
  const mimeType = FORMATS.find((f) => MediaRecorder.isTypeSupported(f));
  const recorder = new MediaRecorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 64_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const started = performance.now();
  recorder.start();
  const limit = setTimeout(onLimit, MAX_RECORDING_MS);

  return {
    stop: () =>
      new Promise((resolve) => {
        clearTimeout(limit);
        const ms = performance.now() - started;
        const finish = () => resolve({ audio: new Blob(chunks, { type: recorder.mimeType }), ms });
        if (recorder.state === "inactive") return finish();
        recorder.onstop = finish;
        recorder.stop();
      }),
    cancel: () => {
      clearTimeout(limit);
      if (recorder.state !== "inactive") recorder.stop();
    },
  };
}
