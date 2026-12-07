/**
 * How a visit's source is named: shared by the server beacon (/api/pulse,
 * which counts visits per source) and the browser (which remembers the
 * session's source so goals and payments can be credited to it, as
 * revenue-first analytics do). Same rules on both sides, so a conversion's
 * source label always matches a row in the sources table. Pure; no PII.
 */

export const OWN_HOST_RE = /(^|\.)realrank\.lol$/i;

/**
 * Known in-app browsers that strip the referrer. Naming the app from the
 * user-agent keeps these visits out of the blind "Direct" bucket. Most common
 * first; the label carries the real host so it still gets a favicon.
 */
export function inAppSource(ua: string): string | null {
  if (/instagram/i.test(ua)) return "instagram.com · in-app";
  if (/\bFBAN\b|\bFBAV\b|FB_IAB/i.test(ua)) return "facebook.com · in-app";
  if (/twitter/i.test(ua)) return "x.com · in-app";
  if (/tiktok|musical_ly|bytedancewebview/i.test(ua)) return "tiktok.com · in-app";
  if (/linkedinapp/i.test(ua)) return "linkedin.com · in-app";
  if (/pinterest/i.test(ua)) return "pinterest.com · in-app";
  if (/snapchat/i.test(ua)) return "snapchat.com · in-app";
  if (/\bLine\//.test(ua)) return "line · in-app";
  return null;
}

/** A page path, stripped of query/hash and trailing slash. */
export function derivePath(path?: string): string {
  let p = (path ?? "/").trim();
  if (!p.startsWith("/")) p = `/${p}`;
  p = p.split("?")[0].split("#")[0];
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p.slice(0, 128) || "/";
}

/** True when the referrer is another site (not RealRank itself). */
export function isExternalReferrer(ref?: string): boolean {
  const r = (ref ?? "").trim();
  if (!r) return false;
  try {
    const host = new URL(r).hostname.replace(/^www\./i, "");
    return Boolean(host) && !OWN_HOST_RE.test(host);
  } catch {
    return false;
  }
}

/**
 * Referrer/utm_source → a clean source label. An explicit utm_source wins; a
 * real external referrer becomes its host. Otherwise there's no referrer, which
 * most tools dump into one blind "Direct" bucket — instead we split it: an
 * in-app browser named from the UA, a "shared link" (no referrer but a deep
 * landing page, i.e. pasted into a chat/email/notes), or a genuine "typed or
 * bookmark" visit to the homepage.
 */
export function deriveSource(src?: string, ref?: string, ua = "", path?: string): string {
  const s = (src ?? "").trim();
  if (s) return s.toLowerCase().slice(0, 64);
  const r = (ref ?? "").trim();
  if (r) {
    try {
      const host = new URL(r).hostname.replace(/^www\./i, "");
      if (host && !OWN_HOST_RE.test(host)) return host.slice(0, 64);
    } catch {
      /* unparseable referrer — fall through to the no-referrer split */
    }
  }
  const inApp = inAppSource(ua);
  if (inApp) return inApp;
  return derivePath(path) !== "/" ? "Direct · shared link" : "Direct · typed or bookmark";
}
