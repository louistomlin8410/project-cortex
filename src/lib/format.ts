const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(`${iso}T00:00:00Z`));
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/** "#22d3ee" → "rgb(34 211 238 / 0.35)" */
export function hexToRgba(hex: string, alpha: number): string {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgb(${r} ${g} ${b} / ${alpha})`;
}

const monthYearFormatter = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

/** "2024-03-05" → "Mar 2024" */
export function formatMonthYear(iso: string): string {
  return monthYearFormatter.format(new Date(`${iso}T00:00:00Z`));
}

/** Rough human distance between an ISO date and `today`: "3 weeks ago", "about 2 years ago". */
export function timeAgo(iso: string, today: Date): string {
  const days = Math.round((today.getTime() - Date.parse(`${iso}T00:00:00Z`)) / 86_400_000);
  if (days < 0) return "in the future";
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  if (days < 365) return `${Math.round(days / 30)} months ago`;
  const years = Math.round(days / 365);
  return years === 1 ? "about a year ago" : `about ${years} years ago`;
}
