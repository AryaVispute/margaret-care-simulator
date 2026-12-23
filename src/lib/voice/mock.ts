import type { Transcript } from "./deepgram.ts";

export function mockTranscript(): Transcript {
  const text = "Good morning, Margaret. Would you like a cup of tea first?";
  const words = text.split(" ").map((_, i) => ({ start: i * 0.4, end: i * 0.4 + 0.35 }));
  return { text, confidence: 0.99, seconds: 4.4, words };
}

/** A hum that swells like syllables, about as long as the line would take to say. */
export function mockSpeech(text: string): ArrayBuffer {
  const rate = 8000;
  const samples = Math.round(rate * Math.max(1, text.length * 0.06));
  const view = new DataView(new ArrayBuffer(44 + samples * 2));
  const ascii = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  ascii(0, "RIFF"); view.setUint32(4, 36 + samples * 2, true); ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  ascii(36, "data"); view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    const t = i / rate;
    const syllable = Math.sin(Math.PI * 3 * t) ** 2;
    view.setInt16(44 + i * 2, 6000 * syllable * Math.sin(2 * Math.PI * 220 * t), true);
  }
  return view.buffer as ArrayBuffer;
}
