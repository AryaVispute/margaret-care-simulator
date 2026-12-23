import type { Metadata } from "next";
import { VoiceSession } from "./voice-session";

export const metadata: Metadata = { title: "Voice", robots: { index: false } };

export default function VoicePage() {
  return <VoiceSession />;
}
