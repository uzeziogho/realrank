import { hostname } from "@/lib/utils";
import type { RankedSite } from "@/lib/types";

/** A site's place on the verified momentum board, for directory cards and listing pages. */
export interface Standing {
  rank: number;
  /** Last 7 days vs the prior 21 (daily rate), e.g. 0.38 = +38%. */
  growthRate: number;
}

/** host → standing, for every ranked (not pending) row on the board. */
export function standingsByHost(organic: RankedSite[] | null | undefined): Map<string, Standing> {
  const map = new Map<string, Standing>();
  for (const r of organic ?? []) {
    if (r.pending || r.rank <= 0) continue;
    const host = hostname(r.siteUrl).toLowerCase();
    if (host && !map.has(host)) map.set(host, { rank: r.rank, growthRate: r.growthRate });
  }
  return map;
}

/** "+38%", "−12%", "0%" */
export function formatGrowth(rate: number): string {
  const pct = Math.round(rate * 100);
  if (pct > 0) return `+${pct}%`;
  if (pct < 0) return `−${Math.abs(pct)}%`;
  return "0%";
}
