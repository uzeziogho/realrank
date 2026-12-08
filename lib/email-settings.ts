import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * Email controls the owner sets on /admin/emails (stored in app_settings,
 * key "email"), combined with the Vercel environment variables, which stay a
 * hard override: the panel can switch an email off, or back on, but never on
 * while its env var has it off; and EMAIL_PAUSED=true in Vercel pauses
 * everything whatever the panel says.
 */

export interface SavedEmailSettings {
  /** Pause every email. */
  paused?: boolean;
  /** Weekly owner reports, rank alerts, weekly listing visit reports. */
  comeback?: boolean;
  /** The one-time listing check-ins. */
  checkins?: boolean;
  /** The weekly movers digest. */
  digest?: boolean;
  /** Check-ins sent per day. */
  checkinDaily?: number;
  /** Bulk emails sent per day at most (receipts and confirmations aren't counted or capped). */
  bulkDailyCap?: number;
}

export const DEFAULT_CHECKIN_DAILY = 50;
/** Leaves room for receipts and confirmations on a ~100-a-day plan. */
export const DEFAULT_BULK_DAILY_CAP = 80;

const KEY = "email";
const TTL_MS = 15_000;
let cache: { at: number; value: SavedEmailSettings; available: boolean } | null = null;

/** The saved controls (empty when none saved yet, or the table isn't there). Cached for 15 s per instance. */
export async function getSavedEmailSettings(): Promise<{ value: SavedEmailSettings; available: boolean }> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache;
  if (!isSupabaseConfigured()) return { value: {}, available: false };
  try {
    const { data, error } = await createServiceClient().from("app_settings").select("value").eq("key", KEY).maybeSingle();
    if (error) throw error;
    cache = { at: Date.now(), value: (data?.value as SavedEmailSettings) ?? {}, available: true };
    return cache;
  } catch (err) {
    // Table missing (migration not run) or a read error: env vars alone decide.
    console.error("[email-settings] read failed:", err);
    return { value: {}, available: false };
  }
}

export async function saveEmailSettings(patch: SavedEmailSettings): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  cache = null; // read the latest before merging
  const current = (await getSavedEmailSettings()).value;
  const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) as SavedEmailSettings;
  const value = { ...current, ...defined };
  const { error } = await createServiceClient()
    .from("app_settings")
    .upsert({ key: KEY, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) {
    console.error("[email-settings] save failed:", error);
    return false;
  }
  cache = { at: Date.now(), value, available: true };
  return true;
}

const envOn = (k: string) => process.env[k]?.trim() === "true";
const clamp = (n: unknown, lo: number, hi: number, fallback: number) => {
  const x = Math.round(Number(n));
  return Number.isFinite(x) && x >= lo ? Math.min(hi, x) : fallback;
};

export interface EmailSwitch {
  on: boolean;
  /** Turned off in Vercel: the panel can't switch it on. */
  lockedOff: boolean;
  /** The panel's own choice (true unless switched off there). */
  saved: boolean;
}

export interface EmailControls {
  available: boolean;
  /** EMAIL_PAUSED=true in Vercel: everything is paused, whatever the panel says. */
  pausedInVercel: boolean;
  /** The panel's own "Pause all email" choice. */
  pausedSaved: boolean;
  /** In force: paused in Vercel or in the panel. */
  paused: boolean;
  comeback: EmailSwitch;
  checkins: EmailSwitch;
  digest: EmailSwitch;
  checkinDaily: number;
  bulkDailyCap: number;
}

function sw(envKey: string, saved: boolean | undefined): EmailSwitch {
  const lockedOff = !envOn(envKey);
  const s = saved !== false;
  return { on: !lockedOff && s, lockedOff, saved: s };
}

/** What's actually in force: the Vercel env vars combined with the panel. */
export async function getEmailControls(): Promise<EmailControls> {
  const { value, available } = await getSavedEmailSettings();
  const pausedInVercel = envOn("EMAIL_PAUSED");
  return {
    available,
    pausedInVercel,
    pausedSaved: value.paused === true,
    paused: pausedInVercel || value.paused === true,
    comeback: sw("COMEBACK_EMAILS_ENABLED", value.comeback),
    checkins: sw("LISTING_CHECKIN_ENABLED", value.checkins),
    digest: sw("DIGEST_EMAIL_ENABLED", value.digest),
    checkinDaily: clamp(value.checkinDaily ?? process.env.LISTING_CHECKIN_DAILY, 1, 500, DEFAULT_CHECKIN_DAILY),
    bulkDailyCap: clamp(value.bulkDailyCap, 1, 100_000, DEFAULT_BULK_DAILY_CAP),
  };
}

/** Bulk emails logged since midnight UTC (every comeback email is logged in email_log). */
export async function bulkSentToday(now = new Date()): Promise<number> {
  if (!isSupabaseConfigured()) return 0;
  try {
    const midnight = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
    const { count, error } = await createServiceClient()
      .from("email_log")
      .select("id", { count: "exact", head: true })
      .gte("sent_at", midnight);
    if (error) throw error;
    return count ?? 0;
  } catch (err) {
    console.error("[email-settings] sent-today count failed:", err);
    return 0;
  }
}
