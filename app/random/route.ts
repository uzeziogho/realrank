import { NextResponse } from "next/server";
import { getLeaderboardData } from "@/lib/data";
import { siteSlug } from "@/lib/site";
import { siteConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

/**
 * "Show me a rising site": a random verified site that's growing right now,
 * opened on its RealRank profile (context first, and the visit on to the site
 * is counted there). Picks from beyond the top few, so clicks spread past the
 * names everyone already sees on the homepage.
 */
const SKIP_TOP = 3;
const POOL = 40;

export async function GET(req: Request) {
  const board = await getLeaderboardData("momentum").catch(() => null);
  const rising = (board?.organic ?? []).filter((s) => !s.pending && s.growthRate > 0);
  const pool = rising.length > SKIP_TOP + 3 ? rising.slice(SKIP_TOP, SKIP_TOP + POOL) : rising;
  const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  // Same origin as the request, so preview deployments stay on themselves.
  const to = new URL(pick ? `/site/${siteSlug(pick.siteUrl)}` : "/leaderboard", req.url || siteConfig.url);
  const res = NextResponse.redirect(to, 307);
  res.headers.set("cache-control", "no-store");
  res.headers.set("x-robots-tag", "noindex");
  return res;
}
