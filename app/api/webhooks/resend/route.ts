import { NextResponse } from "next/server";
import { verifyStandardWebhook, isFreshTimestamp } from "@/lib/webhook-signature";
import { unsubscribe } from "@/lib/digest-email";
import { notifyAdmin } from "@/lib/admin-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Resend webhook: bounces and spam complaints. Mailing an address that hard-
 * bounces or complains is what gets a sender blocked, so each one is added to
 * email_unsubscribes (source "bounce" / "complaint"), which every bulk email
 * already respects, and lib/email.ts refuses to send anything at all to it.
 * Soft (transient) bounces are left alone: the mailbox may simply be full.
 *
 * Resend signs with Svix, which uses the Standard Webhooks scheme under
 * svix-id / svix-timestamp / svix-signature headers. Secret: RESEND_WEBHOOK_SECRET
 * (the whsec_… signing secret shown on the webhook in Resend).
 */

interface ResendEvent {
  type?: string;
  data?: {
    to?: string | string[];
    /** Resend's bounce details; `type` is e.g. "Permanent" or "Transient". */
    bounce?: { type?: string; subType?: string; message?: string } | null;
  };
}

const recipients = (to: string | string[] | undefined): string[] =>
  (Array.isArray(to) ? to : to ? [to] : [])
    .map((e) => e.trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));

export async function POST(req: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!secret) {
    console.error("[resend] RESEND_WEBHOOK_SECRET is not set — refusing webhook.");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const id = req.headers.get("svix-id");
  const timestamp = req.headers.get("svix-timestamp");
  const signature = req.headers.get("svix-signature");
  const body = await req.text();
  if (!id || !timestamp || !signature) {
    return NextResponse.json({ error: "Missing signature headers" }, { status: 401 });
  }
  if (!isFreshTimestamp(timestamp)) {
    return NextResponse.json({ error: "Stale or invalid timestamp" }, { status: 401 });
  }
  if (!verifyStandardWebhook(secret, id, timestamp, body, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: ResendEvent;
  try {
    event = JSON.parse(body) as ResendEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const type = event.type ?? "";
  const to = recipients(event.data?.to);
  let reason: "bounce" | "complaint" | null = null;
  if (type === "email.complained") reason = "complaint";
  else if (type === "email.bounced") {
    // Only a permanent (hard) bounce suppresses. An unknown type is treated as
    // permanent: one missed email beats repeatedly mailing a dead address.
    const kind = (event.data?.bounce?.type ?? "").toLowerCase();
    if (kind !== "transient") reason = "bounce";
  }
  if (!reason || to.length === 0) return NextResponse.json({ ok: true, ignored: true });

  let suppressed = 0;
  for (const email of to) if (await unsubscribe(email, reason)) suppressed += 1;
  if (suppressed !== to.length) {
    // The database write failed: a 5xx makes Resend retry the delivery.
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  if (reason === "complaint") {
    // Rare and worth knowing about: someone marked a RealRank email as spam.
    await notifyAdmin({
      kind: "warning",
      title: `Spam complaint: ${to.join(", ")}`,
      body: "Someone marked a RealRank email as spam. Their address is now suppressed from all email. If complaints keep coming, look at which email it was and how often it goes out.",
      link: "/admin/emails",
    });
  }
  return NextResponse.json({ ok: true, suppressed, reason });
}
