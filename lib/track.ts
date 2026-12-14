/**
 * Fire-and-forget product-analytics event (Umami-style). Records a named
 * feature-usage event against the first-party /api/event beacon. Aggregate and
 * privacy-safe — no PII. Never throws, never blocks the UI.
 *
 *   track("report_card");
 *   track("connect_click", "home");
 *
 * Goals (the actions that lead to money: a listing, a signup, a checkout) are
 * also counted against the visit's source, so the dashboard can show which
 * sources convert, revenue-first. The source is a label like "saashub.com",
 * remembered for the tab's session; nothing identifies a person.
 */

const SOURCE_KEY = "rr_src";

/** The events counted as goals per source. */
export const GOAL_EVENTS = new Set([
  "listing_created",
  "signup",
  "connect_click",
  "spotlight_checkout_click",
  "boost_checkout_click",
  "sponsor_checkout_click",
]);

/** Remember this tab's visit source (set by the page-view beacon). */
export function rememberSessionSource(source: string): void {
  try {
    window.sessionStorage.setItem(SOURCE_KEY, source.slice(0, 64));
  } catch {
    /* storage blocked — goals then count as "unknown" */
  }
}

/** This tab's visit source, or "unknown". */
export function sessionSource(): string {
  try {
    return window.sessionStorage.getItem(SOURCE_KEY) || "unknown";
  } catch {
    return "unknown";
  }
}

function send(event: string, label: string): void {
  const body = JSON.stringify({ event, label });
  // text/plain is CORS-safelisted, so every browser's sendBeacon accepts it
  // (some versions refuse application/json); /api/event parses the JSON anyway.
  // If the browser declines to queue the beacon, fall back to fetch.
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.sendBeacon === "function" &&
    navigator.sendBeacon("/api/event", new Blob([body], { type: "text/plain;charset=UTF-8" }))
  ) {
    return;
  }
  void fetch("/api/event", {
    method: "POST",
    keepalive: true,
    headers: { "content-type": "application/json" },
    body,
  }).catch(() => {});
}

export function track(event: string, label?: string): void {
  if (typeof window === "undefined") return;
  try {
    send(event, label ?? "");
    if (GOAL_EVENTS.has(event)) send(`goal:${event}`, sessionSource());
  } catch {
    /* analytics must never break the page */
  }
}

/**
 * A payment link carrying this visit's source as checkout metadata, so the
 * payment webhook can credit the revenue to it. Only RealRank's own checkout
 * links (they carry metadata_kind) are touched; anything else is returned as is.
 */
export function withSourceMeta(href: string): string {
  if (typeof window === "undefined" || !/[?&]metadata_kind=/.test(href)) return href;
  try {
    const u = new URL(href);
    u.searchParams.set("metadata_source", sessionSource());
    return u.toString();
  } catch {
    return href;
  }
}
