"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/track";

/**
 * Counts one view of what it sits in, once per page load: when at least half
 * of its parent element is on screen (or straight away with `onMount`). Feeds
 * the honest reach numbers buyers see, such as how often the Spotlight lane was
 * seen and how often a spotlighted listing was shown. Aggregate counts only
 * (site_events), bots excluded server-side. Renders nothing visible.
 */
export function ImpressionBeacon({ event, label, onMount = false }: { event: string; label?: string; onMount?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (onMount) {
      track(event, label);
      return;
    }
    const target = ref.current?.parentElement;
    if (!target || typeof IntersectionObserver === "undefined") return;
    let done = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (done || !entries.some((e) => e.isIntersecting)) return;
        done = true;
        track(event, label);
        io.disconnect();
      },
      { threshold: 0.5 },
    );
    io.observe(target);
    return () => io.disconnect();
  }, [event, label, onMount]);
  return <span ref={ref} hidden aria-hidden />;
}
