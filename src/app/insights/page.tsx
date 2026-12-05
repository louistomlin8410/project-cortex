import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { ComingSoon } from "@/components/ui/ComingSoon";

export const metadata: Metadata = { title: "Insights" };

export default function InsightsPage() {
  return (
    <ComingSoon
      icon={Sparkles}
      title="Insights"
      description="Patterns, rhythms and unexpected connections across your life."
      points={[
        "Recurring themes and how they shift over time",
        "People you've drifted from — and those you see most",
        "Links between mood, sleep, work and place",
      ]}
    />
  );
}
