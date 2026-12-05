"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/format";
import { Logo } from "./Logo";

/**
 * A simple passcode screen shown on every page load (nothing is remembered,
 * so a refresh or new tab asks again). Moving between tabs inside the app
 * doesn't ask again.
 *
 * This is a deterrent, not real security: the site is static, so anyone
 * determined can read the code that runs it. Only a SHA-256 hash of the
 * passcode is stored here rather than the passcode itself.
 */
const PASSCODE_SHA256 = "94299386bbbc1814d7eab9827564d0320fe0c52a665bdb3f667fb3badae6bcf3";

// Skip the gate while developing locally (`npm run dev`).
const SKIP = process.env.NODE_ENV === "development";

async function sha256(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function PasscodeGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(SKIP);
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  if (unlocked) return <>{children}</>;

  const submit = async () => {
    if (!code.trim() || checking) return;
    setChecking(true);
    try {
      if ((await sha256(code.trim())) === PASSCODE_SHA256) {
        setUnlocked(true);
        return;
      }
      setError(true);
      setCode("");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex h-dvh w-full items-center justify-center bg-void px-6">
      <form
        className="w-full max-w-xs animate-fade-in text-center"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Logo className="mx-auto mb-6 h-10 w-10 text-accent" />
        <h1 className="text-base font-medium tracking-tight text-ink">Cortex</h1>
        <p className="mt-1 text-sm text-ink-muted">Enter the passcode to continue.</p>

        <div
          className={cn(
            "mt-6 flex items-center gap-2 rounded-xl border bg-surface px-3 py-1.5 transition-colors focus-within:border-accent/50",
            error ? "border-rose-400/50" : "border-line",
          )}
        >
          <input
            type="password"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setError(false);
            }}
            placeholder="Passcode"
            aria-label="Passcode"
            aria-invalid={error}
            className="min-w-0 flex-1 bg-transparent py-1.5 text-sm tracking-widest text-ink placeholder:tracking-normal placeholder:text-ink-faint focus:outline-none"
          />
          <button
            type="submit"
            disabled={!code.trim() || checking}
            aria-label="Unlock"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-void transition-opacity disabled:opacity-30"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>
        <p className={cn("mt-2 h-4 text-xs text-rose-300", !error && "invisible")} role="alert">
          That passcode isn&apos;t right.
        </p>
      </form>
    </div>
  );
}
