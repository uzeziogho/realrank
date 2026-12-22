import { unstable_cache } from "next/cache";

/**
 * RealRank's own Ahrefs Domain Rating, shown on /submit and /spotlight.
 *
 * Read once a day from domainrating.app, a free tracker that records Ahrefs DR
 * daily (the same service as the footer badge). It reads the number Ahrefs
 * shows by default (`"dr"` in the page's data block, falling back to the page
 * title), not the tracker's separate "DR4" figure, which didn't match Ahrefs
 * when checked by hand (Dec 23: Ahrefs 57, tracker "DR4" 46). If the read
 * fails, the last good value keeps being served; with none yet, the last
 * number checked by hand.
 */

/** Last DR checked by hand on Ahrefs. Shown only until the first successful read. */
export const DOMAIN_RATING_FALLBACK = 57;

const SOURCE = "https://domainrating.app/realrank.lol";

/** Pull the Ahrefs DR out of a domainrating.app page; null if it isn't there or isn't 1–100. */
export function parseDomainRating(html: string): number | null {
  let value: unknown = null;
  const data = html.match(/<script[^>]*id="site-share-data"[^>]*>([\s\S]*?)<\/script>/);
  if (data) {
    try {
      value = (JSON.parse(data[1]) as { dr?: unknown }).dr;
    } catch {
      value = null;
    }
  }
  if (typeof value !== "number") {
    const title = html.match(/<title>[^<]*\(DR (\d{1,3})\)[^<]*<\/title>/);
    value = title ? Number(title[1]) : null;
  }
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 100 ? value : null;
}

// Throws on failure so a bad read is never cached: Next keeps serving the last
// good value and tries again on the next request after the day is up.
const readDomainRating = unstable_cache(
  async (): Promise<number> => {
    const res = await fetch(SOURCE, {
      signal: AbortSignal.timeout(5000),
      headers: { "user-agent": "RealRank site (+https://www.realrank.lol)" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`domainrating.app answered ${res.status}`);
    const dr = parseDomainRating(await res.text());
    if (dr === null) throw new Error("domainrating.app: no DR number found");
    return dr;
  },
  ["realrank-domain-rating-v2"],
  { revalidate: 86400 },
);

export async function getDomainRating(): Promise<number> {
  try {
    return await readDomainRating();
  } catch (err) {
    console.warn("[domain-rating]", err instanceof Error ? err.message : err);
    return DOMAIN_RATING_FALLBACK;
  }
}
