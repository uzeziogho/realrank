/**
 * Dates on directory listings: the "New" badge, the "Added" filter and the
 * date headers on the Newest view. Rolling windows (last 7 / 30 days) rather
 * than calendar weeks, so "This week" never empties out on a Monday.
 */

const DAY_MS = 86_400_000;

/** A listing counts as "New" for this many days. */
export const NEW_DAYS = 7;

export const ADDED_FILTERS = [
  { key: "week", label: "Last 7 days", days: 7 },
  { key: "month", label: "Last 30 days", days: 30 },
] as const;

export type AddedKey = (typeof ADDED_FILTERS)[number]["key"];

export function parseAdded(raw: string | undefined): AddedKey | null {
  return ADDED_FILTERS.some((f) => f.key === raw) ? (raw as AddedKey) : null;
}

function ageDays(createdAt: string, now: number): number {
  return (now - new Date(createdAt).getTime()) / DAY_MS;
}

export function isNewListing(createdAt: string, now = Date.now()): boolean {
  return ageDays(createdAt, now) < NEW_DAYS;
}

export function addedWithin(createdAt: string, key: AddedKey, now = Date.now()): boolean {
  const days = ADDED_FILTERS.find((f) => f.key === key)!.days;
  return ageDays(createdAt, now) < days;
}

/** How many listings each "Added" option would show. */
export function addedCounts(items: { createdAt: string }[], now = Date.now()): Record<AddedKey, number> {
  const out = { week: 0, month: 0 } as Record<AddedKey, number>;
  for (const i of items) for (const f of ADDED_FILTERS) if (ageDays(i.createdAt, now) < f.days) out[f.key]++;
  return out;
}

/**
 * The header a listing sits under on the Newest view: "This week", "Last week",
 * then "Earlier in November" for the rest of the current month, then one group
 * per month ("October", or "December 2025" for an earlier year).
 */
export function dateGroupLabel(createdAt: string, now = Date.now()): string {
  const age = ageDays(createdAt, now);
  if (age < 7) return "This week";
  if (age < 14) return "Last week";
  const d = new Date(createdAt);
  const n = new Date(now);
  const month = d.toLocaleString("en-US", { month: "long", timeZone: "UTC" });
  if (d.getUTCFullYear() === n.getUTCFullYear() && d.getUTCMonth() === n.getUTCMonth()) return `Earlier in ${month}`;
  return d.getUTCFullYear() === n.getUTCFullYear() ? month : `${month} ${d.getUTCFullYear()}`;
}

/** Split an already newest-first list into consecutive date groups. */
export function groupByDate<T extends { createdAt: string }>(items: T[], now = Date.now()): { label: string; items: T[] }[] {
  const groups: { label: string; items: T[] }[] = [];
  for (const item of items) {
    const label = dateGroupLabel(item.createdAt, now);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

// ── Days: the Newest view's day sections and the /listed/new/<day> archive ──

/** A listing's UTC calendar day, YYYY-MM-DD. */
export function utcDay(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

/** A valid YYYY-MM-DD that is a real calendar date. */
export function isDay(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
}

/** The UTC day `n` days before/after `day`. */
export function shiftDay(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** "December 14, 2026". */
export function longDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** "Today", "Yesterday", "Friday, Dec 12" within the week, then "Dec 5" (with the year if not this year). */
export function dayLabel(day: string, now = Date.now()): string {
  const today = new Date(now).toISOString().slice(0, 10);
  if (day === today) return "Today";
  if (day === shiftDay(today, -1)) return "Yesterday";
  const d = new Date(`${day}T00:00:00Z`);
  const age = (Date.parse(`${today}T00:00:00Z`) - d.getTime()) / DAY_MS;
  if (age > 0 && age < 7) return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });
  const sameYear = d.getUTCFullYear() === new Date(now).getUTCFullYear();
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC" });
}

/** Group an already newest-first list by UTC day, newest day first. */
export function groupByDay<T extends { createdAt: string }>(items: T[]): { day: string; items: T[] }[] {
  const groups: { day: string; items: T[] }[] = [];
  for (const item of items) {
    const day = utcDay(item.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.items.push(item);
    else groups.push({ day, items: [item] });
  }
  return groups;
}

/** Listings per UTC day, newest day first. */
export function countByDay(items: { createdAt: string }[]): { day: string; count: number }[] {
  const m = new Map<string, number>();
  for (const i of items) m.set(utcDay(i.createdAt), (m.get(utcDay(i.createdAt)) ?? 0) + 1);
  return [...m].map(([day, count]) => ({ day, count })).sort((a, b) => (a.day < b.day ? 1 : -1));
}
