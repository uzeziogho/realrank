/**
 * "How did you hear about RealRank?" on the list form. Optional, one answer.
 * Stored only as an aggregate count (site_events: event "listing_heard_from",
 * label = the answer key), never against the listing or the person, so it
 * needs no migration and holds nothing personal.
 */

export const HEARD_FROM_EVENT = "listing_heard_from";

export const HEARD_FROM_OPTIONS = [
  { key: "launch_directory", label: "A launch directory or list of directories" },
  { key: "google", label: "Google search" },
  { key: "ai", label: "ChatGPT or another AI assistant" },
  { key: "x", label: "X (Twitter)" },
  { key: "reddit", label: "Reddit" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "badge", label: "A RealRank badge on another site" },
  { key: "newsletter", label: "A newsletter, blog or video" },
  { key: "friend", label: "A friend or colleague" },
  { key: "other", label: "Somewhere else" },
] as const;

export type HeardFromKey = (typeof HEARD_FROM_OPTIONS)[number]["key"];

const KEYS = new Set<string>(HEARD_FROM_OPTIONS.map((o) => o.key));

/**
 * The label to count for a submitted answer, or null for no answer. "Other"
 * keeps a short cleaned-up version of what was typed ("other:indie hackers"),
 * so a source we didn't list still shows up by name.
 */
export function heardFromLabel(key: unknown, other: unknown): string | null {
  if (typeof key !== "string" || !KEYS.has(key)) return null;
  if (key !== "other") return key;
  const text =
    typeof other === "string"
      ? other
          .toLowerCase()
          .replace(/https?:\/\//g, "")
          .replace(/[^a-z0-9 .\-]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 40)
      : "";
  return text ? `other:${text}` : "other";
}

/** Readable name for a stored label, for the dashboard. */
export function heardFromName(label: string): string {
  if (label.startsWith("other:")) return `Other: ${label.slice(6)}`;
  return HEARD_FROM_OPTIONS.find((o) => o.key === label)?.label ?? label;
}
