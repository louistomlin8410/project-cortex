"use client";

import { ArrowUp, ArrowUpRight, MessageSquare, RotateCcw } from "lucide-react";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { cn, formatDate } from "@/lib/format";
import { recall, starterQuestions, type RecallAnswer } from "@/lib/recall";
import { useCategoryLookup, useLibrary, useLibraryReady } from "@/lib/store";

type ChatMessage =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; answer: RecallAnswer };

const HISTORY_KEY = "cortex.chat.v1";
/** A short pause so answers feel considered rather than instant. */
const THINKING_MS = 450;

function loadHistory(): ChatMessage[] {
  try {
    const raw = window.sessionStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function ChatView() {
  // History and memories live in browser storage, so render only on the client.
  const ready = useLibraryReady();
  if (!ready) return <div className="h-full bg-void" />;
  return <Chat />;
}

function Chat() {
  const library = useLibrary();
  const getCategory = useCategoryLookup(library.categories);

  const [messages, setMessages] = useState<ChatMessage[]>(loadHistory);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(messages));
    } catch {
      // Storage full or unavailable: history just won't survive a reload.
    }
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, thinking]);

  const lastAnswer = [...messages].reverse().find((m) => m.role === "assistant");

  const ask = (question: string) => {
    const text = question.trim();
    if (!text || thinking) return;
    const stamp = Date.now().toString(36);
    setMessages((prev) => [...prev, { id: `u-${stamp}`, role: "user", text }]);
    setDraft("");
    setThinking(true);

    const previous = lastAnswer?.role === "assistant" ? lastAnswer.answer : undefined;
    window.setTimeout(() => {
      const answer = recall(text, library, new Date(), previous);
      setMessages((prev) => [...prev, { id: `a-${stamp}`, role: "assistant", answer }]);
      setThinking(false);
      inputRef.current?.focus();
    }, THINKING_MS);
  };

  const clear = () => {
    setMessages([]);
    inputRef.current?.focus();
  };

  const empty = messages.length === 0 && !thinking;

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <div className="min-w-0 flex-1">
          <h1 className="text-sm font-medium tracking-tight text-ink">Chat</h1>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            Searches {library.memories.length} memories on this device
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-ink-faint transition-colors hover:bg-ink/[0.04] hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New chat
          </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-2xl px-4 py-6 md:px-6">
          {empty ? (
            <EmptyState questions={starterQuestions(library)} onAsk={ask} />
          ) : (
            <ol className="space-y-6">
              {messages.map((message) =>
                message.role === "user" ? (
                  <li key={message.id} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-accent-soft px-4 py-2.5 text-sm text-ink">
                      {message.text}
                    </p>
                  </li>
                ) : (
                  <li key={message.id}>
                    <AnswerView
                      answer={message.answer}
                      isLatest={message === lastAnswer && !thinking}
                      getColor={(id) => getCategory(id).color}
                      onAsk={ask}
                    />
                  </li>
                ),
              )}
              {thinking && (
                <li aria-live="polite" aria-label="Searching memories" className="flex items-center gap-1.5 pl-1">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent/70"
                      style={{ animationDelay: `${i * 150}ms` }}
                    />
                  ))}
                </li>
              )}
            </ol>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <form
        className="border-t border-line bg-base/60 px-4 py-3 backdrop-blur-xl md:px-6"
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
      >
        <div className="mx-auto flex w-full max-w-2xl items-end gap-2 rounded-2xl border border-line bg-surface px-3 py-2 focus-within:border-line-strong">
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask(draft);
              }
            }}
            rows={1}
            placeholder="Ask about a person, place, topic or time…"
            aria-label="Ask your memories"
            className="max-h-40 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-sm text-ink [field-sizing:content] placeholder:text-ink-faint focus:outline-none"
            autoFocus
          />
          <button
            type="submit"
            disabled={!draft.trim() || thinking}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-on-accent transition-opacity disabled:opacity-30"
            aria-label="Send"
          >
            <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>
        <p className="mx-auto mt-1.5 max-w-2xl text-center text-[10px] text-ink-faint">
          Keyword search and a written summary: no AI model, nothing leaves your device.
        </p>
      </form>
    </div>
  );
}

function EmptyState({ questions, onAsk }: { questions: string[]; onAsk: (q: string) => void }) {
  return (
    <div className="animate-fade-in pt-[8vh] text-center">
      <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-accent">
        <MessageSquare className="h-5 w-5" strokeWidth={1.6} />
      </div>
      <h2 className="text-xl font-medium tracking-tight text-ink">Ask your memories</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
        I&apos;ll search everything you&apos;ve captured, pull out the relevant memories and summarise them.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {questions.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onAsk(q)}
            className="rounded-full border border-line bg-surface/60 px-3.5 py-2 text-sm text-ink-muted transition-colors hover:border-accent/40 hover:text-ink"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Renders `**bold**` segments; everything else is plain text. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-medium text-ink">
            {part}
          </strong>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function AnswerView({
  answer,
  isLatest,
  getColor,
  onAsk,
}: {
  answer: RecallAnswer;
  isLatest: boolean;
  getColor: (categoryId: string) => string;
  onAsk: (q: string) => void;
}) {
  const remaining = answer.rankedIds.length - answer.shown;

  return (
    <div className="animate-fade-in space-y-3">
      {answer.understood.length > 0 && (
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
          Looking for · {answer.understood.join(" · ")}
        </p>
      )}

      {answer.paragraphs.map((p, i) => (
        <p key={i} className="text-sm leading-relaxed text-ink/85">
          <RichText text={p} />
        </p>
      ))}

      {answer.summary && (
        <div className="rounded-xl border-l-2 border-accent/50 bg-accent-soft/40 px-4 py-3">
          <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-accent">Summary</p>
          <p className="text-sm leading-relaxed text-ink/85">
            <RichText text={answer.summary} />
          </p>
        </div>
      )}

      {answer.highlights.length > 0 && (
        <ul className="space-y-2">
          {answer.highlights.map((h) => (
            <li key={h.id}>
              <Link
                href={`/brain/?memory=${encodeURIComponent(h.id)}`}
                className="group block rounded-xl border border-line bg-surface/60 px-4 py-3 transition-colors hover:border-line-strong hover:bg-surface"
              >
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: getColor(h.category) }} />
                  <span className="min-w-0 flex-1 truncate text-sm text-ink">{h.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-ink-faint">{formatDate(h.date)}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-faint opacity-0 transition-opacity group-hover:opacity-100" />
                </span>
                {h.snippet && <span className="mt-1 block pl-4 text-[13px] leading-relaxed text-ink-muted">{h.snippet}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {isLatest && (remaining > 0 || answer.suggestions.length > 0) && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {remaining > 0 && (
            <SuggestionChip onClick={() => onAsk("Show more")} accent>
              Show {Math.min(3, remaining)} more
            </SuggestionChip>
          )}
          {answer.suggestions.map((s) => (
            <SuggestionChip key={s} onClick={() => onAsk(s)}>
              {s}
            </SuggestionChip>
          ))}
        </div>
      )}
    </div>
  );
}

function SuggestionChip({ children, onClick, accent }: { children: React.ReactNode; onClick: () => void; accent?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-xs transition-colors",
        accent
          ? "border-accent/30 bg-accent-soft text-accent hover:border-accent/60"
          : "border-line text-ink-muted hover:border-line-strong hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}
