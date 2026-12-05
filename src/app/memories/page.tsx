import type { Metadata } from "next";
import { MemoriesView } from "@/components/memories/MemoriesView";

export const metadata: Metadata = { title: "Memories" };

export default function MemoriesPage() {
  return <MemoriesView />;
}
