# RealRank: how the project evolved, and why

What we built, in order, and the reason behind each change. Built from the full
git history (first commit 2026-08-24) and the decisions made along the way.
For what each product *is*, see [PRODUCTS.md](../PRODUCTS.md). For whether a
change moved its number, see the Impact page (`/dashboard/impact`), fed by
[`lib/impact-ships.ts`](../lib/impact-ships.ts).

**How to keep this current:** every change that ships gets a line in the
[Change log](#change-log) at the bottom: date, what, why. If it's meant to
move a goal (money, listings, visits sent, search, email), it also gets a line
in `lib/impact-ships.ts` so the Impact page can judge it.

---

## The idea in one paragraph

A public leaderboard of websites ranked by **verified Google Search Console
clicks**, not votes, payments or third-party estimates. Ranked by *momentum*
(this week vs the weeks before), so a small site that's growing can beat a
giant. It launched into the late-2026 ".lol pay-to-rank" craze as the honest
counterpoint, then repositioned around proof of real traffic in a web full of
AI-built sites. Around that core sit a free project directory (the front
door), owner tools (the reason to stay), SEO content (acquisition) and paid
placements (revenue).

---

## Phase 1: Foundation (Aug 24 – Aug 31)

**Goal: a ranking that can't be faked, live and shareable.**

| Date | Change | Why |
|---|---|---|
| Aug 24 | Scaffolded as "OrganicRank": server-rendered leaderboard, Supabase, email sign-in, publish dashboard | The core thesis, built first. |
| Aug 25 | Live Search Console property selection; publish sites with real clicks | Rankings must come from the owner's own Google data, not typed-in numbers. |
| Aug 25 | **Rebranded to RealRank**; never show seed data on a connected site | A clearer name; demo data must never sit beside real data. |
| Aug 25 | Search Console became the single sign-in and connect step | One step instead of two: connecting *is* signing up. |
| Aug 26 | Rank-change arrows, per-site profiles, share cards, embeddable rank badge | Give owners something to show off; every badge is a backlink. |
| Aug 26–27 | SEO blog and landing pages on the .lol pay-to-rank wave (9+ posts) | Ride the search interest in pay-to-rank boards as the verified alternative. |
| Aug 27 | Sparklines and momentum timeline, with click history backfilled on publish | Show the trend at a glance, from the first minute. |
| Aug 28 | Fixed middleware timeouts that took the whole site down | Auth refresh had run on every page; scoped it to the dashboard only. |
| Aug 30 | Zero-traffic sites hidden (later shown as "pending", Sep 4) | An empty row reads as broken; "pending" reads as on its way. |
| Aug 30–31 | **Channels**: which marketing brings paying customers | A second reason to connect: owner value beyond the rank. |
| Aug 31 | Clarity analytics, board search/filter, compare pages | See how people use it; compare pages target "X vs Y" searches. |

## Phase 2: Growth loops and the first repositioning (Sep 1 – Sep 13)

**Goal: get sites onto the board and give them reasons to come back.**

| Date | Change | Why |
|---|---|---|
| Sep 2 | Movers (weekly climbers), share-your-rank flow, mobile menu | A recurring reason to return and to share. |
| Sep 2 | First-party traffic counter; homepage board read cached | Real numbers for /stats; homepage load time was too slow. |
| Sep 2 | **Founding Sites** program | Scarcity: early connectors keep founder status forever, which seeds the board. |
| Sep 3 | Free tools: momentum score calculator, report card, outreach templates | Lead magnets that turn search curiosity into sign-ups. |
| Sep 4 | **Messaging pivot: from "anti pay-to-rank" to "verified proof for an AI-built web"** | Pay-to-rank hype had faded; proof of real traffic was the live wedge. |
| Sep 4 | Search-leak analyzer | Retention: show owners the searches where they lose clicks. |
| Sep 5 | "Featured on" badge strip (added, reverted, restored the same day) | Social proof; each directory listing also earns a backlink. Grew to ~30 badges over time. |
| Sep 5 | MCP server and "agent visibility" | Expose the board to AI agents; "is your site visible to AI?" as a hook. |
| Sep 6–7 | Conversion copy pass; llms.txt, FAQ schema | Clearer outcome-led copy; make the site readable by AI answers. |
| Sep 7 | **Homepage made static**; interactive board moved to /leaderboard | Reading URL parameters forced every request to render (~870ms). |
| Sep 8 | New logo ("Cadence" mark); launch-readiness pass | Ready to launch publicly. |
| Sep 12 | /launches board; KPI-first /stats | A discovery and submission surface; a credible public scoreboard. |
| Sep 13 | Product analytics (feature-usage events, owner dashboard) | Measure which features get used before building more. |

## Phase 3: Lowering the barrier (Sep 18 – Oct 7)

**Goal: growth stalled because connecting Search Console was too much to ask. Open a free front door.**

| Date | Change | Why |
|---|---|---|
| Sep 18 | Underdogs page; outbound click tracking (data only) | A shareable editorial cut; start counting visits we send. |
| Sep 21–22 | "Alternative to" posts: SimilarWeb, Ahrefs, Semrush | Catch people searching for traffic tools, the closest buyers. |
| Sep 23 | /stats became "The RealRank Index"; navigation regrouped; journeys fixed | A citable data asset; people couldn't find features. |
| Sep 24–29 | Board-first homepage, then homepage reduced to just the board | Lead with proof; detail moved to /about and its own pages. |
| Sep 28 | **Free "$0 listing" directory** (list without Search Console) | Verification was too high-friction. Trust ladder: listed → owner-verified (badge) → ranked (Search Console). |
| Sep 28 | clicks.page analytics; sign-up tracking | Know where sign-ups come from. |
| Sep 29 | Homepage split: verified board + "Just listed" directory | Reward listing with instant homepage exposure, kept visibly separate from the ranking. |
| Oct 2 | Badge required to list; unverified tier removed | Every listing would be a backlink and owner-verified. |
| Oct 3 | **Domain Rating column removed** | The data source never worked reliably. |
| Oct 5 | "Alternatives to <tool>" directory pages | Programmatic SEO for "alternative to X" searches. |
| Oct 7 | **Badge requirement dropped again** | Too much friction and support load ("added the badge but it won't list"). The badge became an optional upgrade. |

## Phase 4: Directory quality and discovery (Oct 9 – Nov 9)

**Goal: a directory worth browsing, with listings worth having.**

| Date | Change | Why |
|---|---|---|
| Oct 9 | Redesigned share image | Shared links looked unlike the site. |
| Oct 13 | AI auto-listing, launch and alternative SEO pages, launch-directories guide | Fill the directory and capture launch-related searches. |
| Oct 14 | AI listing enrichment moved to Claude | Replaced an unverified adapter; picks only from known categories and tools, never invents one. |
| Oct 16–17 | Acted on Clarity findings; bot traffic classified, not discarded | Fix dead clicks; know how much traffic is bots. |
| Oct 17 | **Outbound links point straight at the site** (no /visit redirect) | SEO crawlers flagged the 302 hop as spam, and it stripped verified owners' links of value. |
| Oct 17 | Listings show the visits they've sent | Proof that listing works, for the owner and for the next maker. |
| Oct 25 | Directory browsing: previews, Visit button, search/sort, related rail | Make the directory a place to discover projects, not a list. |
| Nov 1 | Quality gate at submit: site must load, AI screen, 100-character description | Raise the floor without real friction for genuine projects. |
| Nov 2 | Owner claim-and-edit; structured fields (pricing, platforms) | Owners keep listings accurate; visitors compare on facts. |
| Nov 3 | Fastest-growing pages per category; /best roundups | Programmatic SEO built on real momentum data. |
| Nov 3 | Email via Resend: submit confirmation | Start the email channel. |
| Nov 5–16 | Off-target submissions gated: IP block → content check → both → mainland China only → plus Singapore | Spam from markets the English, Google-ranked board can't serve. Tuned to stop blocking genuine founders. |
| Nov 6 | "State of Indie Organic Traffic" report | Original data that earns links. |
| Nov 9 | Archive validation page (pre-launch) | Test demand for a paid "keep your Search Console data forever" product. |

## Phase 5: Revenue infrastructure and retention (Nov 9 – Nov 27)

**Goal: a way to pay us, and reasons for owners to return.**

| Date | Change | Why |
|---|---|---|
| Nov 9 | Conversion batch: ref links, submit form, sharing, owner panel | Smaller frictions across the funnel. |
| Nov 10 | **Spotlight** (labelled paid placement), Mover of the week, Sponsor tier | Revenue that never touches the ranking: money buys labelled visibility, not rank. |
| Nov 12 | Spotlight booking page; Search Console-verified sites join the directory in one click | The pricing ↔ directory loop dead-ended; verified owners shouldn't fill the form twice. |
| Nov 14 | Paid placements run themselves (Dodo events, buyer emails, admin page) | No manual work per sale. |
| Nov 15 | Admin notification bell, setup check, webhook log | See problems before customers do. |
| Nov 16–19 | Directory pagination, true Newest order, "Added" filter, New badge | The directory outgrew one page. |
| Nov 18 | Rank preview from a Search Console export; first minute after connecting fixed | See your rank before connecting; new connections looked empty at first. |
| Nov 19–20 | **Comeback emails**: weekly owner report, rank alerts, listing visits report | Retention: bring owners back with their own numbers. |
| Nov 20 | Server CPU cut (cached share images and profiles); Next.js security upgrade | Vercel cost and security. |
| Nov 22–23 | AEO pass: clearer story, comparisons, due-diligence guide | Be the source AI answers cite. |
| Nov 27 | Owner analytics merged into the dashboard; peer benchmark; email return tracking | One place to look; know if emails bring people back. |

## Phase 6: Making money this week (Dec 1 – Dec 8)

**Goal: zero revenue so far. Find what's stopping a sale and fix it.**

| Date | Change | Why |
|---|---|---|
| Dec 1 | Ahrefs DR4: RealRank went from DR 11 to 34 | Result of real traffic plus links; used as proof in content. |
| Dec 2 | Fixed Supabase's 1,000-row cap on whole-table reads | With 1,000+ listings, the directory was silently cut short. |
| Dec 4 | Followed link from verified site profiles | Reward for verifying: a real backlink. |
| Dec 4 | AI title rewrites built, then **paused behind a switch** | Don't spend on AI before there's revenue. |
| Dec 4 | Listing pages lead with the product; compact directory rows on phones | Visitors came for the project, not for RealRank's pitch. |
| Dec 4 | **Spotlight opened to every listing; $49 Launch boost; offer after listing** | Most makers couldn't buy at all. The moment after listing is the highest-intent moment. |
| Dec 4 | Spotlight vs Launch boost compared at a glance, with a pick by listing age | Two products confused buyers. |
| Dec 4 | Homepage trimmed to the numbers that make makers list | Too many numbers diluted the proof. |
| Dec 5 | One-time check-in email to older listings, in daily batches | Older listers had never heard about paid options. |
| Dec 6 | Support links everywhere (e.g. Base44 badge help) | Support requests were going to the wrong place. |
| Dec 6 | Spotlight reach numbers, direct clicks, free re-run promise | Make a booking worth it: show the audience, guarantee results. |
| Dec 7 | Analytics leads with "what to do next"; revenue credited to sources | Numbers that drive decisions; know which source brings buyers. |
| Dec 8 | Email: one pause switch, bounce/complaint suppression, postal address, controls panel, daily cap | Resend quota ran out; with 1,140 projects, the list needed proper hygiene. |

## Phase 7: Sending visitors on to the projects (Dec 9 – Dec 12)

**Goal: listings are only worth having if we send them visitors.**

| Date | Change | Why |
|---|---|---|
| Dec 9 | Visible Visit buttons on the board, visits-sent proof, random rising site | Visits were hidden behind small icons; the number we send is the selling point. |
| Dec 9 | **Older listings**: Trending sort, rotating "More in…" rail, Recently updated, Random project | Newest-first buried every listing after its first week. |
| Dec 10 | **Impact page**; dashboard split into Overview, Analytics and Impact | Know whether a change moved its number; the dashboard was too crowded. |
| Dec 11 | Content from long-tail Search Console queries (one rewrite, two new posts, two new sections) | Searches we already appeared for, with no page answering them. |
| Dec 11 | React guard for translated pages | Clarity showed crashes when Google Translate edited the page. |
| Dec 12 | Projects block on blog posts; sticky Visit bar; Next project | Blog readers had nowhere to go; the Visit button scrolled out of reach. |
| Dec 12 | Visit bar steps aside for owner and sign-up panels; blog sign-up card stays first | Protect the listing/verify flow and the main conversion. |
| Dec 12 | Sitemap: resubmitted with the full www address | Relative "sitemap.xml" on a Domain property pointed at the non-www redirect. Live test: fetch successful. |

---

## Tried and reversed

Decisions we undid, and what we learned. Worth reading before trying them again.

| Tried | Undone | Lesson |
|---|---|---|
| Leaderboard defaults to Volume (Aug 31) | Same day | Momentum is the point: it's what lets small sites win. |
| Hide zero-traffic sites (Aug 30) | Shown as "pending" (Sep 4) | Hidden sites look like a broken connection to their owners. |
| Homepage showing every feature (Sep 1) | Board-only (Sep 28), then key numbers only (Dec 4) | Every addition diluted the proof. |
| Domain Rating column (Aug 28 → Ahrefs API Sep 29) | Removed (Oct 3) | An unreliable third-party number undermines a board built on verified data. |
| Badge required to list (Oct 2) | Dropped (Oct 7) | Friction and support load outweighed the backlinks; offer the badge as an upgrade instead. |
| IP-country block for submissions (Nov 5) | Content check (Nov 6), then both (Nov 9), narrowed to CN (Nov 9), plus SG (Nov 16) | Block what doesn't fit, not where people are; tune with real data. |
| AI title rewrites (Dec 4) | Paused the same day | Cost before revenue. Ready to switch on with `TITLE_REWRITES_ENABLED`. |
| Main directory kept Newest as its default sort (Dec 9) | Trending everywhere, with a "New today" strip (Dec 14) | At ~200 new listings a day, Newest-first gave each project only hours at the top; a dedicated daily slot does it better. |
| Homepage built around the leaderboard ("The leaderboard for sites that actually get traffic", Sep) | Leads with discovering projects, leaderboard second (Dec 14) | The directory became the bigger product (~2,700 projects vs 53 ranked sites); visitors who just want to explore had no way in from the hero. |
| "Best"/"Top" in templated titles ("Best SaaS tools", "Top X alternatives", Sep–Nov) | Evidence wording: "people are visiting", "compared by verified traffic" (Dec 17) | A superlative the page can't back up reads as thin to Google and to people; say what the order is measured by. |
| Launchpadly badge in the strip's shared style (Dec 12) | Rendered exactly as their embed code | Badge checkers can be strict; keep third-party embed code verbatim. |
| Email and category required to list (Dec 17) | Optional again the same day; then category alone made required (Dec 17) | The numbers decided it: 67% of makers already give an email unasked, so requiring it would mostly cost listings; 58% of listings had no category, so they never reached category pages. Watch listings per 1,000 visitors on Impact. |
| Any listing change cleared the whole directory cache (Dec 20: per-listing page tags, directory still cleared on every change) | Only Spotlights and admin refreshes clear it (Dec 26) | Each clear re-read every listing from Supabase, often several times at once; with more edits it became most of the egress. |
| Google Tag Manager on every page, for Google Analytics (Dec 14) | Loads only when `NEXT_PUBLIC_GTM_ID` is set (Dec 22) | The container was never published, so it sent nothing; a script that does nothing still costs every page load. Switch it on once GA4 is set up and published. |
| Only owner-verified project pages indexable (from when listing needed the badge; kept after the badge was dropped Oct 7) | Filled-in project pages index in steps (Dec 21) | The rule outlived its reason: ~4,100 of 4,367 project pages were noindex,nofollow, so Google had nothing to send to the pages that start 77% of visits to projects. Open up by quality, in steps, watching "Crawled – currently not indexed". |

## Setup the site still needs (as of Dec 13)

From recent changes. Tick off as done. These weren't confirmed in the session that shipped them.

- [x] Run migration `20261219_aggregate_reads.sql` (sums visits, views and traffic in the database instead of downloading every row; cuts Supabase egress. Until it runs, the site still works with the old reads)
- [ ] Run migration `20261208_app_settings.sql` (email controls panel)
- [ ] Run migration `20261209_listing_edited_at.sql` ("Recently updated" section)
- [ ] Set `MAILING_ADDRESS` (required for bulk email)
- [ ] Set `RESEND_WEBHOOK_SECRET` and add the Resend webhook at `/api/webhooks/resend` (`email.bounced`, `email.complained`)
- [ ] Remove `EMAIL_PAUSED` from Vercel once the email controls panel is in use
- [x] Migration `20261218_page_sponsors.sql` (page sponsors; confirmed Dec 18)
- [ ] For a page sponsor sale: create a one-time product in Dodo (e.g. "Builder placement, 30 days", $99) and send its payment link. The webhook ignores it (no Spotlight metadata), so after the payment add the sponsor by hand in /admin/placements → Page sponsors.
- [ ] Optional: set `TRENDING_POST_WEBHOOK_URL` to a Zapier/Make/Buffer webhook that posts its `text` to X, to auto-post the Monday trending post (Mondays 15:00 UTC). Without it, post it from Analytics → Discover.
- [ ] Only if you want Google Analytics: in Google Tag Manager (GTM-K8FPL73Q), add a GA4 Google tag firing on all pages and **Publish** the container, then set `NEXT_PUBLIC_GTM_ID=GTM-K8FPL73Q` in Vercel and redeploy. Since Dec 22 the Tag Manager script loads only when that variable is set.
- [x] Migration `20261207_revenue_attribution.sql` (confirmed Dec 7)
- [x] Sitemap resubmitted as `https://www.realrank.lol/sitemap.xml`; live test successful (Dec 12)

---

## Change log

Newest first. One line per shipped change: **what**, then **why**. Add to it with every change.

- **2026-12-26** · Supabase egress, from its Query Performance report: the leaderboard sparklines are cached (one hourly read of every site's last 21 days, cleared when the board changes) instead of re-reading ~1,000 rows on every /leaderboard visit and every homepage or category rebuild (41K calls); the duplicate-name check on submit and edit asks the database only for names that could match instead of downloading all ~4,400 active names (61K calls, the most-called query). The report's counts are cumulative and include shapes from older code (full-row project reads before Dec 20), so only the shapes the current code still sends were changed · The report showed the directory's 500-row pages read 41,775 times, which fits the whole-directory cache clears removed earlier today.
- **2026-12-26** · Duplicate reads removed: the weekly trending list uses the shared per-host totals in lib/data.ts (views summed in the database) instead of its own copy that read every row; the admin analytics funnel reads only the events it counts instead of every event for 30 days; the growth report runs once per admin page load instead of twice · From a duplication check after the egress fix. Supabase's egress logs don't record response sizes, so its Query Performance report (rows returned per query) is the way to see what's still large.
- **2026-12-26** · Supabase egress: an edit, claim, badge verification or badge check now refreshes only that project's own page, not the whole directory; the directory picks the change up within 30 minutes (listings from the last two days) or at its next daily read. Only Spotlights (start, end, refund) and the admin "Refresh a project page" button still clear the whole directory. The older part of the directory is read once a day instead of every 6 hours · Egress was 600-800 MB a day (Dec 24-26) against the ~165 MB a day the free 5 GB allows, up from ~180 MB on Dec 20. Each directory clear re-reads all ~4,400 listings, often several times at once as pages re-render, and easier claim/edit (Dec 22) meant more clears. If egress doesn't fall below ~165 MB a day by Dec 28, check Supabase's API logs for the largest requests.
- **2026-12-26** · Vercel cost: pages and data refresh less often where nothing needed 5 minutes. Project pages 5 min → 6 hours (an edit, claim or Spotlight booking still shows at once through the listing's tag; the Spotlight lane and visit counts can be up to 6 hours behind); /submit and /alternatives-to pages 5 min → 1 hour; day archives (/listed/new/<day>) 5 min → 1 hour; /listed/new 5 min → 30 min (its data only changed every 30 min); recently-edited and page-sponsor reads 5 min → 30 min / 1 hour · The Vercel bill for Dec showed ISR Writes as the largest line ($5.92, 1.48M writes): ~4,400 project pages re-rendered on any crawl more than 5 minutes after the last.
- **2026-12-26** · Four new categories: Games, Design & Creative, Productivity, Marketing & SEO (11 in all). The picker, pills and footer list specific categories before the broad catch-alls (SaaS, AI, Media), and the submit and edit forms say "What it does for people, not what it's built with." New category pages stay noindex until they have enough projects (existing guards), and empty categories stay hidden in the directory filter. Existing listings were not moved; owners can change their own category · A sample of 3,591 listings found ~240 games filed mostly under Media & Blogs, ~740 image/video/music/design tools mostly under AI, ~400 productivity tools spread across SaaS and Finance, and ~140 marketing/SEO tools. Education, Health, Travel and Local (each under ~150) were left for later: a category with a few dozen projects is a thin page. 22% of listings in the sample still had no category (from before Dec 17).
- **2026-12-23** · Dated update on the Ahrefs DR4 post: DR 57 on Dec 23 (34 on Dec 1, 11 before), with the caveat that it's one company's score; post marked updated Dec 23 · The post's only number was the Dec 1 figure, now well out of date.
- **2026-12-23** · The DR on /submit and /spotlight updates itself: once a day the site reads RealRank's Ahrefs DR from domainrating.app (the free tracker behind the footer badge), and the text now says "DR 57 on Ahrefs, up from 11" without naming a model. A failed read keeps the last good value; with none yet it shows 57, the last number checked by hand (`lib/domain-rating.ts`) · The number was typed in by hand and went stale (the pages said 36; Ahrefs showed 57 on Dec 23). The tracker's separate "DR4" figure (46) didn't match Ahrefs, so it isn't used.
- **2026-12-22** · Whole-site pass. (1) /spotlight and /sponsor cache their reach numbers for 6 hours instead of making 4–5 database reads on every visit, including every email recipient for 30 days. (2) A friendly 404 page (search plus four ways back in, noindex) and an error page (Try again, plus a reference for support) replace Next's bare defaults. (3) Google Tag Manager loads only when `NEXT_PUBLIC_GTM_ID` is set; the container was never published, so it sent nothing and cost load time on every page. (4) Claiming or editing a listing asks only for Google sign-in (name and email) via `/api/auth/google/start?mode=basic`; Search Console stays a separate, optional button, and the callback stores a connection only when the Search Console scope was granted. (5) On /submit, Pricing and Platforms sit next to Category instead of behind "Add more details". (6) Ten titles and descriptions tidied: no doubled "RealRank", titles ≤ ~50 characters before the template, descriptions ≤ ~155. (7) DR text on /submit and /spotlight now reads DR 36. (8) Phones: the leaderboard shows the board first, with "Where do I rank?" after the top 10 and the view and category pills in one scrolling row each (the first row now starts ~800px down instead of ~1,100); the footer folds into tap-to-open groups, with every link still in the page (~670px instead of ~1,000); the homepage says the project count once, on the Explore button · From a full review of code, journeys, egress and phone layouts. Claim and edit had sent owners through Google's "unverified app" Search Console warning just to fix a typo. Pricing and platforms are what step 1 of indexing needs. On phones, visitors had to scroll past the controls to reach the board.
- **2026-12-21** · Project pages that are filled in can be indexed by Google, not only owner-verified ones. Step 1 of 3 (`LISTING_INDEX_STEP` in `lib/indexing.ts`): a real name, a pitch, a category, a description of 200+ characters that isn't cut off at the 400 limit, and both pricing and platforms (about 500 pages, roughly double what was indexable). The same rule sets the page's robots tag and the sitemap (qualifying hosts read once a day). Every other project page is now "noindex, follow" instead of "noindex, nofollow", so Google follows its links on. Submit and edit forms say pricing, platforms and a fuller description help the page appear in Google search; no other note to listers. Unverified listings keep a nofollow link to their site, so the badge still earns the dofollow link · GSC showed 160+ pages excluded by noindex and rising; the verified-only rule dated from when listing required the badge (dropped Oct 7). Widen to step 2 only if "Crawled – currently not indexed" stays flat for 2–4 weeks.
- **2026-12-20** · Supabase egress, second pass (all of it is PostgREST, i.e. the site's own reads): project pages cache their listing for a day under a per-listing tag, cleared only when that listing changes (before, any verification or edit anywhere emptied all ~3,700 cached project pages, and crawlers re-read every row); the listing read fetches only the columns the page shows instead of the whole row; the claim/edit pages are kept from crawlers (robots `/listed/*/edit`, nofollow link) and check sign-in before reading the database; /admin/placements has "Refresh a project page" for changes made directly in Supabase · The org was at 7.5 GB against the free 5 GB; daily egress had fallen to ~180 MB after the first pass, still above the ~160 MB a day the free plan allows.
- **2026-12-20** · Ad text never cut mid-word: a page sponsor's or leaderboard sponsor's name or line that runs past its limit (40 / 90 characters) now ends at the last whole word with "…"; the admin form no longer has a browser length limit (which silently cut pasted text); and a running page sponsor's name, link and line can be edited in place in /admin/placements, keeping its dates and counts · The first test ad on /listed read "…reaches the inbo" because a pasted 91-character line was cut at 90.
- **2026-12-19** · Spotlight lane on every project page (/listed/<host>), below the project and above the owner strip: the paid Spotlight projects (labelled, a tap opens the site, never the page's own project), the week's fastest-growing verified site (earned) and the open-slot card; short rows on phones, images not loaded eagerly. Dashboard: clicks from the weekly top 10 page now read "Top 10 last week". Checked the sticky Visit bar: its clicks are counted (it steps aside while the owner and verify panels are on screen, so it shows less often than it seems) · The dashboard showed 183 visits sent in 30 days, 77% of them starting on project pages, and none from Spotlight cards; at ~6 visits a day, a Spotlight's 10-visit promise needs paid projects where people actually click.
- **2026-12-19** · Every ad spot is now measured the same way, so they can be compared before pricing: the leaderboard sponsor row counts views (half on screen, once per page load) and clicks per slot, Spotlight cards count clicks out per project (views were already counted), and /admin/placements opens with a "Compare placements" table (views, clicks, click rate, per day) across page rows, Spotlight and the leaderboard. A page sponsor can be marked "Free test", and its buyer report then says nothing was paid · Only the two page rows measured anything per ad, and before selling more placements the owner wants a free test of each spot to show buyers real numbers.
- **2026-12-19** · Cut Supabase egress: per-project views, visits sent, dashboard event counts and the traffic breakdown are now summed in the database (migration `20261219_aggregate_reads.sql`, with the old row-by-row read as a fallback until it runs); project pages read their listing through a 1-hour cache instead of three fresh reads per render; the directory re-reads only the last two days every 30 minutes and caches older listings for 6 hours (any edit still clears both); the Impact page caches for 6 hours · Egress went from ~30 MB/day to 300 MB–1 GB/day after per-project views (Dec 9) multiplied the rows, the org went over the free quota, and Supabase restricts the project on Jan 18, 2027 if it stays over.
- **2026-12-18** · Page sponsors: one labelled "Sponsored" row on a single page for fixed dates, sold by hand (first pages: the confirmation screen after listing a project on /submit, below every RealRank next step, and the top of /listed). Bot-filtered views (half the row on screen, once per page load) and clicks are counted per sponsor, and /admin/placements has a Page sponsors section to add one with start date and days, end it, and copy a totals-only report for the buyer. The link keeps the buyer's source tag and is rel="sponsored nofollow". Also on the confirmation screen: "Where people find <project>" links to its category page, last week's top 10, fastest-growing in its category, and launches · A buyer asked for a placement for builders only, and /submit is the page builders use (2.4K visitors, 4.6K views in 30 days) while the category pages it was first quoted on get about 10 views; the links send new makers on to the pages that had almost no traffic.
- **2026-12-17** · Programmatic pages built on evidence: (1) fastest-growing by category and month (/best/fastest-growing/<category>/<month>), indexable and in the sitemap only when that category alone had 3+ verified sites that month, linked from each month and each live category page; (2) verified "<site> alternatives" became a real comparison: the site itself shown first for scale, each peer's clicks relative to it ("1.9× the clicks"), a count of how many are bigger and growing faster, and a note that the same category isn't a feature match. Uncategorised sites no longer get one (the whole board isn't a comparison); (3) directory "<tool> alternatives" became a table of what we know (pitch, pricing, platforms, visits sent in 30 days, listed date), with filled-in listings first, and is indexable only with 3+ filled-in listings. The false "added our badge" and "owner-verified" claims are gone; (4) "Best" and "Top" dropped from titles without evidence: directory categories are now "… people are visiting" (indexable with 6+ filled-in listings, not 3), verified categories "… ranked by verified organic traffic", and the two editorial guides are "… compared". The index rules live in lib/indexing.ts, shared by each page and the sitemap · Thin, unsupported "best/top" pages risk being judged low quality by Google and AI answers; pages built on verified clicks and measured visits are the ones nobody else can copy.
- **2026-12-17** · Listing quality: (1) a content rule refuses adult and gambling sites when a project is listed or edited, with a clear message (lib/content-policy.ts; narrow phrases so planning-poker, booking-slot and adult-education tools pass); (2) a quality bar for the prominent spots (lib/showcase.ts): a one-line pitch of 15+ characters, a real project name (not just the domain) and no restricted content. Only passing listings appear on the homepage, in New today, Recently updated, the weekly top 10 and Monday post, related rails, Next, blog project blocks and Launches; the directory's Trending sort and category top 48 list passing listings first and the rest after. Every listing keeps its page; owners below the bar see how to pass it, and the pitch field's hint says it's needed · A review of 40 flagged listings found 4 adult/gambling sites, empty Search Console additions and pitchless "game portal" sites reaching the same spots as good projects; a required email would have stopped none of them.
- **2026-12-17** · Category is required to list a project (form and server); it moved up from the optional section to sit above Email. Email stays optional · Of 3,265 listings in the last 30 days, 58% had no category even after the automatic fill (which only runs with an AI key), so they never appeared on category pages, filters or "More in…" rails; 67% already give an email, so requiring that would mostly cost listings.
- **2026-12-17** · Reversed: email and category are optional again on the list form and the server, exactly as before · The founder's call, "for now".
- **2026-12-17** · Email and category are required to list a project: both on the form (category moved up from the optional section; the email hint says it isn't shown publicly) and checked on the server before the site check runs · The founder's call: every project should be filed where visitors browse, and every maker reachable for their link, verify steps and results emails.
- **2026-12-16** · Monday trending post on X: last week's top 10 projects (Monday–Sunday, UTC, by the directory's Trending score), fixed for the week, on a new page /listed/trending ("Top 10 last week" in the directory pills, in the sitemap); a ready post for X (top projects by name, kept under 280 characters) with Post to X and Copy, plus a top-10 version for LinkedIn, in Analytics → Discover; a "Post last week's trending projects on X" action on Mondays and Tuesdays; each top-10 project's page shows "#N trending last week" with a Share button for its maker; optional auto-post through `TRENDING_POST_WEBHOOK_URL` from the Monday cron · Makers repost when they're featured, which brings their followers to RealRank, and a weekly list gives people a reason to come back; we have no makers' X handles to tag, so the chip lets them share it themselves.
- **2026-12-16** · Growth measurement and the share step: the list form asks "How did you hear about RealRank?" (optional, one answer; counted as an aggregate in site_events, never stored on the listing); the "You're listed" screen has a stronger share card with a post in the maker's voice and a "Copy post" button for Reddit, Indie Hackers, Threads and Discord; Analytics' List chapter shows "How new makers found RealRank" (answers, 7 days vs the 7 before, and 28 days) and "Spreading the word" (shares, badges copied, badges confirmed live); Impact opens with **Growth health** (visits sent per listed project, share of projects sent at least one visit, visits sent and new listings, last 7 days vs the 7 before, with a warning when listings outgrow visits), and the visits goal gains "Visits per listed project" · Listings grew to ~200 a day without knowing where makers come from, and growth only lasts while being listed keeps sending visits; this is the early warning and the referral loop.
- **2026-12-15** · Cut Supabase egress: a new listing no longer clears the cached directory (it did ~200 times a day, each time re-reading every listing); the cached directory refreshes every 30 minutes instead of 5 and leaves out the long description (only a project's own page shows it, and it reads its row directly); visit and listing-view counts refresh every 30 minutes instead of 10. New listings now reach the directory, homepage and roundups within 30 minutes; their own page works immediately · Egress went from ~30MB/day in November to ~1GB/day in mid-December, past the free plan's 5GB, growing with the directory.
- **2026-12-14** · Site-wide story pass, after a review of every customer journey: the homepage leads with discovery ("Discover new projects, and see which ones actually get traffic"; Explore projects first, List your project second, verified rank for site owners) and runs Trending this week → the verified leaderboard (top 10) → Spotlight → New today; Directory and Leaderboard are top-level in the header, with an "Explore" menu split into Projects and Verified sites (footer and phone menu the same); the view pills are two sets, directory and leaderboard, each linking across; the directory intro is written for visitors and its list is headed "Trending this week"; /best/<category> shows the top 48 by Trending (was every project: 37,000px tall on a phone) with links to the rest; compact project rows on phones everywhere; one vocabulary ("projects" in the directory, "sites" on the leaderboard, "New today", three standard buttons); directory and day pages end with "List your project — free"; one shared Trending definition (lib/trending.ts) · The homepage and navigation still told the leaderboard-only story of September while the directory had grown to ~2,700 projects against 53 ranked sites, and journeys used different names for the same things.
- **2026-12-14** · Dashboard tells one story: arrive → discover → visit → list → pay (then come back). Analytics opens with "The last 7 days" in five lines, then what to do next, then one chapter per step, with technical detail folded under "Under the hood"; the Overview opens with the same five lines; Impact orders its goals the same way and adds a **Discovery** goal (project pages viewed per 100 visitors, different projects viewed, different projects sent a visit, views of projects older than 30 days) · The founder wants to see whether visitors are seeing more projects, and the dashboard had become a pile of separate reports.
- **2026-12-14** · /founding becomes "The Founding 50" once every spot is taken: each founding site's number (#1 = first to join), live verified rank, growth and clicks, linking to its profile; while spots remain, the recruitment page lists members so far. Calculator button no longer says "Claim a founding spot" · The 50 spots filled (53 sites on the board), but the page still recruited for them; the founders are now content worth sharing.
- **2026-12-14** · domainrating.app badge removed from the homepage "Featured on" strip (it now lives in the footer on every page) · Founder's choice: one placement.
- **2026-12-14** · Footer: FrogDR Domain Rating badge replaced by the domainrating.app badge, rendered exactly as its embed code · Founder's choice of DR badge; keep third-party embed code verbatim so its verification works.
- **2026-12-14** · Directory reorganised for ~200 new projects a day: Trending is the default sort everywhere; a "New today" strip; Newest grouped by day (12 per day, "Load more days"); "Load more" instead of 112 numbered pages; a permanent page per day (/listed/new/<day>) with a calendar index, in the sitemap; listing pages link their date to it; the check-in email no longer quotes page numbers · Numbered pages shifted every few hours, a new listing left page 1 within hours, and nobody browses to page 112.
- **2026-12-14** · Dashboard shows visits sent to owners who connected Search Console: a "Visits sent (30d)" tile (with all-time) and a line on each site card (all-time, this week, how to find ?ref=realrank.lol) · Owners only saw it on their public profile past 10 visits and in the weekly email; it's the clearest proof the board does something for them.
- **2026-12-14** · "Visits sent" fixes: eight links to ranked sites now counted (four /best pages, Underdogs, Launches, "<site> alternatives", the monthly report); middle-clicks counted; one visit per site per browser session per day instead of every click; beacons sent as text/plain with a fetch fallback · An audit found clicks that were never counted (and got no ?ref) and repeat clicks inflating the number we show and sell on.
- **2026-12-14** · Google Tag Manager (container GTM-K8FPL73Q) added to every page for Google Analytics; privacy policy now lists the site's analytics tools · Founder wants Google Analytics; Google's terms require disclosing it, and the policy had said "a session cookie" only.
- **2026-12-13** · Growth brief updated with current numbers: 2,500 directory projects, 53 verified sites on the leaderboard, Ahrefs DR 36 (DR4) / 49 (DR3) · Figures from the founder.
- **2026-12-13** · Added `docs/growth-brief.md`, a business development and growth brief to share with Claude · One file that gives a fresh conversation the product, prices, numbers, principles and open questions.
- **2026-12-13** · Added this history document · Keep a record of what changed and why, so decisions aren't re-litigated and reversals aren't repeated.
- **2026-12-12** · Launchpadly badge rendered exactly as its embed code · Their checker may need the verbatim markup.
- **2026-12-12** · Visit bar steps aside for owner and sign-up panels; blog sign-up card before projects · Testing found the bar could cover the verify panel.
- **2026-12-12** · Projects block on blog posts; sticky Visit bar; Next project · More visits sent to listed projects.
- **2026-12-11** · Translate-crash guard · Clarity JavaScript errors.
- **2026-12-11** · Blog content from long-tail queries · Search Console showed queries with no page answering them.
- **2026-12-10** · Impact page; dashboard split · Measure changes; reduce crowding.
- **2026-12-09** · Trending, rotating rail, Recently updated, Random project · Older listings were buried.
- **2026-12-09** · Visible Visit buttons, visits sent, random rising site · Send more visitors on.
