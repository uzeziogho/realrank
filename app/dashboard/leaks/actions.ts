"use server";

import { getOptionalUser } from "@/lib/auth";
import { listUserProperties } from "@/lib/gsc-server";
import { getSearchLeaks } from "@/lib/leaks";
import { getTitleRewrite, type TitleRewrite } from "@/lib/title-rewrites";

export type SuggestResult = { ok: true; rewrite: TitleRewrite } | { ok: false; error: string };

/**
 * AI title and description suggestions for one under-clicked search.
 * The numbers come from the owner's own Search Console on the server, never
 * from the browser, and only searches on the click-through leaks list qualify.
 */
export async function suggestTitles(property: string, query: string): Promise<SuggestResult> {
  const user = await getOptionalUser();
  if (!user) return { ok: false, error: "Sign in again to get suggestions." };
  if (typeof property !== "string" || typeof query !== "string" || query.length > 300) {
    return { ok: false, error: "Something went wrong. Refresh and try again." };
  }
  const properties = await listUserProperties(user.id);
  if (!properties.includes(property)) return { ok: false, error: "That Search Console property isn't on your account." };

  const leaks = await getSearchLeaks(user.id, property);
  const row = leaks?.ctrLeaks.find((r) => r.key === query);
  if (!row) return { ok: false, error: "This search is no longer under-clicked. Refresh the page." };

  const rewrite = await getTitleRewrite(user.id, property, {
    query: row.key,
    position: row.position,
    impressions: row.impressions,
    ctr: row.ctr,
    expectedCtr: row.expectedCtr,
  });
  if (!rewrite) return { ok: false, error: "Couldn't write suggestions for this one right now. Try again later." };
  return { ok: true, rewrite };
}
