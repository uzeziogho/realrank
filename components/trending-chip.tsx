"use client";

import Link from "next/link";
import { Flame } from "lucide-react";
import { track } from "@/lib/track";

/**
 * "#3 trending last week" on a project's page, while it's in last week's top
 * 10, with a one-click post for the maker. Makers sharing their own placement
 * is how the Monday post spreads: we can't tag them, but they can share it.
 */
export function TrendingChip({ rank, name, url, week }: { rank: number; name: string; url: string; week: string }) {
  const text = `${name} was #${rank} trending on RealRank last week (${week}) 🔥`;
  const intent = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  return (
    <span className="inline-flex items-center overflow-hidden rounded-full border border-amber-500/40 bg-amber-500/[0.08] text-sm font-medium">
      <Link href="/listed/trending" className="inline-flex items-center gap-1.5 px-3 py-1 text-amber-700 hover:bg-amber-500/10 dark:text-amber-400">
        <Flame className="size-3.5" aria-hidden /> #{rank} trending last week
      </Link>
      <a
        href={intent}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("share_click", "trending")}
        className="border-l border-amber-500/40 px-3 py-1 text-amber-700 hover:bg-amber-500/10 dark:text-amber-400"
      >
        Share
      </a>
    </span>
  );
}
