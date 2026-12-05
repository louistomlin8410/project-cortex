import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage() {
  return (
    <ComingSoon
      icon={MessageSquare}
      title="Chat"
      description="Ask questions of your own memories, answered privately on your device."
      points={[
        "“When did I last see Elena?”",
        "Answers grounded in, and linked to, real memories",
        "Runs locally — nothing leaves your machine",
      ]}
    />
  );
}
