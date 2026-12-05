"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/format";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Wraps body + footer in a form so Enter submits. */
  onSubmit?: () => void;
  size?: "sm" | "md";
}

/** Native <dialog> shell: focus trapping, Esc-to-close and a top-layer backdrop for free. */
export function Modal({ title, onClose, children, footer, onSubmit, size = "md" }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const body = (
    <>
      <div className="flex-1 overflow-y-auto px-5 pb-5">{children}</div>
      {footer && <footer className="flex items-center gap-2 border-t border-line px-5 py-3.5">{footer}</footer>}
    </>
  );

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={cn(
        "m-auto max-h-[min(90dvh,760px)] w-[calc(100%-2rem)] animate-fade-in flex-col overflow-hidden rounded-2xl border border-line-strong bg-surface p-0 text-ink shadow-2xl shadow-black/70 open:flex backdrop:bg-black/60 backdrop:backdrop-blur-sm",
        size === "sm" ? "max-w-sm" : "max-w-lg",
      )}
    >
      <header className="flex items-center gap-3 px-5 pb-3 pt-4">
        <h2 className="flex-1 text-base font-medium tracking-tight">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="-mr-1.5 rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-white/[0.05] hover:text-ink"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </header>
      {onSubmit ? (
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          {body}
        </form>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">{body}</div>
      )}
    </dialog>
  );
}

// ── Shared form primitives ──────────────────────────────────────────────────

export const inputClass =
  "w-full rounded-lg border border-line bg-base px-3 py-2 text-sm text-ink placeholder:text-ink-faint transition-colors focus:border-accent/50 focus:outline-none";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-[11px] uppercase tracking-[0.14em] text-ink-faint">
        {label}
        {hint && <span className="normal-case tracking-normal">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

type ButtonVariant = "primary" | "ghost" | "danger";

export function Button({
  variant = "ghost",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        variant === "primary" && "bg-accent font-medium text-void enabled:hover:bg-cyan-300",
        variant === "ghost" && "text-ink-muted enabled:hover:bg-white/[0.05] enabled:hover:text-ink",
        variant === "danger" && "bg-rose-500/15 text-rose-300 enabled:hover:bg-rose-500/25",
        className,
      )}
    />
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <span className="flex-1" />
          <Button onClick={onClose} autoFocus>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm leading-relaxed text-ink-muted">{message}</div>
    </Modal>
  );
}
