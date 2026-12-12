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
 * scrolled up out of view; it never covers the top of the page.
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
    const io = new IntersectionObserver(
      ([entry]) => {
        // Show only once the top Visit button is above the viewport (scrolled past),
        // not when it is still below the fold on first load.
        const past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        setShow(past);
        if (past && !seen.current) {
          seen.current = true;
          track("sticky_visit_view", host);
        }
      },
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [sentinelId, host]);

  return (
    <div
      aria-hidden={!show}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur transition-transform duration-200 supports-[backdrop-filter]:bg-background/80",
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
