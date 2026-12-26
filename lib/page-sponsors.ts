import "server-only";

import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getEventHitsBetween } from "@/lib/data";
import { cleanSponsorDetails } from "@/lib/sponsor";
import {
  PAGE_SPONSOR_CLICK,
  PAGE_SPONSOR_VIEW,
  SPONSOR_PAGES,
  isAdLive,
  type PageSponsorAd,
  type SponsorPage, isFreeTest } from "@/lib/page-sponsor-terms";
import type { Database } from "@/lib/supabase/types";

/**
 * Storage and reporting for page sponsors (lib/page-sponsor-terms.ts). Rows
 * are added by the owner from /admin/placements after a one-off payment; the
 * page reads the live one through a short cache, and the buyer's report is
 * built from aggregate site_events counts over the paid dates.
 */

type Row = Database["public"]["Tables"]["page_sponsors"]["Row"];

const TAG = "page-sponsors";

export interface PageSponsor extends PageSponsorAd {
  page: SponsorPage;
  isActive: boolean;
  note: string | null;
  createdAt: string;
}

function toSponsor(r: Row): PageSponsor {
  return {
    id: r.id,
    page: r.page as SponsorPage,
    name: r.display_name,
    url: r.site_url,
    pitch: r.description,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    isActive: r.is_active,
    note: r.note,
    createdAt: r.created_at,
  };
}

/** Rows that are switched on and not yet over (the page checks the start itself). */
const readCurrent = unstable_cache(
  async (): Promise<PageSponsor[]> => {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("page_sponsors")
      .select("*")
      .eq("is_active", true)
      .gt("ends_at", new Date().toISOString())
      .order("starts_at");
    if (error) throw error;
    return (data ?? []).map(toSponsor);
  },
  ["page-sponsors-v1"],
  // An hour: admin changes clear it at once (TAG), and the row hides itself
  // outside its dates anyway, so a start or end shows within the page's own cache.
  { revalidate: 3600, tags: [TAG] },
);

/**
 * The sponsor for a page right now, plus any that start soon (so a page cached
 * just before a start time still shows it on time). The row itself decides
 * which one is live when it renders. Never throws: no sponsor is the fallback.
 */
export async function getPageSponsors(page: SponsorPage): Promise<PageSponsorAd[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const soon = Date.now() + 86_400_000;
    return (await readCurrent())
      .filter((s) => s.page === page && Date.parse(s.startsAt) < soon)
      .map(({ id, name, url, pitch, startsAt, endsAt }) => ({ id, name, url, pitch, startsAt, endsAt }));
  } catch (err) {
    console.error("[page-sponsors] read failed:", err);
    return [];
  }
}

/** Every page sponsor, newest first (admin). */
export async function listPageSponsors(): Promise<PageSponsor[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = createServiceClient();
  const { data, error } = await supabase.from("page_sponsors").select("*").order("starts_at", { ascending: false }).limit(50);
  if (error) {
    console.error("[page-sponsors] list failed:", error);
    return [];
  }
  return (data ?? []).map(toSponsor);
}

function refresh(page?: SponsorPage) {
  revalidateTag(TAG);
  if (page) revalidatePath(SPONSOR_PAGES[page].path);
  else for (const p of Object.values(SPONSOR_PAGES)) revalidatePath(p.path);
}

export type CreateResult = { ok: true } | { ok: false; error: string };

/** Add a page sponsor for [start, start + days). The admin action validates the gate. */
export async function createPageSponsor(input: {
  page: SponsorPage;
  url: string;
  name: string;
  pitch: string;
  start: string;
  days: number;
  note: string;
}): Promise<CreateResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase isn't configured." };
  const details = cleanSponsorDetails({ url: input.url, name: input.name, pitch: input.pitch });
  if (!details) return { ok: false, error: "Needs a valid link and a name of 2+ characters." };
  const startMs = input.start ? Date.parse(`${input.start}T00:00:00Z`) : Date.now();
  if (!Number.isFinite(startMs)) return { ok: false, error: "Start date isn't a date." };
  const days = Math.min(365, Math.max(1, Math.round(input.days) || 30));
  // An advertiser's own source tag (?ref=, utm_*) is kept: cleanSponsorDetails only drops the #fragment.
  const supabase = createServiceClient();
  const { error } = await supabase.from("page_sponsors").insert({
    page: input.page,
    display_name: details.name,
    site_url: details.url,
    description: details.pitch,
    starts_at: new Date(startMs).toISOString(),
    ends_at: new Date(startMs + days * 86_400_000).toISOString(),
    note: input.note.trim().slice(0, 200) || null,
  });
  if (error) return { ok: false, error: error.message };
  refresh(input.page);
  return { ok: true };
}

/** Change a running page sponsor's name, link or line. Its id, dates and counts stay as they are. */
export async function updatePageSponsor(
  id: string,
  input: { url: string; name: string; pitch: string },
): Promise<CreateResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Supabase isn't configured." };
  const details = cleanSponsorDetails(input);
  if (!details) return { ok: false, error: "Add a name (2+ characters) and a valid link." };
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("page_sponsors")
    .update({ display_name: details.name, site_url: details.url, description: details.pitch, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    console.error("[page-sponsors] update failed:", error);
    return { ok: false, error: "Couldn't save the change." };
  }
  refresh();
  return { ok: true };
}

/** End a page sponsor now (refund, mistake, or early finish). */
export async function endPageSponsor(id: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const supabase = createServiceClient();
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("page_sponsors")
    .update({ is_active: false, ends_at: now, updated_at: now })
    .eq("id", id);
  if (error) console.error("[page-sponsors] end failed:", error);
  refresh();
}

export interface PageSponsorReport {
  views: number;
  clicks: number;
  /** Clicks per 100 views, one decimal; null before any views. */
  ctr: number | null;
  fromDay: string;
  toDay: string;
  live: boolean;
}

const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Aggregate views and clicks over the sponsor's dates (to today while it runs). Bots excluded at write time. */
export async function pageSponsorReport(s: PageSponsor): Promise<PageSponsorReport> {
  const now = Date.now();
  const fromDay = dayOf(Date.parse(s.startsAt));
  const toDay = dayOf(Math.min(now, Date.parse(s.endsAt) - 1));
  const [views, clicks] = await Promise.all([
    getEventHitsBetween(PAGE_SPONSOR_VIEW, fromDay, toDay, s.id),
    getEventHitsBetween(PAGE_SPONSOR_CLICK, fromDay, toDay, s.id),
  ]);
  return {
    views,
    clicks,
    ctr: views > 0 ? Math.round((clicks / views) * 1000) / 10 : null,
    fromDay,
    toDay,
    live: s.isActive && isAdLive(s, now),
  };
}

/** The plain-text summary the owner sends the buyer: totals only. */
export function reportText(s: PageSponsor, r: PageSponsorReport): string {
  const where = SPONSOR_PAGES[s.page];
  return [
    `${s.name} on RealRank: ${where.name} (${where.path}), ${r.fromDay} to ${r.toDay}${r.live ? " (still running)" : ""}`,
    `Times your row was shown: ${r.views.toLocaleString("en-US")}`,
    `Clicks on your link: ${r.clicks.toLocaleString("en-US")}${r.ctr !== null ? ` (${r.ctr}% of views)` : ""}`,
    `Counts are totals only, with automated traffic (bots) left out. A view is counted once per page load, when at least half the row is on screen.`,
    ...(isFreeTest(s.note) ? ["This was a free test placement: nothing was paid."] : []),
  ].join("\n");
}
