import type { Metadata } from "next";
import { VoiceSession } from "./voice-session";

export const metadata: Metadata = { title: "Voice | Margaret Care Simulator" };

export default function VoicePage() {
  return <VoiceSession />;
}
