import type { Metadata } from "next";
import { Chat } from "./chat";

export const metadata: Metadata = { title: "Text chat", robots: { index: false } };

export default function ChatPage() {
  return <Chat />;
}
