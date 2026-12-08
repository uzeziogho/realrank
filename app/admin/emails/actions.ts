"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { saveEmailSettings } from "@/lib/email-settings";

/** Save the email controls on /admin/emails (owner only). Takes effect on the next send, no redeploy. */
export async function saveEmailControlsAction(fd: FormData) {
  await requireAdmin("/admin/emails");
  const num = (key: string, lo: number, hi: number) => {
    const n = Math.round(Number(fd.get(key)));
    return Number.isFinite(n) && n >= lo ? Math.min(hi, n) : undefined;
  };
  await saveEmailSettings({
    paused: fd.get("paused") === "on",
    comeback: fd.get("comeback") === "on",
    checkins: fd.get("checkins") === "on",
    digest: fd.get("digest") === "on",
    checkinDaily: num("checkinDaily", 1, 500),
    bulkDailyCap: num("bulkDailyCap", 1, 100_000),
  });
  revalidatePath("/admin/emails");
}
