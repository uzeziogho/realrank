/**
 * What the directory doesn't list: adult content and gambling. Checked when a
 * project is listed or edited (a clear refusal, not a silent discard, so a
 * genuine maker who trips it knows why), and again before a project is shown
 * in the prominent spots (lib/showcase.ts), for anything listed before the rule.
 *
 * Deliberately narrow phrases, not single loose words: "poker" would catch
 * planning-poker tools, "slots" booking tools, "adult" adult-education sites.
 */

export type RestrictedKind = "adult" | "gambling";

const ADULT = [
  /\bporn\w*/i,
  /\bxxx\b/i,
  /\bnsfw\b/i,
  /\bhentai\b/i,
  /\bonlyfans\b/i,
  /\bchaturbate\b/i,
  /\bxvideos\b/i,
  /\bsex ?(chat|cam|cams|video|videos|site|sites|doll|dolls|toy|toys)\b/i,
  /\b(nude|nudes|naked) (photo|photos|pics|images|generator|ai)\b/i,
  /\bundress(ing)? (ai|app|tool)\b/i,
  /\bescort (girls?|agency|agencies|service|services|directory)\b/i,
  /\bcam ?girls?\b/i,
  /\berotic\b/i,
  /\bai (girlfriend|gf) (nsfw|uncensored)\b/i,
];

const GAMBLING = [
  /\bcasinos?\b/i,
  /\bgambl(e|ing|er)\b/i,
  /\bsports ?betting\b/i,
  /\bonline betting\b/i,
  /\bbetting (tips|odds|site|sites|app)\b/i,
  /\bsportsbooks?\b/i,
  /\bbookmakers?\b/i,
  /\bbaccarat\b/i,
  /\broulette\b/i,
  /\bslot (machine|machines|games?)\b/i,
  /\bonline slots\b/i,
  /\bdeposit bonus\b/i,
  /\bfree spins\b/i,
  /\bjackpots?\b/i,
];

/** Host words that only these kinds of sites use (checked on the domain's own labels). */
const ADULT_HOST = /porn|xxx|hentai|nsfw/i;
const GAMBLING_HOST = /casino|gambl|sportsbook/i;

export function restrictedContent(input: {
  host?: string | null;
  displayName?: string | null;
  tagline?: string | null;
  description?: string | null;
}): RestrictedKind | null {
  const host = (input.host ?? "").toLowerCase();
  if (ADULT_HOST.test(host)) return "adult";
  if (GAMBLING_HOST.test(host)) return "gambling";
  const text = [input.displayName, input.tagline, input.description].filter(Boolean).join(" \n ");
  if (!text) return null;
  if (ADULT.some((r) => r.test(text))) return "adult";
  if (GAMBLING.some((r) => r.test(text))) return "gambling";
  return null;
}

export const RESTRICTED_MESSAGE =
  "RealRank doesn't list adult or gambling sites. If this is a mistake, contact support and we'll take a look.";
