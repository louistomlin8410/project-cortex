import type { Metadata } from "next";
import { Library } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";

export const metadata: Metadata = { title: "Memories" };

export default function MemoriesPage() {
  return (
    <ComingSoon
      icon={Library}
      title="Memories"
      description="A calm, searchable library of everything you've captured."
      points={[
        "Full-text search with filters for date, people and places",
        "Timeline and grid views",
        "Quick capture for notes, photos and voice memos",
      ]}
    />
  );
}
