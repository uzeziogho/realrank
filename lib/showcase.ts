import { restrictedContent } from "@/lib/content-policy";

/**
 * The quality bar for RealRank's prominent spots: the homepage, New today,
 * category pages, Trending, the weekly top 10 and the Monday post, related
 * rails and Next, blog project blocks, launches. Every listing keeps its own
 * page and its place in the directory; only listings that pass this are put in
 * front of visitors. A listing passes by being filled in properly, so an owner
 * can always fix it by editing.
 *
 * Uses only what the cached directory read carries (no description, which is
 * left out of that read to save egress).
 */

/** A one-line pitch shorter than this reads as empty ("Empower Ideas" is 13). */
const MIN_PITCH = 15;

export interface ShowcaseFields {
  host: string;
  displayName: string;
  tagline: string | null;
}

export function showcaseReady(l: ShowcaseFields): boolean {
  const pitch = l.tagline?.trim() ?? "";
  if (pitch.length < MIN_PITCH) return false;
  // Named only by its domain ("maeslighting.com"): nobody filled it in.
  if (l.displayName.trim().toLowerCase() === l.host.toLowerCase()) return false;
  // Listed before the content rule existed.
  if (restrictedContent({ host: l.host, displayName: l.displayName, tagline: l.tagline })) return false;
  return true;
}

/** Only the listings that pass the bar. */
export function showcaseOnly<T extends ShowcaseFields>(items: T[]): T[] {
  return items.filter(showcaseReady);
}

/**
 * Passing listings first, in their existing order, then the rest. For lists
 * that must still hold every project (the directory's Trending sort, a
 * category's top 48) but should lead with the good ones.
 */
export function readyFirst<T extends ShowcaseFields>(items: T[]): T[] {
  const ready: T[] = [];
  const rest: T[] = [];
  for (const l of items) (showcaseReady(l) ? ready : rest).push(l);
  return ready.concat(rest);
}
