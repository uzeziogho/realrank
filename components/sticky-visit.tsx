"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { VisitLink } from "@/components/visit-link";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";

/**
 * A slim bar pinned to the bottom of a listing or site page once the visitor
 * has scrolled past the page's own Visit button, so the way to the site is
 * always one tap away, plus (on listing pages) the next project in the same
 * category, so browsing never dead-ends.
 *
 * Wrap the page's top Visit button area in the `sentinel` element (any
 * element with the given id). The bar shows only after that element has
 * scrolled up out of view; it never covers the top of the page. It sits below
 * the header and the mobile menu (z-40), so an open menu always covers it.
 */
export function StickyVisit({
  sentinelId,
  href,
  host,
  rel,
  name,
  next,
}: {
  sentinelId: string;
  href: string;
  host: string;
  rel: string;
  name: string;
  next?: { href: string; name: string } | null;
}) {
  const [show, setShow] = useState(false);
  const seen = useRef(false);

  useEffect(() => {
    const el = document.getElementById(sentinelId);
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Owner and sign-up panels (marked data-sticky-hide) must never sit under
    // the bar: while any of them is on screen, the bar steps aside.
    const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-sticky-hide]"));
    let past = false;
    const onScreen = new Set<Element>();
    const update = () => {
      const visible = past && onScreen.size === 0;
      setShow(visible);
      if (visible && !seen.current) {
        seen.current = true;
        track("sticky_visit_view", host);
      }
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === el) {
            // Only once the top Visit button is above the viewport (scrolled past),
            // not while it is still below the fold on first load.
            past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
          } else if (entry.isIntersecting) onScreen.add(entry.target);
          else onScreen.delete(entry.target);
        }
        update();
      },
      { threshold: 0 },
    );
    io.observe(el);
    panels.forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, [sentinelId, host]);

  // While the bar shows, anything the browser scrolls to (a focused field, an
  // in-page link) stops above it instead of underneath.
  useEffect(() => {
    if (!show) return;
    const root = document.documentElement;
    const before = root.style.scrollPaddingBottom;
    root.style.scrollPaddingBottom = "4.5rem";
    return () => {
      root.style.scrollPaddingBottom = before;
    };
  }, [show]);

  return (
    <div
      aria-hidden={!show}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur transition-transform duration-200 supports-[backdrop-filter]:bg-background/80",
        show ? "translate-y-0" : "pointer-events-none translate-y-full",
      )}
    >
      <div className="container flex max-w-5xl items-center gap-3 py-2.5">
        <p className="min-w-0 flex-1 truncate text-sm">
          <span className="font-medium">{name}</span>
          <span className="hidden text-muted-foreground sm:inline"> · {host}</span>
        </p>
        {next && (
          <Link
            href={next.href}
            tabIndex={show ? undefined : -1}
            onClick={() => track("next_project_click", host)}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0")}
            title={`Next: ${next.name}`}
            aria-label={`Next project: ${next.name}`}
          >
            Next <ArrowRight className="size-4" />
          </Link>
        )}
        <VisitLink
          href={href}
          host={host}
          rel={rel}
          surface="sticky_bar"
          tabIndex={show ? undefined : -1}
          className={cn(buttonVariants({ size: "sm" }), "shrink-0")}
        >
          Visit <ArrowUpRight className="size-4" />
        </VisitLink>
      </div>
    </div>
  );
}
