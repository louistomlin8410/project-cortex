"use client";

import { Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { GROUP_COLORS, nextGroupColor } from "@/lib/categories";
import { cn } from "@/lib/format";
import { memoryActions } from "@/lib/store";
import type { Category, CategoryId } from "@/lib/types";
import { Button, ConfirmDialog, Field, Modal, inputClass } from "./Modal";

type View =
  | { kind: "list" }
  | { kind: "form"; group: Category | null }
  | { kind: "delete"; group: Category }
  | { kind: "reset" };

interface GroupManagerProps {
  categories: readonly Category[];
  counts: ReadonlyMap<CategoryId, number>;
  onClose: () => void;
  /** Open straight into a view (e.g. "new group"). */
  initialView?: View;
}

export function GroupManager({ categories, counts, onClose, initialView = { kind: "list" } }: GroupManagerProps) {
  const [view, setView] = useState<View>(initialView);
  const toList = () => setView({ kind: "list" });

  if (view.kind === "form") {
    return <GroupForm group={view.group} categories={categories} onDone={toList} />;
  }

  if (view.kind === "delete") {
    return (
      <DeleteGroup
        group={view.group}
        count={counts.get(view.group.id) ?? 0}
        others={categories.filter((c) => c.id !== view.group.id)}
        onDone={toList}
      />
    );
  }

  if (view.kind === "reset") {
    return (
      <ConfirmDialog
        title="Reset to sample data?"
        message="This replaces every memory and group — including ones you've added or edited — with the original sample library. It can't be undone."
        confirmLabel="Reset everything"
        onConfirm={() => {
          memoryActions.reset();
          onClose();
        }}
        onClose={toList}
      />
    );
  }

  return (
    <Modal
      title="Memory groups"
      onClose={onClose}
      footer={
        <>
          <Button onClick={() => setView({ kind: "reset" })} className="-ml-2 text-ink-faint">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset sample data
          </Button>
          <span className="flex-1" />
          <Button variant="primary" onClick={() => setView({ kind: "form", group: null })}>
            <Plus className="h-4 w-4" />
            New group
          </Button>
        </>
      }
    >
      {categories.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-faint">No groups yet. Create one to start organising memories.</p>
      ) : (
        <ul className="-mx-2 space-y-0.5">
          {categories.map((c) => (
            <li key={c.id} className="group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/[0.03]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color, boxShadow: `0 0 8px ${c.color}80` }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-ink">{c.label}</span>
                {c.description && <span className="block truncate text-xs text-ink-faint">{c.description}</span>}
              </span>
              <span className="font-mono text-[10px] text-ink-faint">{counts.get(c.id) ?? 0}</span>
              <button
                type="button"
                onClick={() => setView({ kind: "form", group: c })}
                className="rounded-md p-1.5 text-ink-faint transition-colors hover:bg-white/[0.05] hover:text-ink"
                aria-label={`Edit ${c.label}`}
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={() => setView({ kind: "delete", group: c })}
                className="rounded-md p-1.5 text-ink-faint transition-colors hover:bg-rose-400/10 hover:text-rose-300"
                aria-label={`Delete ${c.label}`}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function GroupForm({ group, categories, onDone }: { group: Category | null; categories: readonly Category[]; onDone: () => void }) {
  const [label, setLabel] = useState(group?.label ?? "");
  const [description, setDescription] = useState(group?.description ?? "");
  const [color, setColor] = useState(group?.color ?? nextGroupColor(categories));

  const canSave = label.trim().length > 0;
  const save = () => {
    if (!canSave) return;
    const input = { label: label.trim(), description: description.trim(), color };
    if (group) memoryActions.updateCategory(group.id, input);
    else memoryActions.addCategory(input);
    onDone();
  };

  return (
    <Modal
      title={group ? `Edit “${group.label}”` : "New group"}
      onClose={onDone}
      onSubmit={save}
      footer={
        <>
          <span className="flex-1" />
          <Button onClick={onDone}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!canSave}>
            {group ? "Save group" : "Create group"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <input className={inputClass} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Family" autoFocus required />
        </Field>
        <Field label="Description" hint="optional">
          <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What belongs here?" />
        </Field>
        <div>
          <span className="mb-1.5 block text-[11px] uppercase tracking-[0.14em] text-ink-faint">Colour</span>
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Colour">
            {GROUP_COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                role="radio"
                aria-checked={color === swatch}
                aria-label={swatch}
                onClick={() => setColor(swatch)}
                className={cn(
                  "h-6 w-6 rounded-full ring-offset-2 ring-offset-surface transition-transform hover:scale-110",
                  color === swatch && "ring-2 ring-ink/80",
                )}
                style={{ background: swatch }}
              />
            ))}
            <label
              className={cn(
                "relative h-6 w-6 cursor-pointer overflow-hidden rounded-full border border-dashed border-line-strong ring-offset-2 ring-offset-surface",
                !GROUP_COLORS.includes(color) && "ring-2 ring-ink/80",
              )}
              style={GROUP_COLORS.includes(color) ? undefined : { background: color }}
              title="Custom colour"
            >
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Custom colour" />
              {GROUP_COLORS.includes(color) && <Plus className="m-auto h-full w-3 text-ink-faint" />}
            </label>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function DeleteGroup({ group, count, others, onDone }: { group: Category; count: number; others: Category[]; onDone: () => void }) {
  const [moveTo, setMoveTo] = useState<CategoryId | null>(others[0]?.id ?? null);
  const [mode, setMode] = useState<"move" | "delete">(others.length > 0 ? "move" : "delete");

  const confirm = () => {
    memoryActions.deleteCategory(group.id, mode === "move" ? moveTo : null);
    onDone();
  };

  const plural = count === 1 ? "memory" : "memories";

  return (
    <Modal
      title={`Delete “${group.label}”?`}
      onClose={onDone}
      size="sm"
      footer={
        <>
          <span className="flex-1" />
          <Button onClick={onDone} autoFocus>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirm} disabled={mode === "move" && !moveTo}>
            {mode === "delete" && count > 0 ? `Delete group + ${count} ${plural}` : "Delete group"}
          </Button>
        </>
      }
    >
      {count === 0 ? (
        <p className="text-sm text-ink-muted">This group is empty, so no memories will be affected.</p>
      ) : (
        <div className="space-y-3 text-sm">
          <p className="text-ink-muted">
            It contains {count} {plural}. What should happen to {count === 1 ? "it" : "them"}?
          </p>
          {others.length > 0 && (
            <label className="flex items-start gap-2.5 rounded-lg border border-line p-3 has-[:checked]:border-accent/40">
              <input type="radio" name="mode" checked={mode === "move"} onChange={() => setMode("move")} className="mt-1 accent-cyan-400" />
              <span className="flex-1 space-y-2">
                <span className="block text-ink">Move them to another group</span>
                <select
                  className={inputClass}
                  value={moveTo ?? ""}
                  onChange={(e) => {
                    setMoveTo(e.target.value);
                    setMode("move");
                  }}
                >
                  {others.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </span>
            </label>
          )}
          <label className="flex items-start gap-2.5 rounded-lg border border-line p-3 has-[:checked]:border-rose-400/40">
            <input type="radio" name="mode" checked={mode === "delete"} onChange={() => setMode("delete")} className="mt-1 accent-rose-400" />
            <span>
              <span className="block text-ink">Delete them too</span>
              <span className="block text-xs text-ink-faint">This can&apos;t be undone.</span>
            </span>
          </label>
        </div>
      )}
    </Modal>
  );
}
