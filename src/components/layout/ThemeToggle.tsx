"use client";

import { Moon, Sun } from "lucide-react";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { cn } from "@/lib/format";
import { THEME_COLOR, THEME_STORAGE_KEY as STORAGE_KEY, type Theme } from "@/lib/theme";

function savedTheme(): Theme | null {
  try {
    const t = window.localStorage.getItem(STORAGE_KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
}

function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content = THEME_COLOR[theme];
  }
  for (const l of listeners) l();
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // With no saved choice, follow the device setting as it changes.
  const media = window.matchMedia("(prefers-color-scheme: light)");
  const onChange = () => {
    if (!savedTheme()) applyTheme(systemTheme());
  };
  media.addEventListener("change", onChange);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onChange);
  };
}

const getSnapshot = (): Theme => (document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");
const getServerSnapshot = (): Theme => "dark";

export function ThemeToggle({ className, showLabel }: { className?: string; showLabel?: boolean }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // React's dev Strict Mode remount clears the attribute the head script set; re-apply it.
  // A no-op in production.
  useLayoutEffect(() => {
    const wanted = savedTheme() ?? systemTheme();
    if (document.documentElement.getAttribute("data-theme") !== wanted) applyTheme(wanted);
  }, []);

  const next: Theme = theme === "dark" ? "light" : "dark";
  const toggle = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Choice just won't persist.
    }
    applyTheme(next);
  };

  const Icon = theme === "dark" ? Sun : Moon;
  const label = `Switch to ${next} mode`;

  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className={cn(className)}>
      <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
      {showLabel && <span>{next === "light" ? "Light" : "Dark"}</span>}
    </button>
  );
}
