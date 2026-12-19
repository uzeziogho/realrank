"use client";

import { SPOTLIGHT_VISIT } from "@/lib/page-sponsor-terms";
import type { ReactNode } from "react";
import { track } from "@/lib/track";
import { withRef } from "@/lib/utils";

/** The places on RealRank an outbound click can come from. */
export type OutboundSurface =
  | "leaderboard"
  | "site_profile"
  | "listing_profile"
  | "listing_card"
  | "spotlight"
  | "related"
  | "blog"
  | "sticky_bar"
  | "best_pages"
  | "underdogs"
  | "launches"
  | "alternatives"
  | "stats_report"
  | "trending_week";

/**
 * Outbound link to a listed site, recorded first-party on click.
 *
 * The href points straight at the destination rather than through
 * /visit/<host>: a redirect hop strips a verified owner's dofollow link of its
 * SEO value — that link *is* the reward — and SEO crawlers flag the hop itself
 * as a 302 redirect / spam. Clarity's own "Outbound click" smart event only
 * fires on true cross-origin anchors, so it sees these clicks but can't be
 * queried per host. Two fire-and-forget beacons close the gap without touching
 * the href or its rel: `track()` for the feature-usage report, and /api/visit
 * for the per-host site_outbound_clicks counter the redirect used to write.
 */
export function VisitLink({
  href,
  host,
  rel,
  className,
  children,
  "aria-label": ariaLabel,
  tabIndex,
  "aria-hidden": ariaHidden,
  surface,
}: {
  href: string;
  host: string;
  rel: string;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  tabIndex?: number;
  "aria-hidden"?: boolean;
  /**
   * Where on RealRank the click happened (leaderboard, site_profile,
   * listing_card, listing_profile, spotlight…), counted as outbound_surface
   * so the dashboard shows which pages actually send visitors to sites.
   */
  surface: OutboundSurface;
}) {
  return (
    <a
      href={withRef(href)}
      target="_blank"
      rel={rel}
      className={className}
      aria-label={ariaLabel}
      tabIndex={tabIndex}
      aria-hidden={ariaHidden}
      onClick={() => recordVisit(host, surface)}
      // A middle-click opens the site in a new tab too, but fires no click event.
      onAuxClick={(e) => {
        if (e.button === 1) recordVisit(host, surface);
      }}
    >
      {children}
    </a>
  );
}

function recordVisit(host: string, surface: OutboundSurface): void {
  track("outbound_click", host);
  track("outbound_surface", surface);
  if (surface === "spotlight") track(SPOTLIGHT_VISIT, host);
  if (firstVisitToday(host)) countVisit(host);
}

/**
 * "Visits sent" counts people, not clicks: a visitor who clicks the same
 * site's Visit button three times in one sitting is one visit. Remembered per
 * browser tab session and UTC day. If storage is unavailable, count it.
 */
function firstVisitToday(host: string): boolean {
  try {
    const key = `rr-visit:${host}:${new Date().toISOString().slice(0, 10)}`;
    if (window.sessionStorage.getItem(key)) return false;
    window.sessionStorage.setItem(key, "1");
  } catch {
    /* private mode or blocked storage: count it */
  }
  return true;
}

/** Per-host visit count. Never throws, never blocks the navigation. */
function countVisit(host: string): void {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify({ host });
    // text/plain is a CORS-safelisted type, which every browser's sendBeacon
    // accepts; some versions refuse a Blob typed application/json. The route
    // parses the JSON body whatever the type says.
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function" &&
      navigator.sendBeacon("/api/visit", new Blob([body], { type: "text/plain;charset=UTF-8" }))
    ) {
      return;
    }
    // No sendBeacon, or the browser declined to queue it: send it normally.
    void fetch("/api/visit", {
      method: "POST",
      keepalive: true,
      headers: { "content-type": "application/json" },
      body,
    }).catch(() => {});
  } catch {
    /* analytics must never break a click */
  }
}
