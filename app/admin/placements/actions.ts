"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { activateSpotlight, normalizeHost, refreshListing } from "@/lib/listed";
import { createManualSponsorSlot, endSpotlightNow, updateSponsorSlot, type SlotPatch } from "@/lib/placements";
import { SPONSOR, cleanSponsorDetails } from "@/lib/sponsor";
import { markAllNotificationsRead } from "@/lib/admin-log";
import { createPageSponsor, endPageSponsor, updatePageSponsor } from "@/lib/page-sponsors";
import { isSponsorPage, FREE_TEST_NOTE } from "@/lib/page-sponsor-terms";

// Every action re-checks the admin gate: server actions are reachable on their
// own, not only through the page that renders their forms.

const done = () => revalidatePath("/admin/placements");
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function endSpotlightAction(fd: FormData) {
  await requireAdmin();
  const host = normalizeHost(str(fd, "host"));
  if (host) await endSpotlightNow(host);
  done();
}

/** Start or extend a Spotlight by hand (comped, or a payment that didn't come through). */
export async function grantSpotlightAction(fd: FormData) {
  await requireAdmin();
  const host = normalizeHost(str(fd, "host"));
  const days = Math.min(90, Math.max(1, Number(str(fd, "days")) || 7));
  const plan = str(fd, "plan") === "boost" ? "boost" : "spotlight";
  if (host) await activateSpotlight(host, `admin-${Date.now()}`, days, { customerEmail: str(fd, "email") || null, plan });
  done();
}

export async function setSlotStateAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const to = str(fd, "to");
  const patch: SlotPatch =
    to === "pause"
      ? { is_active: false, status: "paused" }
      : to === "resume"
        ? { is_active: true, status: "active" }
        : to === "end"
          ? { is_active: false, status: "ended", ends_at: new Date().toISOString() }
          : {};
  if (id && Object.keys(patch).length) await updateSponsorSlot(id, patch);
  done();
}

/** Edit a slot's ad and timing; also how a "needs details" / "waitlist" slot goes live. */
export async function saveSlotAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const details = cleanSponsorDetails({ url: str(fd, "url"), name: str(fd, "name"), pitch: str(fd, "pitch") });
  const position = Number(str(fd, "position"));
  const endsAt = str(fd, "ends_at");
  if (!id || !details) return;
  const patch: SlotPatch = {
    display_name: details.name,
    site_url: details.url,
    description: details.pitch,
    position_after_rank: SPONSOR.positions.includes(position) ? position : SPONSOR.positions[0],
  };
  if (endsAt && Number.isFinite(Date.parse(endsAt))) patch.ends_at = new Date(endsAt).toISOString();
  if (fd.get("go_live") === "on") Object.assign(patch, { is_active: true, status: "active" });
  await updateSponsorSlot(id, patch);
  done();
}

export async function createSlotAction(fd: FormData) {
  await requireAdmin();
  const details = cleanSponsorDetails({ url: str(fd, "url"), name: str(fd, "name"), pitch: str(fd, "pitch") });
  const position = Number(str(fd, "position"));
  const endsAt = Date.parse(str(fd, "ends_at"));
  if (!details || !Number.isFinite(endsAt)) return;
  await createManualSponsorSlot({
    display_name: details.name,
    site_url: details.url,
    description: details.pitch,
    position_after_rank: SPONSOR.positions.includes(position) ? position : SPONSOR.positions[0],
    ends_at: new Date(endsAt).toISOString(),
  });
  done();
}

export async function markNotificationsReadAction() {
  await requireAdmin();
  await markAllNotificationsRead();
  revalidatePath("/admin/placements");
  revalidatePath("/dashboard");
}

/** Add a page sponsor (sold by hand: one-off payment, fixed dates). */
export async function createPageSponsorAction(fd: FormData) {
  await requireAdmin();
  const page = str(fd, "page");
  if (!isSponsorPage(page)) return;
  const result = await createPageSponsor({
    page,
    url: str(fd, "url"),
    name: str(fd, "name"),
    pitch: str(fd, "pitch"),
    start: str(fd, "start"),
    days: Number(str(fd, "days")),
    note: fd.get("free_test") === "on" ? [FREE_TEST_NOTE, str(fd, "note")].filter(Boolean).join(" · ") : str(fd, "note"),
  });
  if (!result.ok) console.error("[admin] page sponsor not created:", result.error);
  done();
}

/** After editing a listing directly in Supabase: show the change now instead of within a day. */
export async function refreshListingAction(fd: FormData) {
  await requireAdmin();
  const host = normalizeHost(str(fd, "host"));
  if (host) refreshListing(host, { directory: true });
  done();
}

export async function updatePageSponsorAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  if (!id) return;
  const result = await updatePageSponsor(id, { url: str(fd, "url"), name: str(fd, "name"), pitch: str(fd, "pitch") });
  if (!result.ok) console.error("[admin] page sponsor not updated:", result.error);
  done();
}

export async function endPageSponsorAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  if (id) await endPageSponsor(id);
  done();
}
