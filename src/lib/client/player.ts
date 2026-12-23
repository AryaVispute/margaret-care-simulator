import { BROWSER_VOICES, type Speaker, VOICE } from "@/config/voice";
import type { TurnRecord } from "@/lib/voice/cost";
import { spokenOnly } from "@/lib/voice/speech";
import { json, send } from "./api";

export type Playback = {
  voice: TurnRecord["voice"];
  /** Characters sent to Deepgram, which is what it charges for. */
  characters: number;
  /** Resolves when the sound ends or is stopped. */
  ended: Promise<void>;
};

/** A sound that has started. Wrapped in an object so `await` doesn't wait for the end. */
type Sound = { ended: Promise<void> };

/** Returns how loud a sound is right now, from 0 to 1. */
export type Meter = () => number;

function meter(node: AudioNode): Meter {
  const analyser = new AnalyserNode(node.context, { fftSize: 1024 });
  const samples = new Float32Array(analyser.fftSize);
  node.connect(analyser);
  return () => {
    analyser.getFloatTimeDomainData(samples);
    const loudness = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
    return Math.min(1, loudness * 5); // Everyday speech sits around 0.05 to 0.15.
  };
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Plays one voice at a time: Deepgram first, then the browser's voice, then text only. */
export class Player {
  private context: AudioContext | null = null;
  private request: AbortController | null = null;
  private stopSound: (() => void) | null = null;
  private voiceMeter: Meter | null = null;
  private onClip?: (characters: number, ms: number) => void;

  /** `onClip` hears about every clip Deepgram made, even one that was then interrupted. */
  constructor(onClip?: (characters: number, ms: number) => void) {
    this.onClip = onClip;
  }

  /** Null unless a Deepgram clip is playing, because browser voices can't be measured. */
  level(): number | null {
    return this.voiceMeter?.() ?? null;
  }

  /** Listens to a stream that is already open. It never opens the microphone. */
  meter(stream: MediaStream): Meter {
    this.unlock();
    return meter(new MediaStreamAudioSourceNode(this.context!, { mediaStream: stream }));
  }

  /** Two soft notes, to check that the student can hear sound. */
  chime() {
    this.unlock();
    const context = this.context!;
    [523, 659].forEach((frequency, i) => {
      const at = context.currentTime + i * 0.35;
      const note = new OscillatorNode(context, { frequency });
      const volume = new GainNode(context, { gain: 0 });
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(0.2, at + 0.04);
      volume.gain.exponentialRampToValueAtTime(0.001, at + 0.8);
      note.connect(volume).connect(context.destination);
      note.start(at);
      note.stop(at + 0.8);
    });
  }

  /** Phones only allow sound that starts from a tap, so call this on each press. */
  unlock() {
    this.context ??= new AudioContext();
    if (this.context.state !== "running") void this.context.resume().catch(() => {});
  }

  stop() {
    this.request?.abort();
    this.request = null;
    this.stopSound?.();
    this.stopSound = null;
    this.voiceMeter = null;
  }

  /** Resolves when sound starts. Resolves to null if it was stopped before that. */
  async play(text: string, speaker: Speaker, voiceId: string = VOICE[speaker]): Promise<Playback | null> {
    this.stop();
    const spoken = spokenOnly(text);
    if (!spoken) return { voice: "text only", characters: 0, ended: Promise.resolve() };
    const { signal } = (this.request = new AbortController());

    let characters = 0;
    let sound: Sound | null = null;
    try {
      const asked = performance.now();
      const res = await send("/api/tts", json({ text: spoken, voice: voiceId }), signal);
      characters = Number(res.headers.get("X-Characters") ?? spoken.length);
      const clip = await res.arrayBuffer();
      this.onClip?.(characters, Math.round(performance.now() - asked));
      sound = await this.playClip(clip, signal);
    } catch {
      // Fall through to the browser's own voice.
    }
    if (signal.aborted) return null;
    if (sound) return { voice: "deepgram", characters, ended: sound.ended };

    sound = await this.playBrowserVoice(spoken, speaker, signal);
    if (signal.aborted) return null;
    return { voice: sound ? "browser" : "text only", characters, ended: sound?.ended ?? Promise.resolve() };
  }

  private async playClip(data: ArrayBuffer, signal: AbortSignal): Promise<Sound | null> {
    this.unlock();
    const context = this.context!;
    const buffer = await context.decodeAudioData(data);
    if (context.state !== "running") await Promise.race([context.resume(), wait(500)]);
    if (signal.aborted || context.state !== "running") return null;
    const source = new AudioBufferSourceNode(context, { buffer });
    source.connect(context.destination);
    const loudness = (this.voiceMeter = meter(source));
    const ended = new Promise<void>((resolve) => {
      source.onended = () => {
        if (this.voiceMeter === loudness) this.voiceMeter = null;
        resolve();
      };
    });
    this.stopSound = () => source.stop();
    source.start();
    return { ended };
  }

  private playBrowserVoice(text: string, speaker: Speaker, signal: AbortSignal): Promise<Sound | null> {
    const synth = window.speechSynthesis;
    if (!synth) return Promise.resolve(null);
    const { names, rate, pitch } = BROWSER_VOICES[speaker];
    const voices = synth.getVoices();
    const line = new SpeechSynthesisUtterance(text);
    line.lang = "en-AU";
    line.voice = names.map((n) => voices.find((v) => v.name.startsWith(n))).find(Boolean) ?? null;
    line.rate = rate;
    line.pitch = pitch;
    this.stopSound = () => synth.cancel();
    return new Promise((resolve) => {
      const ended = new Promise<void>((end) => {
        line.onend = () => end();
        line.onerror = () => {
          resolve(null);
          end();
        };
      });
      line.onstart = () => resolve({ ended });
      // Some browsers never report an error, so give up if nothing starts.
      void wait(3000).then(() => {
        if (!synth.speaking) resolve(null);
      });
      signal.addEventListener("abort", () => resolve(null));
      synth.cancel();
      synth.speak(line);
    });
  }
}
