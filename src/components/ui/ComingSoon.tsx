import type { LucideIcon } from "lucide-react";

interface ComingSoonProps {
  icon: LucideIcon;
  title: string;
  description: string;
  points: string[];
}

/** Placeholder used by sections that are planned but not yet built. */
export function ComingSoon({ icon: Icon, title, description, points }: ComingSoonProps) {
  return (
    <div className="flex h-full items-center justify-center overflow-y-auto px-6 py-12">
      <div className="w-full max-w-md animate-fade-in text-center">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-accent">
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </div>
        <h1 className="text-xl font-medium tracking-tight text-ink">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>

        <ul className="mt-8 space-y-2 text-left">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-3 rounded-xl border border-line bg-surface/60 px-4 py-3 text-sm text-ink-muted">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" />
              {point}
            </li>
          ))}
        </ul>

        <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint">In development</p>
      </div>
    </div>
  );
}
