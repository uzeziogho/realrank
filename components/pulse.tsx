"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { deriveSource, isExternalReferrer } from "@/lib/traffic-source";
import { rememberSessionSource, sessionSource } from "@/lib/track";

/**
 * Fires the first-party traffic beacon on each page view (initial load and
 * client-side navigations). Fire-and-forget; failures are swallowed so
 * analytics can never affect the page. The server decides new visitor/session
 * from cookies (see /api/pulse).
 */
export function Pulse() {
  const pathname = usePathname();

  useEffect(() => {
    const controller = new AbortController();
    // Send the page path, referrer, and utm_source so the server can attribute
    // the visit (source / landing page / country / device). No PII.
    let payload = "{}";
    try {
      // Remember where this visit came from (same rules as the server), so
      // goals and payments later in the visit are credited to that source. A
      // new campaign link or an arrival from another site starts a new source.
      const utm = new URLSearchParams(window.location.search).get("utm_source") || "";
      if (utm || isExternalReferrer(document.referrer) || sessionSource() === "unknown") {
        rememberSessionSource(deriveSource(utm, document.referrer, navigator.userAgent, window.location.pathname));
      }
      payload = JSON.stringify({
        path: window.location.pathname,
        ref: document.referrer || "",
        src: new URLSearchParams(window.location.search).get("utm_source") || "",
        // Headless automation (Playwright, Puppeteer, Selenium) sets this and
        // otherwise sends an ordinary-looking user agent, so the server's UA
        // check never catches it. Reported rather than used to suppress the
        // beacon, so the hit gets classified and counted as a bot instead of
        // disappearing from the numbers entirely.
        wd: typeof navigator !== "undefined" && navigator.webdriver === true,
      });
    } catch {
      /* fall back to empty body */
    }
    fetch("/api/pulse", {
      method: "POST",
      credentials: "same-origin",
      keepalive: true,
      headers: { "content-type": "application/json" },
      body: payload,
      signal: controller.signal,
    }).catch(() => {
      /* ignore — never break the page */
    });
    return () => controller.abort();
  }, [pathname]);

  return null;
}
