import { NextRequest, NextResponse } from "next/server";
import { runComeback } from "@/lib/comeback";
import { comebackHtml } from "@/lib/comeback-html";
import { notifyAdmin } from "@/lib/admin-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Comeback emails (Vercel Cron, daily after the 06:00 refresh). Alerts go out
 * any day; the weekly owner and listing reports go out on Mondays. Sends
 * nothing until COMEBACK_EMAILS_ENABLED is "true" (see lib/comeback.ts). The
 * one-time listing check-ins go out daily in batches once
 * LISTING_CHECKIN_ENABLED is "true" too.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const report = await runComeback({ html: comebackHtml, opportunities: true });
  const sent = report.sent.owner_weekly + report.sent.owner_alert + report.sent.listing_weekly + report.sent.listing_checkin;
  if (sent > 0 || report.failed > 0 || report.capped > 0) {
    await notifyAdmin({
      kind: report.failed > 0 ? "warning" : "info",
      title: `Comeback emails: ${sent} sent${report.failed ? `, ${report.failed} failed` : ""}${report.capped ? `, ${report.capped} held by the daily cap` : ""}`,
      body: `Weekly reports: ${report.sent.owner_weekly} · rank alerts: ${report.sent.owner_alert} · listing reports: ${report.sent.listing_weekly} · listing check-ins: ${report.sent.listing_checkin} (${report.checkin.remaining} still due)${
        report.capped ? `\n${report.capped} held back by the daily bulk cap (${report.bulk.cap}); they stay due and go out tomorrow. Change the cap in the email controls.` : ""
      }`,
      link: "/admin/emails",
    });
  }
  // Drafts hold addresses and full text — counts only in the response.
  const { drafts, ...summary } = report;
  return NextResponse.json({ ok: true, ...summary, drafted: drafts.length });
}
