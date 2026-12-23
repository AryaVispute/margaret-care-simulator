import type { Metadata } from "next";
import { VoiceChooser } from "./voice-chooser";

export const metadata: Metadata = { title: "Choose Margaret's voice", robots: { index: false } };

export default function VoicesPage() {
  return <VoiceChooser />;
}
