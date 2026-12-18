"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SiteFavicon } from "@/components/site-favicon";
import { ImpressionBeacon } from "@/components/impression-beacon";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { PAGE_SPONSOR_CLICK, PAGE_SPONSOR_VIEW, isAdLive, type PageSponsorAd } from "@/lib/page-sponsor-terms";

/**
 * One labelled "Sponsored" row bought for a single page (lib/page-sponsors.ts).
 * Counts a view when half of it is on screen and a click when its link is
 * used, both as aggregate events with bots dropped server-side, labelled by
 * the sponsor's id: the totals the buyer is sent, nothing about a person.
 * The link is rel="sponsored nofollow" and keeps the advertiser's own source tag.
 *
 * Picks the live ad on the client, so a page cached across a start or end time
 * still shows the right one (or none).
 */
export function PageSponsorRow({ ads, className }: { ads: PageSponsorAd[]; className?: string }) {
  const [ad, setAd] = useState<PageSponsorAd | null>(null);
  useEffect(() => {
    setAd(ads.find((a) => isAdLive(a)) ?? null);
  }, [ads]);
  if (!ad) return null;

  return (
    <aside
      aria-label="Sponsored"
      className={cn(
        "flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.04] px-4 py-3",
        className,
      )}
    >
      <ImpressionBeacon event={PAGE_SPONSOR_VIEW} label={ad.id} />
      <SiteFavicon url={ad.url} name={ad.name} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <a
            href={ad.url}
            target="_blank"
            rel="noopener nofollow sponsored"
            onClick={() => track(PAGE_SPONSOR_CLICK, ad.id)}
            className="break-words font-semibold text-foreground hover:underline"
          >
            {ad.name}
          </a>
          <Badge variant="sponsored" className="shrink-0">
            Sponsored
          </Badge>
        </div>
        {ad.pitch && <p className="mt-0.5 text-sm text-muted-foreground">{ad.pitch}</p>}
      </div>
      <a
        href={ad.url}
        target="_blank"
        rel="noopener nofollow sponsored"
        onClick={() => track(PAGE_SPONSOR_CLICK, ad.id)}
        aria-label={`Visit ${ad.name}`}
        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-500/40 px-3 py-1.5 text-sm font-medium text-amber-600 hover:bg-amber-500/10 dark:text-amber-400"
      >
        Visit <ArrowUpRight className="size-3.5" />
      </a>
    </aside>
  );
}
