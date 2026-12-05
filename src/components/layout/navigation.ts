import { BrainCircuit, Library, MessageSquare, Sparkles, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/brain", label: "Brain", description: "Explore your neural map", icon: BrainCircuit },
  { href: "/memories", label: "Memories", description: "Browse and search memories", icon: Library },
  { href: "/chat", label: "Chat", description: "Talk to your personal AI", icon: MessageSquare },
  { href: "/insights", label: "Insights", description: "Patterns and connections", icon: Sparkles },
];
