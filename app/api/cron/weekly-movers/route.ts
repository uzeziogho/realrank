import { NextRequest, NextResponse } from "next/server";
import { buildMoversDigest } from "@/lib/digest";
import { sendDigestEmails } from "@/lib/digest-email";
import { buildTrendingPost } from "@/lib/weekly-trending";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Weekly Movers auto-post (Vercel Cron, Mondays).
 *
 * Composes the week's verified climbers/newcomers into a post-ready digest and,
 * when WEEKLY_DIGEST_WEBHOOK_URL is set, POSTs it there — point that at a
 * Zapier/Make/Buffer/Slack inbound webhook to fan it out to X, LinkedIn, etc.
 * The webhook is optional: with none set the route just returns the digest, so
 * it never fails and the same copy is always available on /movers.
 *
 * It also emails the digest to the list — but only once DIGEST_EMAIL_ENABLED,
 * RESEND_API_KEY and DIGEST_FROM are all set (see lib/digest-email.ts). Until
 * then this reports what it would have done and sends nothing, because mail is
 * the one side effect here that can't be undone.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const digest = await buildMoversDigest(5);

  let posted = false;
  let webhookStatus: number | null = null;
  const webhook = process.env.WEEKLY_DIGEST_WEBHOOK_URL?.trim();
  // Skip a quiet week entirely so we never post "nothing happened".
  if (webhook && !digest.empty) {
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: digest.text,
          url: digest.url,
          weekOf: digest.weekOf,
          climbers: digest.climbers,
          newcomers: digest.newcomers,
        }),
        signal: AbortSignal.timeout(10000),
      });
      webhookStatus = res.status;
      posted = res.ok;
    } catch {
      // Never fail the cron on a webhook error; the digest is still returned.
    }
  }

  // The directory's Monday post: last week's trending projects. Its own
  // webhook (TRENDING_POST_WEBHOOK_URL), so it can go to X while the movers
  // digest goes elsewhere. Optional; with none set the owner posts it from
  // Analytics. Skipped when nothing was visited last week.
  const trending = await postTrending();

  // Mail after the webhook: a send takes a request per recipient, and the
  // webhook post shouldn't wait behind it. Never throws (see sendDigestEmails).
  const email = await sendDigestEmails(digest);

  return NextResponse.json({
    ok: true,
    posted,
    webhookConfigured: Boolean(webhook),
    webhookStatus,
    skippedQuietWeek: digest.empty,
    weekOf: digest.weekOf,
    text: digest.text,
    trending,
    email,
  });
}

async function postTrending() {
  const webhook = process.env.TRENDING_POST_WEBHOOK_URL?.trim();
  try {
    const post = await buildTrendingPost();
    if (!webhook || post.empty) return { configured: Boolean(webhook), posted: false, skippedQuietWeek: post.empty, text: post.short };
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text: post.short,
        long: post.long,
        url: post.url,
        week: { from: post.week.from, to: post.week.to },
        projects: post.week.items.map((i) => ({ rank: i.rank, name: i.listing.displayName, host: i.listing.host })),
      }),
      signal: AbortSignal.timeout(10000),
    });
    return { configured: true, posted: res.ok, status: res.status, text: post.short };
  } catch (err) {
    console.error("[cron] trending post failed:", err);
    return { configured: Boolean(webhook), posted: false };
  }
}
