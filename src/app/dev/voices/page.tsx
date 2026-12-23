import type { Metadata } from "next";
import { VoiceChooser } from "./voice-chooser";

export const metadata: Metadata = { title: "Choose Margaret's voice | Margaret Care Simulator" };

export default function VoicesPage() {
  return <VoiceChooser />;
}
