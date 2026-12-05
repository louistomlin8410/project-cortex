"use client";

import { ArrowUpRight, Calendar, FileText, MapPin, Mic, MessageCircle, Globe, Image as ImageIcon, NotebookPen, Pencil, Trash2, Users, X, type LucideIcon } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { Category, ConnectionKind, Memory, MemorySource } from "@/lib/types";

export interface Neighbour {
  memory: Memory;
  strength: number;
  kind: ConnectionKind;
}

interface NodeDetailPanelProps {
  memory: Memory;
  neighbours: Neighbour[];
  onClose: () => void;
  onNavigate: (id: string) => void;
  onTagClick: (tag: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  getCategory: (id: string) => Category;
}

export const SOURCE_META: Record<MemorySource, { label: string; icon: LucideIcon }> = {
  note: { label: "Note", icon: FileText },
  journal: { label: "Journal", icon: NotebookPen },
  conversation: { label: "Conversation", icon: MessageCircle },
  photo: { label: "Photo", icon: ImageIcon },
  voice: { label: "Voice memo", icon: Mic },
  web: { label: "Web clip", icon: Globe },
};

const KIND_LABEL: Record<ConnectionKind, string> = {
  explicit: "Linked",
  "shared-tag": "Shared theme",
  "shared-person": "Same people",
  temporal: "Same time",
  thematic: "Same area",
};

export const IMPORTANCE_LABEL = ["", "Passing", "Minor", "Notable", "Significant", "Defining"];

/** Desktop: floating side panel. Mobile: bottom sheet. */
export function NodeDetailPanel({
  memory,
  neighbours,
  onClose,
  onNavigate,
  onTagClick,
  onEdit,
  onDelete,
  getCategory,
}: NodeDetailPanelProps) {
  const category = getCategory(memory.category);
  const source = SOURCE_META[memory.source];
  const SourceIcon = source.icon;

  return (
    <aside
      key={memory.id}
      aria-label="Memory details"
      className="absolute inset-x-0 bottom-0 z-30 flex max-h-[62%] animate-slide-up flex-col rounded-t-2xl border-t border-line-strong bg-surface/95 shadow-2xl shadow-black/70 backdrop-blur-2xl md:inset-x-auto md:bottom-3 md:right-3 md:top-3 md:max-h-none md:w-[380px] md:animate-slide-in md:rounded-2xl md:border"
    >
      {/* Mobile drag affordance */}
      <div className="mx-auto mt-2 h-1 w-9 rounded-full bg-white/10 md:hidden" />

      <header className="flex items-start gap-3 px-5 pb-4 pt-4 md:pt-5">
        <div className="min-w-0 flex-1">
          <div className="mb-2.5 flex items-center gap-2 text-[11px] text-ink-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: category.color, boxShadow: `0 0 8px ${category.color}` }} />
            <span className="uppercase tracking-[0.14em]">{category.label}</span>
          </div>
          <h2 className="text-lg font-medium leading-snug tracking-tight text-ink">{memory.title}</h2>
        </div>
        <div className="-mr-1.5 flex items-center gap-0.5">
          <button
            type="button"
            onClick={onEdit}
            className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-white/[0.05] hover:text-ink"
            aria-label="Edit memory"
            title="Edit memory"
          >
            <Pencil className="h-4 w-4" strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-rose-400/10 hover:text-rose-300"
            aria-label="Delete memory"
            title="Delete memory"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-white/[0.05] hover:text-ink"
            aria-label="Close details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-5 pb-6">
        {/* Meta row */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-muted">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-ink-faint" strokeWidth={1.6} />
            {formatDate(memory.date)}
          </span>
          <span className="flex items-center gap-1.5">
            <SourceIcon className="h-3.5 w-3.5 text-ink-faint" strokeWidth={1.6} />
            {source.label}
          </span>
          {memory.location && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-ink-faint" strokeWidth={1.6} />
              {memory.location}
            </span>
          )}
        </div>

        {/* Importance */}
        <div>
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="uppercase tracking-[0.14em] text-ink-faint">Importance</span>
            <span className="text-ink-muted">{IMPORTANCE_LABEL[memory.importance]}</span>
          </div>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((level) => (
              <span
                key={level}
                className="h-1 flex-1 rounded-full transition-colors"
                style={{ background: level <= memory.importance ? "var(--color-accent)" : "rgb(148 163 184 / 0.12)" }}
              />
            ))}
          </div>
        </div>

        {memory.content && <p className="whitespace-pre-line text-sm leading-relaxed text-ink/85">{memory.content}</p>}

        {memory.people && memory.people.length > 0 && (
          <Section title="People" icon={Users}>
            <div className="flex flex-wrap gap-1.5">
              {memory.people.map((person) => (
                <button
                  key={person}
                  type="button"
                  onClick={() => onTagClick(person)}
                  className="rounded-full border border-line bg-white/[0.02] px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-accent/40 hover:text-ink"
                >
                  {person}
                </button>
              ))}
            </div>
          </Section>
        )}

        {memory.tags.length > 0 && (
        <Section title="Tags">
          <div className="flex flex-wrap gap-1.5">
            {memory.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick(tag)}
                className="rounded-md bg-white/[0.03] px-2 py-1 font-mono text-[11px] text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
              >
                #{tag}
              </button>
            ))}
          </div>
        </Section>
        )}

        <Section title={`Connected memories · ${neighbours.length}`}>
          {neighbours.length === 0 ? (
            <p className="text-xs text-ink-faint">No connections yet.</p>
          ) : (
            <ul className="-mx-2 space-y-0.5">
              {neighbours.map(({ memory: n, strength, kind }) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(n.id)}
                    className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.04]"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: getCategory(n.category).color }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-ink/90 group-hover:text-ink">{n.title}</span>
                      <span className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-faint">
                        {KIND_LABEL[kind]}
                        <span className="h-0.5 w-10 overflow-hidden rounded-full bg-white/[0.06]">
                          <span className="block h-full bg-accent/60" style={{ width: `${Math.round(strength * 100)}%` }} />
                        </span>
                      </span>
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-faint opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </aside>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-ink-faint">
        {Icon && <Icon className="h-3 w-3" strokeWidth={1.8} />}
        {title}
      </h3>
      {children}
    </section>
  );
}
