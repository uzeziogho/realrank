import { NextResponse } from "next/server";
import { getListedSites } from "@/lib/listed";
import { siteConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

/**
 * "Random project": any live directory listing, old or new, opened on its
 * listing page (context first; the visit on to the site is counted there).
 * Optionally within one category (?category=saas). Every listing has the same
 * chance, which is the point: it gives the ones far down the list a way in.
 */
export async function GET(req: Request) {
  const category = new URL(req.url).searchParams.get("category");
  const all = await getListedSites().catch(() => []);
  const pool = category ? all.filter((l) => l.category === category) : all;
  const pick = (pool.length ? pool : all)[Math.floor(Math.random() * Math.max(1, (pool.length ? pool : all).length))];
  const to = new URL(pick ? `/listed/${pick.host}` : "/listed", req.url || siteConfig.url);
  const res = NextResponse.redirect(to, 307);
  res.headers.set("cache-control", "no-store");
  res.headers.set("x-robots-tag", "noindex");
  return res;
}
