"use client";

import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarClock, Network, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cn, formatDate, formatMonthYear, timeAgo } from "@/lib/format";
import { computeInsights, type GroupTrend, type MonthBucket } from "@/lib/insights";
import { useCategoryLookup, useLibrary, useLibraryReady } from "@/lib/store";
import type { Category } from "@/lib/types";

const searchHref = (q: string) => `/memories/?q=${encodeURIComponent(q)}`;
const brainHref = (id: string) => `/brain/?memory=${encodeURIComponent(id)}`;

export function InsightsView() {
  // The library lives in localStorage, so render only in the browser.
  const ready = useLibraryReady();
  if (!ready) return <div className="h-full bg-void" />;
  return <Dashboard />;
}

function Dashboard() {
  const library = useLibrary();
  const getCategory = useCategoryLookup(library.categories);
  // Fixed for the lifetime of the page so "today" doesn't shift mid-render.
  const [today] = useState(() => new Date());
  const insights = useMemo(() => computeInsights(library, today), [library, today]);

  if (insights.total === 0) {
    return (
      <div className="flex h-full items-center justify-center px-6">
        <div className="max-w-sm animate-fade-in text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-accent">
            <Sparkles className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <h1 className="text-base font-medium tracking-tight text-ink">No insights yet</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Patterns appear once you&apos;ve captured a few memories.
          </p>
          <Link
            href="/memories/"
            className="mt-6 inline-flex rounded-lg bg-accent px-3.5 py-2 text-sm font-medium text-void hover:bg-cyan-300"
          >
            Add memories
          </Link>
        </div>
      </div>
    );
  }

  const yearChange = insights.recentYearCount - insights.previousYearCount;
  const spanYears =
    insights.firstDate && insights.lastDate
      ? Math.max(1, Math.round((Date.parse(insights.lastDate) - Date.parse(insights.firstDate)) / (365 * 86_400_000)))
      : 0;

  return (
    <div className="h-full overflow-y-auto">
      <header className="border-b border-line px-4 py-3 md:px-6">
        <h1 className="text-sm font-medium tracking-tight text-ink">Insights</h1>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
          Worked out on this device from {insights.total} memories
        </p>
      </header>

      <div className="mx-auto w-full max-w-5xl animate-fade-in space-y-4 px-4 py-5 md:px-6">
        {/* Headline numbers */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTile
            label="Memories"
            value={insights.total.toLocaleString("en-GB")}
            detail={`over ${spanYears} ${spanYears === 1 ? "year" : "years"}`}
          />
          <StatTile
            label="Last 12 months"
            value={insights.recentYearCount.toLocaleString("en-GB")}
            detail={
              insights.previousYearCount === 0
                ? "nothing the year before"
                : `${yearChange >= 0 ? "+" : "−"}${Math.abs(yearChange)} vs the year before`
            }
          />
          <StatTile
            label="People"
            value={insights.peopleCount.toLocaleString("en-GB")}
            detail={`across ${insights.placeCount} places`}
          />
          <StatTile
            label="Connections"
            value={insights.connectionCount.toLocaleString("en-GB")}
            detail={`${(insights.connectionCount / insights.total).toFixed(1)} per memory`}
          />
        </div>

        <Card
          title="Memories captured each month"
          subtitle={
            insights.busiestMonth
              ? `About ${insights.averagePerMonth.toFixed(1)} a month · busiest was ${formatMonthYear(insights.busiestMonth.date)} with ${insights.busiestMonth.count}`
              : undefined
          }
        >
          <ActivityChart months={insights.months} />
        </Card>

        <div className="grid gap-4 lg:grid-cols-5">
          <Card
            className="lg:col-span-3"
            title="Where your memories go"
            subtitle="Share of all memories, and the last 12 months against the 12 before"
          >
            <GroupBars groups={insights.groups} getCategory={getCategory} />
          </Card>

          <Card className="lg:col-span-2" title="On this day" subtitle="From this week in earlier years" icon={CalendarClock}>
            {insights.onThisDay.length === 0 ? (
              <p className="py-4 text-sm text-ink-faint">Nothing from this week in past years yet.</p>
            ) : (
              <ul className="space-y-2">
                {insights.onThisDay.map((m) => (
                  <li key={m.id}>
                    <Link
                      href={brainHref(m.id)}
                      className="group block rounded-xl border border-line bg-base/40 px-3.5 py-2.5 transition-colors hover:border-line-strong"
                    >
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: getCategory(m.category).color }} />
                        <span className="min-w-0 flex-1 truncate text-sm text-ink">{m.title}</span>
                      </span>
                      <span className="mt-0.5 block pl-4 font-mono text-[10px] text-ink-faint">
                        {formatDate(m.date)} · {timeAgo(m.date, today)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card title="People you see most" subtitle="By number of shared memories">
            <RankedList
              items={insights.topPeople.map((p) => ({
                name: p.name,
                count: p.count,
                note: `last ${timeAgo(p.lastSeen, today)}`,
              }))}
              empty="Add people to your memories to see who features most."
            />
          </Card>

          <Card title="People you've drifted from" subtitle="Appear in several memories, but not in the last year">
            {insights.driftedPeople.length === 0 ? (
              <p className="py-4 text-sm text-ink-faint">Everyone you mention often has appeared this year.</p>
            ) : (
              <RankedList
                items={insights.driftedPeople.map((p) => ({
                  name: p.name,
                  count: p.count,
                  note: `last seen ${formatMonthYear(p.lastSeen)}`,
                }))}
                empty=""
                muted
              />
            )}
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Recurring themes" subtitle="Your most used tags">
            {insights.topThemes.length === 0 ? (
              <p className="py-4 text-sm text-ink-faint">Tag your memories to see recurring themes.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {insights.topThemes.map((t) => (
                  <Link
                    key={t.name}
                    href={searchHref(t.name)}
                    className="flex items-center gap-1.5 rounded-full bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
                  >
                    #{t.name}
                    <span className="text-ink-faint">{t.count}</span>
                  </Link>
                ))}
              </div>
            )}

            {insights.risingThemes.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-2 text-[11px] uppercase tracking-[0.14em] text-ink-faint">On the rise this year</h3>
                <ul className="space-y-1">
                  {insights.risingThemes.map((t) => (
                    <li key={t.tag}>
                      <Link
                        href={searchHref(t.tag)}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-white/[0.03]"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5 text-accent" />
                        <span className="flex-1 font-mono text-[12px] text-ink-muted">#{t.tag}</span>
                        <span className="font-mono text-[10px] text-ink-faint">
                          {t.previous} → {t.recent}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <div className="space-y-4">
            <Card title="Places that come up most">
              <RankedList
                items={insights.topPlaces.map((p) => ({ name: p.name, count: p.count }))}
                empty="Add a location to your memories to see your places."
              />
            </Card>

            <Card title="Most connected memories" subtitle="Hubs that link many parts of your life" icon={Network}>
              <ul className="space-y-1">
                {insights.hubs.map(({ memory, degree }) => (
                  <li key={memory.id}>
                    <Link
                      href={brainHref(memory.id)}
                      className="group flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-white/[0.03]"
                    >
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: getCategory(memory.category).color }} />
                      <span className="min-w-0 flex-1 truncate text-sm text-ink-muted group-hover:text-ink">{memory.title}</span>
                      <span className="font-mono text-[10px] text-ink-faint">{degree} links</span>
                      <ArrowRight className="h-3.5 w-3.5 text-ink-faint opacity-0 transition-opacity group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>

        <p className="pb-4 pt-2 text-center text-[10px] text-ink-faint">
          Counts and comparisons only: no AI model, nothing leaves your device.
        </p>
      </div>
    </div>
  );
}

// ── Pieces ───────────────────────────────────────────────────────────────────

function Card({
  title,
  subtitle,
  icon: Icon,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface/60 p-4 md:p-5", className)}>
      <header className="mb-4">
        <h2 className="flex items-center gap-2 text-sm font-medium tracking-tight text-ink">
          {Icon && <Icon className="h-4 w-4 text-accent" strokeWidth={1.7} />}
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-xs text-ink-faint">{subtitle}</p>}
      </header>
      {children}
    </section>
  );
}

function StatTile({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface/60 px-4 py-3.5">
      <p className="text-[10px] uppercase tracking-[0.14em] text-ink-faint">{label}</p>
      <p className="mt-1 text-2xl font-medium tracking-tight text-ink tabular-nums">{value}</p>
      <p className="mt-0.5 truncate text-xs text-ink-muted">{detail}</p>
    </div>
  );
}

/** Single-series column chart with a per-bar hover tooltip and year ticks. */
function ActivityChart({ months }: { months: MonthBucket[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...months.map((m) => m.count));
  const active = hover !== null ? months[hover] : null;
  const gridSteps = [1, 0.5];

  return (
    <div>
      <div className="relative h-40" onMouseLeave={() => setHover(null)}>
        {/* Recessive gridlines */}
        {gridSteps.map((f) => (
          <div key={f} className="pointer-events-none absolute inset-x-0 border-t border-line" style={{ bottom: `${f * 100}%` }}>
            <span className="absolute -top-2 right-0 bg-surface pl-1 font-mono text-[9px] text-ink-faint">
              {Math.round(max * f)}
            </span>
          </div>
        ))}
        <div className="absolute inset-0 flex items-end gap-[2px] border-b border-line-strong pr-6" role="img" aria-label="Memories captured per month">
          {months.map((m, i) => (
            <div
              key={m.key}
              className="relative flex h-full min-w-0 flex-1 items-end"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              tabIndex={0}
              aria-label={`${formatMonthYear(m.date)}: ${m.count} ${m.count === 1 ? "memory" : "memories"}`}
            >
              <div
                className={cn(
                  "w-full rounded-t-[4px] transition-colors",
                  hover === i ? "bg-accent" : hover === null ? "bg-accent/70" : "bg-accent/35",
                )}
                style={{ height: m.count ? `max(2px, ${(m.count / max) * 100}%)` : 0 }}
              />
            </div>
          ))}
        </div>
        {active && hover !== null && (
          <div
            className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-line-strong bg-elevated px-2 py-1 text-xs shadow-lg"
            style={{ left: `clamp(48px, ${((hover + 0.5) / months.length) * 100}%, calc(100% - 48px))` }}
          >
            <span className="text-ink-muted">{formatMonthYear(active.date)}</span>{" "}
            <span className="font-medium text-ink tabular-nums">{active.count}</span>
          </div>
        )}
      </div>
      {/* Year ticks */}
      <div className="relative mt-1.5 h-4 pr-6">
        {months.map((m, i) =>
          m.key.endsWith("-01") || i === 0 ? (
            <span
              key={m.key}
              className="absolute font-mono text-[10px] text-ink-faint"
              style={{ left: `${(i / months.length) * 100}%` }}
            >
              {m.key.slice(0, 4)}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}

function GroupBars({ groups, getCategory }: { groups: GroupTrend[]; getCategory: (id: string) => Category }) {
  const max = Math.max(1, ...groups.map((g) => g.count));
  return (
    <ul className="space-y-2.5">
      {groups.map((g) => {
        const category = getCategory(g.id);
        const change = g.recent - g.previous;
        const TrendIcon = change > 0 ? ArrowUpRight : change < 0 ? ArrowDownRight : ArrowRight;
        const trendLabel =
          change === 0 ? "steady" : `${change > 0 ? "+" : "−"}${Math.abs(change)} this year`;
        return (
          <li key={g.id || "ungrouped"} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[8rem_1fr_auto]">
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: category.color }} />
              <span className="truncate text-ink-muted">{category.label}</span>
            </span>
            <span className="flex items-center gap-2" title={`${g.count} memories · ${Math.round(g.share * 100)}%`}>
              <span
                className="h-2 rounded-r-[4px] opacity-80"
                style={{ width: `${(g.count / max) * 100}%`, minWidth: g.count ? 2 : 0, background: category.color }}
              />
              <span className="shrink-0 font-mono text-[10px] text-ink-faint tabular-nums">
                {g.count} · {Math.round(g.share * 100)}%
              </span>
            </span>
            <span
              className={cn("flex w-24 items-center justify-end gap-1 text-[11px]", change > 0 ? "text-ink" : "text-ink-faint")}
            >
              <TrendIcon className="h-3 w-3" />
              {trendLabel}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function RankedList({
  items,
  empty,
  muted,
}: {
  items: Array<{ name: string; count: number; note?: string }>;
  empty: string;
  muted?: boolean;
}) {
  if (items.length === 0) return <p className="py-4 text-sm text-ink-faint">{empty}</p>;
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item.name}>
          <Link
            href={searchHref(item.name)}
            className="group relative flex items-center gap-3 overflow-hidden rounded-lg px-2 py-1.5 transition-colors hover:bg-white/[0.03]"
          >
            <span
              className={cn("absolute inset-y-1 left-0 rounded-r-[4px]", muted ? "bg-white/[0.03]" : "bg-accent-soft")}
              style={{ width: `${(item.count / max) * 100}%` }}
            />
            <span className="relative min-w-0 flex-1 truncate text-sm text-ink-muted group-hover:text-ink">{item.name}</span>
            {item.note && <span className="relative hidden text-[11px] text-ink-faint sm:inline">{item.note}</span>}
            <span className="relative w-6 text-right font-mono text-[10px] text-ink-faint tabular-nums">{item.count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
