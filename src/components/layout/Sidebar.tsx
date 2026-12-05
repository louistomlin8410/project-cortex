"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/format";
import { Logo } from "./Logo";
import { NAV_ITEMS } from "./navigation";
import { ThemeToggle } from "./ThemeToggle";

/** Desktop: slim vertical rail. Mobile: fixed bottom tab bar. */
export function Sidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {/* Desktop rail */}
      <nav
        aria-label="Primary"
        className="fixed inset-y-0 left-0 z-40 hidden w-16 flex-col items-center border-r border-line bg-base/80 py-5 backdrop-blur-xl md:flex"
      >
        <Link href="/brain" className="mb-8 text-accent" aria-label="Cortex home">
          <Logo className="h-7 w-7" />
        </Link>

        <ul className="flex flex-1 flex-col items-center gap-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors duration-200",
                    active ? "bg-accent-soft text-accent" : "text-ink-faint hover:bg-ink/[0.04] hover:text-ink",
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
                  {active && <span className="absolute -left-3 h-5 w-[2px] rounded-full bg-accent" />}
                  <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md border border-line bg-elevated px-2 py-1 text-xs text-ink opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <ThemeToggle className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl text-ink-faint transition-colors hover:bg-ink/[0.04] hover:text-ink" />

        <div className="h-2 w-2 rounded-full bg-emerald-400/70 shadow-[0_0_8px_rgb(52_211_153/0.6)]" title="Local · offline" />
      </nav>

      {/* Mobile tab bar */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 flex h-14 items-stretch border-t border-line bg-base/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] tracking-wide transition-colors",
                active ? "text-accent" : "text-ink-faint",
              )}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
              {label}
            </Link>
          );
        })}
        <ThemeToggle
          showLabel
          className="flex w-14 shrink-0 flex-col items-center justify-center gap-0.5 text-[10px] tracking-wide text-ink-faint transition-colors"
        />
      </nav>
    </>
  );
}
