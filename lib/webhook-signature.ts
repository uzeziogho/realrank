import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Standard Webhooks signature check, shared by every incoming webhook (Dodo
 * Payments, and Resend via Svix, which use the same scheme under different
 * header names): HMAC-SHA256 over `${id}.${timestamp}.${rawBody}`, keyed with
 * the base64 secret after its `whsec_` prefix, sent as space-separated
 * `v1,<base64>` entries. Verify the raw body before parsing it — re-serialising
 * parsed JSON can change the bytes and break the check.
 */
export function verifyStandardWebhook(secret: string, id: string, timestamp: string, body: string, header: string): boolean {
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = Buffer.from(createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64"));
  for (const part of header.split(" ")) {
    const [version, sig] = part.split(",");
    if (version !== "v1" || !sig) continue;
    const given = Buffer.from(sig);
    if (given.length === expected.length && timingSafeEqual(given, expected)) return true;
  }
  return false;
}

/** Deliveries older (or newer) than this are refused, so a captured request can't be replayed later. */
export const WEBHOOK_TOLERANCE_SECONDS = 5 * 60;

export function isFreshTimestamp(timestamp: string, now = Date.now()): boolean {
  const ts = Number(timestamp);
  return Number.isFinite(ts) && Math.abs(now / 1000 - ts) <= WEBHOOK_TOLERANCE_SECONDS;
}
