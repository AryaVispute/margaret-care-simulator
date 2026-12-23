import type { Metadata } from "next";
import { Chat } from "./chat";

export const metadata: Metadata = { title: "Text chat | Margaret Care Simulator" };

export default function ChatPage() {
  return <Chat />;
}
