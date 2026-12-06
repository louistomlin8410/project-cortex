"use client";

import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/format";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

/**
 * A simple multi-step check shown on every page load (nothing is remembered,
 * so a refresh or new tab asks again). Moving between tabs inside the app
 * doesn't ask again. Every answer is masked as it's typed; the eye button
 * reveals it.
 *
 * This is a deterrent, not real security: the site is static, so anyone
 * determined can read the code that runs it. Only SHA-256 hashes of the
 * answers are stored here, never the answers themselves.
 */
/**
 * Deliberately no prompts or hints on screen: knowing what each step asks
 * for is part of the check.
 */
const PASSCODE = "94299386bbbc1814d7eab9827564d0320fe0c52a665bdb3f667fb3badae6bcf3";

/** SHA-256 of each step's normalised answer (see `normalise`). */
const STEPS: string[] = [
  PASSCODE,
  "4ea7ea4917057a1fcbb3bffdb673602d9b961ff14b239cc7a8d96933b8a18b51",
  "3fdb5c5be665be1edf430d9b527ecb9d093ed3945c1bcc5b28009451d54dca81",
  "09f0825f06148a4bd4f607d96b5895b749f66ad1440be817b92ecfc7b772a0db",
  "a8770d11625c1be4a301dd388480da340d9c2128b0961a515a7645bd8932db4e",
  PASSCODE,
];

// Skip the gate while developing locally (`npm run dev`).
const SKIP = process.env.NODE_ENV === "development";

/** Case and extra spaces don't matter: " Lewis  Hamilton " → "lewis hamilton". */
const normalise = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

async function sha256(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function PasscodeGate({ children }: { children: React.ReactNode }) {
  const [step, setStep] = useState(SKIP ? STEPS.length : 0);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);
  const [revealed, setRevealed] = useState(false);

  if (step >= STEPS.length) return <>{children}</>;

  const submit = async () => {
    if (!answer.trim() || checking) return;
    setChecking(true);
    try {
      if ((await sha256(normalise(answer))) === STEPS[step]) {
        setStep((s) => s + 1);
        setAnswer("");
        setError(false);
        // Each new step starts hidden again.
        setRevealed(false);
        return;
      }
      setError(true);
      setAnswer("");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="relative flex h-dvh w-full items-center justify-center bg-void px-6">
      <ThemeToggle className="absolute right-4 top-4 rounded-xl p-2.5 text-ink-faint transition-colors hover:bg-ink/[0.04] hover:text-ink" />
      <form
        key={step}
        className="w-full max-w-xs animate-fade-in text-center"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Logo className="mx-auto mb-6 h-10 w-10 text-accent" />
        <h1 className="text-base font-medium tracking-tight text-ink">Cortex</h1>

        <div
          className={cn(
            "mt-6 flex items-center gap-2 rounded-xl border bg-surface px-3 py-1.5 transition-colors focus-within:border-accent/50",
            error ? "border-danger/50" : "border-line",
          )}
        >
          <input
            type={revealed ? "text" : "password"}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              setError(false);
            }}
            aria-label={`Step ${step + 1}`}
            aria-invalid={error}
            className={cn(
              "min-w-0 flex-1 bg-transparent py-1.5 text-sm text-ink focus:outline-none",
              !revealed && "tracking-widest",
            )}
          />
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            aria-label={revealed ? "Hide answer" : "Show answer"}
            aria-pressed={revealed}
            title={revealed ? "Hide" : "Show"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-ink/[0.05] hover:text-ink"
          >
            {revealed ? <EyeOff className="h-4 w-4" strokeWidth={1.7} /> : <Eye className="h-4 w-4" strokeWidth={1.7} />}
          </button>
          <button
            type="submit"
            disabled={!answer.trim() || checking}
            aria-label={step === STEPS.length - 1 ? "Unlock" : "Next"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-on-accent transition-opacity disabled:opacity-30"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>
        <p className={cn("mt-2 h-4 text-xs text-danger", !error && "invisible")} role="alert">
          That&apos;s not it.
        </p>

        {/* Progress */}
        <div className="mt-4 flex justify-center gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={cn("h-1.5 rounded-full transition-all", i === step ? "w-4 bg-accent" : i < step ? "w-1.5 bg-accent/60" : "w-1.5 bg-line-strong")}
            />
          ))}
        </div>
      </form>
    </div>
  );
}
