"use client";

import { useState } from "react";
import { nextGroupColor } from "@/lib/categories";
import { cn } from "@/lib/format";
import { memoryActions, type MemoryInput } from "@/lib/store";
import type { Category, Importance, Memory, MemorySource } from "@/lib/types";
import { Button, Field, Modal, inputClass } from "./Modal";

const NEW_GROUP = "__new__";

const SOURCES: Array<{ value: MemorySource; label: string }> = [
  { value: "note", label: "Note" },
  { value: "journal", label: "Journal" },
  { value: "conversation", label: "Conversation" },
  { value: "photo", label: "Photo" },
  { value: "voice", label: "Voice memo" },
  { value: "web", label: "Web clip" },
];

const IMPORTANCE: Array<{ value: Importance; label: string }> = [
  { value: 1, label: "Passing" },
  { value: 2, label: "Minor" },
  { value: 3, label: "Notable" },
  { value: 4, label: "Significant" },
  { value: 5, label: "Defining" },
];

/** Form state: list fields are edited as comma-separated text. */
export interface MemoryDraft {
  title: string;
  content: string;
  category: string;
  date: string;
  importance: Importance;
  source: MemorySource;
  tags: string;
  people: string;
  location: string;
}

/** Build a blank draft. Call from an event handler (it reads today's date). */
export function blankDraft(categories: readonly Category[], category?: string): MemoryDraft {
  return {
    title: "",
    content: "",
    category: category ?? categories[0]?.id ?? NEW_GROUP,
    date: new Date().toISOString().slice(0, 10),
    importance: 3,
    source: "note",
    tags: "",
    people: "",
    location: "",
  };
}

export function draftFromMemory(m: Memory): MemoryDraft {
  return {
    title: m.title,
    content: m.content,
    category: m.category,
    date: m.date,
    importance: m.importance,
    source: m.source,
    tags: m.tags.join(", "),
    people: (m.people ?? []).join(", "),
    location: m.location ?? "",
  };
}

const splitList = (value: string) => [...new Set(value.split(",").map((s) => s.trim()).filter(Boolean))];

const toTag = (value: string) =>
  value
    .toLowerCase()
    .replace(/^#+/, "")
    .replace(/\s+/g, "-");

interface MemoryEditorProps {
  mode: "create" | "edit";
  initial: MemoryDraft;
  categories: readonly Category[];
  onSubmit: (input: MemoryInput) => void;
  onClose: () => void;
}

export function MemoryEditor({ mode, initial, categories, onSubmit, onClose }: MemoryEditorProps) {
  const [draft, setDraft] = useState(initial);
  const [newGroupName, setNewGroupName] = useState("");
  const set = <K extends keyof MemoryDraft>(key: K, value: MemoryDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const creatingGroup = draft.category === NEW_GROUP;
  const groupKnown = creatingGroup || categories.some((c) => c.id === draft.category);
  const canSave = draft.title.trim().length > 0 && !!draft.date && (!creatingGroup || newGroupName.trim().length > 0);

  const save = () => {
    if (!canSave) return;
    let category = draft.category;
    if (creatingGroup) {
      category = memoryActions.addCategory({
        label: newGroupName.trim(),
        description: "",
        color: nextGroupColor(categories),
      }).id;
    }
    const people = splitList(draft.people);
    const location = draft.location.trim();
    onSubmit({
      title: draft.title.trim(),
      content: draft.content.trim(),
      category,
      date: draft.date,
      importance: draft.importance,
      source: draft.source,
      tags: [...new Set(splitList(draft.tags).map(toTag).filter(Boolean))],
      people: people.length ? people : undefined,
      location: location || undefined,
    });
  };

  return (
    <Modal
      title={mode === "create" ? "New memory" : "Edit memory"}
      onClose={onClose}
      onSubmit={save}
      footer={
        <>
          <span className="flex-1 text-[11px] text-ink-faint">Saved on this device</span>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!canSave}>
            {mode === "create" ? "Add memory" : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Title">
          <input
            className={inputClass}
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="What happened?"
            required
            autoFocus
          />
        </Field>

        <Field label="Details">
          <textarea
            className={cn(inputClass, "min-h-28 resize-y leading-relaxed")}
            value={draft.content}
            onChange={(e) => set("content", e.target.value)}
            placeholder="Write it down while it's fresh…"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Group">
            <select
              className={inputClass}
              value={draft.category}
              onChange={(e) => set("category", e.target.value)}
            >
              {!groupKnown && <option value={draft.category}>Ungrouped</option>}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
              <option value={NEW_GROUP}>+ New group…</option>
            </select>
          </Field>
          <Field label="Date">
            <input
              type="date"
              className={cn(inputClass, "[color-scheme:dark]")}
              value={draft.date}
              onChange={(e) => set("date", e.target.value)}
              required
            />
          </Field>
        </div>

        {creatingGroup && (
          <Field label="New group name">
            <input
              className={inputClass}
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="e.g. Family, Music, Garden"
              autoFocus
            />
          </Field>
        )}

        <div>
          <span className="mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-ink-faint">Importance</span>
          <div className="grid grid-cols-5 gap-1" role="radiogroup" aria-label="Importance">
            {IMPORTANCE.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={draft.importance === value}
                onClick={() => set("importance", value)}
                className={cn(
                  "rounded-lg border px-1 py-1.5 text-[11px] transition-colors",
                  draft.importance === value
                    ? "border-accent/50 bg-accent-soft text-accent"
                    : "border-line text-ink-muted hover:border-line-strong hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Source">
            <select
              className={inputClass}
              value={draft.source}
              onChange={(e) => set("source", e.target.value as MemorySource)}
            >
              {SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Location">
            <input
              className={inputClass}
              value={draft.location}
              onChange={(e) => set("location", e.target.value)}
              placeholder="Optional"
            />
          </Field>
        </div>

        <Field label="People" hint="comma-separated">
          <input
            className={inputClass}
            value={draft.people}
            onChange={(e) => set("people", e.target.value)}
            placeholder="e.g. Sarah, Tom"
          />
        </Field>

        <Field label="Tags" hint="comma-separated">
          <input
            className={inputClass}
            value={draft.tags}
            onChange={(e) => set("tags", e.target.value)}
            placeholder="e.g. milestone, family"
          />
        </Field>
      </div>
    </Modal>
  );
}
