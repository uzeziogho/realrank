import type { ReactNode } from "react";
import Link from "next/link";

/**
 * Blog posts as hand-authored content modules. Each Body is unique prose - no
 * shared copy template - so every page is a distinct, indexable document.
 */
export interface Article {
  slug: string;
  title: string;
  description: string;
  date: string; // ISO
  updated?: string;
  keywords: string[];
  /** Directory category for the "projects worth a look" block under the post (all categories when unset). */
  projectCategory?: string;
  Body: () => ReactNode;
}

const A = (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
  // External links open in a new tab; internal use <Link> below.
  <a target="_blank" rel="noopener noreferrer" {...props} />
);

export const articles: Article[] = [
  {
    slug: "saas-traffic-generation-channels-ranked",
    title: "SaaS traffic generation: the easiest channels, ranked by effort and time to first visitor",
    description:
      "Every realistic traffic channel for a new SaaS, ranked by how much work it takes, how soon it sends anyone, and whether it keeps sending once you stop. Plus the two-channel setup we'd start with.",
    date: "2026-12-11",
    keywords: [
      "traffic generation for saas",
      "easiest traffic generation for saas",
      "top traffic generation for saas",
      "saas marketing channels",
      "how to get first users for saas",
      "saas traffic sources",
    ],
    projectCategory: "saas",
    Body: () => (
      <>
        <p>
          Most lists of SaaS traffic channels are a wall of thirty ideas with no order. The
          useful question is narrower: with the hours you actually have, which channel gets
          the right people to your site soonest, and which keeps sending them after you stop
          pushing? Here&apos;s every realistic channel ranked on those three things.
        </p>

        <h2>How to read the ranking</h2>
        <ul>
          <li>
            <strong>Effort:</strong> the hours to do it properly, not the hours to do it badly.
          </li>
          <li>
            <strong>Time to first visitor:</strong> how soon anyone arrives.
          </li>
          <li>
            <strong>Compounds?</strong> whether it keeps sending traffic when you stop. Fast
            channels rarely compound; compounding channels are rarely fast.
          </li>
        </ul>

        <h2>The channels, easiest first</h2>
        <ol>
          <li>
            <strong>Launch directories and launch days.</strong> Effort: low. First visitor:
            same day. Compounds: barely. A listing gets you a burst of curious visitors and an
            early backlink; after Ahrefs&apos; DR4 update, links from directories nobody
            visits count for much less, so pick the ones with real traffic. Our{" "}
            <Link href="/blog/where-to-launch-your-project-launch-directories">
              map of launch directories
            </Link>{" "}
            and the <Link href="/best/product-hunt-alternatives">Product Hunt alternatives</Link>{" "}
            list cover where to go.
          </li>
          <li>
            <strong>Communities where your buyers already ask.</strong> Effort: low to medium,
            ongoing. First visitor: days. Compounds: a little, since good answers keep getting
            found. Subreddits, Slack and Discord groups, niche forums. Answer the question
            properly first; mention your product only where it genuinely is the answer.
          </li>
          <li>
            <strong>Building in public.</strong> Effort: medium, ongoing. First visitor: days
            to weeks. Compounds: through your audience, not your site. Sharing numbers and
            lessons on X, LinkedIn or Bluesky works when you post consistently and show real
            data.
          </li>
          <li>
            <strong>Integration marketplaces and app stores.</strong> Effort: medium (you have
            to build the integration). First visitor: weeks. Compounds: yes. Zapier, Slack,
            Shopify, the Chrome Web Store and similar directories are searched by people who
            already want a tool like yours.
          </li>
          <li>
            <strong>Comparison and alternative pages.</strong> Effort: a day each. First
            visitor: weeks. Compounds: yes. The fastest-ranking kind of SEO page, because the
            searcher is close to buying and few competitors write them honestly.
          </li>
          <li>
            <strong>A free tool or calculator.</strong> Effort: high up front. First visitor:
            weeks. Compounds: strongly. People search for the tool, use it, link to it, and
            some of them need the paid product next.
          </li>
          <li>
            <strong>Problem-aware content (SEO).</strong> Effort: medium per page, ongoing.
            First visitor: one to three months. Compounds: strongly. The long game; see our{" "}
            <Link href="/blog/grow-saas-organic-traffic">
              playbook for increasing SaaS organic traffic
            </Link>
            .
          </li>
          <li>
            <strong>Newsletter sponsorships and partnerships.</strong> Effort: low to medium,
            costs money or a favour. First visitor: the send date. Compounds: no. Good for
            reaching a specific audience fast when you know who your buyer is.
          </li>
          <li>
            <strong>Affiliates and referrals.</strong> Effort: medium to set up. First
            visitor: weeks. Compounds: if partners keep promoting. Works once you have
            customers who like you and a margin worth sharing.
          </li>
          <li>
            <strong>Paid search and paid social.</strong> Effort: low to start, high to do
            profitably. First visitor: hours. Compounds: no; it stops when the budget does.
            Best for testing which message converts before you invest in pages around it.
          </li>
        </ol>

        <h2>The easiest setup for a new SaaS: one fast, one compounding</h2>
        <p>
          Don&apos;t run ten channels badly. Pick one fast channel to get your first visitors
          and feedback this month (a launch plus the communities your buyers use), and one
          compounding channel to build underneath it (comparison pages and problem-aware
          answers in one topic). Give both eight weeks before judging them. Add a third only
          when one of the first two is clearly working.
        </p>

        <h2>The top channel is the one that brings buyers</h2>
        <p>
          Visitors are not the goal; customers are. A channel that sends 2,000 curious people
          and no signups loses to one that sends 50 who pay. Tag your links, and record where
          each signup and payment came from. Our{" "}
          <Link href="/blog/introducing-channels">Channels tool</Link> does that for you, so
          the ranking above turns into your own ranking, based on revenue.
        </p>

        <h2>Prove the traffic you earn</h2>
        <p>
          Once organic search starts working, it&apos;s the channel you can show off: your
          clicks come straight from Google, so nobody has to take your word for it.{" "}
          <Link href="/login">Connect Search Console</Link> to put your verified number on the{" "}
          <Link href="/leaderboard">momentum board</Link>, or{" "}
          <Link href="/submit">list your project</Link> in the directory today; every visit
          we send is tagged <code>?ref=realrank.lol</code> so you can see it in your own
          analytics.
        </p>
      </>
    ),
  },
  {
    slug: "real-time-keyword-ranking-vs-search-console",
    title: "Real-time keyword rankings vs Search Console: what a rank tracker can and can't tell you",
    description:
      "Why your 'real-time' Google ranking differs in every tool, what Search Console's average position actually measures, how to check where you rank for free, and when a paid rank tracker is worth it.",
    date: "2026-12-11",
    keywords: [
      "real time keyword ranking",
      "real time keywords ranking",
      "google online rank tracker",
      "check google ranking free",
      "search console average position",
      "rank tracker vs search console",
    ],
    Body: () => (
      <>
        <p>
          Type a keyword into three rank trackers and you can get three different positions,
          none of which match what Search Console says, and none of which match what you see
          when you search yourself. None of them is lying. They&apos;re measuring different
          things, and once you know which, you can pick the right one for the question.
        </p>

        <h2>What a &quot;real-time&quot; ranking actually is</h2>
        <p>
          A rank tracker runs a search for your keyword from one location, on one device type,
          at one moment, and records where your page appeared. It&apos;s a snapshot of a
          single results page. That&apos;s useful, but it&apos;s one sample of something that
          varies.
        </p>

        <h2>Why your position is different everywhere</h2>
        <ul>
          <li>
            <strong>Location.</strong> Results differ by country and often by city, especially
            for anything with local intent.
          </li>
          <li>
            <strong>Device.</strong> Mobile and desktop results are ranked and laid out
            differently.
          </li>
          <li>
            <strong>Results-page features.</strong> AI answers, videos, &quot;People also
            ask&quot; and shopping boxes push organic results down; trackers count them
            differently.
          </li>
          <li>
            <strong>Time.</strong> Rankings shift through the day as Google tests and
            updates results.
          </li>
          <li>
            <strong>You.</strong> Your own searches are shaped by your history and location,
            which is why checking your rank by hand is the least reliable method of all.
          </li>
        </ul>

        <h2>What Search Console&apos;s average position measures</h2>
        <p>
          Search Console doesn&apos;t take snapshots. It records every time your page was
          actually shown to a real searcher, and its position is the average of where you
          appeared across all of those impressions, on every device and in every country. So
          it answers a different question: not &quot;where would I appear if I searched right
          now from here?&quot; but &quot;where did real people see me, on average?&quot; It
          also tells you the thing a tracker can&apos;t: how many people <em>clicked</em>.
        </p>
        <p>
          Two things to know when reading it. An average hides spread: a page shown at
          position 3 in one country and 40 in another can average out to 20. And the daily
          numbers are usually a couple of days behind, though Search Console also has a
          24-hour view for a rougher look at the latest data.
        </p>

        <h2>How to check where you rank, for free</h2>
        <ol>
          <li>
            In Search Console, open Performance, turn on <em>Average position</em>, and filter
            by the query. Compare countries and devices to see the spread behind the average.
          </li>
          <li>
            Use the date comparison to see whether a position is moving, not just where it is
            today.
          </li>
          <li>
            For a quick look at one results page, search in a private window with location
            set where your buyers are, and treat it as one sample, not the truth.
          </li>
        </ol>
        <p>
          To pull out groups of queries (all questions, all comparisons, everything with your
          brand), our <Link href="/search-console-regex">Search Console regex builder</Link>{" "}
          writes the filter for you.
        </p>

        <h2>When a paid rank tracker is worth it</h2>
        <ul>
          <li>You need daily positions for a fixed list of keywords in specific places.</li>
          <li>You want to see competitors&apos; positions for keywords you don&apos;t rank for yet.</li>
          <li>You need to watch results-page features, like whether an AI answer appears.</li>
        </ul>
        <p>
          If you only need to know whether your own pages are rising and earning clicks,
          Search Console already has it, for free, from Google itself.
        </p>

        <h2>Rankings are the means; clicks are the result</h2>
        <p>
          Position is a leading indicator. What pays is the click. A page can climb two
          places and earn nothing because an AI answer sits above it, or hold steady while
          clicks rise because a better title earns them. RealRank ranks sites by verified
          clicks from Search Console for that reason;{" "}
          <Link href="/momentum-score">here&apos;s how the momentum score works</Link>. To
          find pages that rank but don&apos;t get clicked, run the{" "}
          <Link href="/dashboard/leaks">search-leak finder</Link> on your own data.
        </p>
      </>
    ),
  },
  {
    slug: "ahrefs-dr4-rewards-real-traffic",
    title: "Ahrefs DR4 now rewards real traffic. We've been measuring it all along.",
    description:
      "Ahrefs' new DR4 model, rolling out December 1, 2026, weights backlinks by the real organic traffic of the linking site — and launch directories are getting hammered. Here's what changed, why the badge-swap SEO play is losing its value, and what we found measuring organic traffic across indie sites.",
    date: "2026-11-08",
    updated: "2026-12-23",
    keywords: [
      "ahrefs dr4",
      "domain rating update",
      "dr4 directories",
      "directory backlinks dr4",
      "verified organic traffic",
      "indie seo 2026",
      "state of indie organic traffic",
    ],
    Body: () => (
      <>
        <p>
          On December 1, 2026, Ahrefs rolls out <strong>DR4</strong> — a new way of calculating
          Domain Rating — and it quietly rewrites the backlink-building playbook most indie
          founders have been running. The short version:{" "}
          <strong>a link now only counts for much if the site linking to you actually gets
          organic search traffic.</strong> If you&apos;ve been collecting directory badges to pump
          your DR, that strategy just lost most of its power.
        </p>
        <p>
          We have skin in this game — RealRank&apos;s own &quot;Featured on&quot; strip is a wall
          of launch-directory badges, and we&apos;ll feel this change like everyone else. So
          instead of pretending otherwise, here&apos;s an honest read of what changed, and why the
          thing DR4 now measures is the thing we&apos;ve measured from day one.
        </p>

        <h2>What actually changed in DR4</h2>
        <p>
          Per{" "}
          <A href="https://ahrefs.com/blog/domain-rating-dr4/">Ahrefs&apos; own announcement</A>,
          two things matter:
        </p>
        <ul>
          <li>
            <strong>Links are weighted by the linking site&apos;s organic traffic.</strong> DR4
            puts more weight on links from sites (and their subdomains) that Ahrefs estimates get
            real organic search traffic. A link from a site nobody finds on Google now counts for
            little.
          </li>
          <li>
            <strong>The pool of domains that can move your DR shrank by roughly half.</strong> Only
            about half as many domains influence DR4 as influenced DR3 — the low-traffic long tail
            mostly stopped counting.
          </li>
        </ul>
        <p>
          This isn&apos;t a penalty and it doesn&apos;t touch your Google rankings — DR is a
          third-party score, not a ranking factor. But if your DR drops on December 1 with no
          change to your backlinks, this is why.
        </p>

        <h2>Why launch directories got hit hardest</h2>
        <p>
          Here&apos;s the uncomfortable part for the indie launch scene. Most launch and badge
          directories have very little organic search traffic of their own — they&apos;re
          link-exchange networks, not destinations people search for. Under DR4, that means the
          links they hand out are worth a fraction of what they were. One widely-shared analysis
          found a directory&apos;s own DR fall <strong>from 71 to 24</strong> under the new model.
        </p>
        <p>
          So the classic indie SEO move — list on thirty directories, collect thirty badges,
          watch your DR climb — stops working for DR. (The badges still earn you{" "}
          <em>referral traffic and discovery</em>, which is reason enough to keep them; they just
          won&apos;t move your authority anymore.) We wrote before about how to think about this
          ecosystem in{" "}
          <Link href="/best/lol-directories">the .lol directory wave</Link> — DR4 is the moment the
          pure link-volume play ages out.
        </p>

        <h2>What we found measuring indie organic traffic</h2>
        <p>
          If DR4 now cares about real organic traffic, the obvious question is: how much organic
          traffic do indie sites actually get? We built a live report to answer exactly that, from
          verified Google Search Console clicks — not estimates:{" "}
          <Link href="/state-of-indie-organic-traffic">The State of Indie Organic Traffic</Link>.
        </p>
        <p>
          Two patterns stand out, and both matter for how you think about links:
        </p>
        <ul>
          <li>
            <strong>Most indie organic traffic is modest, and heavily concentrated.</strong> A
            small head of break-out sites holds the large majority of all organic clicks, with a
            long tail beneath. See the live median and the top-decile concentration in the report.
          </li>
          <li>
            <strong>A link from a trafficked site is worth more than ten from traffic-less ones.</strong>{" "}
            That was always true for referral value; DR4 makes it true for authority too. The
            sites worth getting a link from are the ones near the head of that distribution.
          </li>
        </ul>

        <h2>DR4 is converging on what we already measure</h2>
        <p>
          Read DR4 charitably and it&apos;s saying something simple: an endorsement from a site that
          real people visit is worth more than one from a site they don&apos;t. That&apos;s the
          same bet RealRank made from the start. We don&apos;t rank sites by votes, by spend, or by{" "}
          <Link href="/blog/verified-vs-estimated-traffic">third-party estimates</Link> — we rank
          them by <Link href="/about">verified organic momentum</Link>, measured from the clicks
          sites opt to share from Search Console. DR4 is third-party authority quietly moving toward
          the metric we&apos;ve been publishing all along.
        </p>

        <h2>What to do about your DR4</h2>
        <ul>
          <li>
            <strong>Build one linkable asset, not thirty directory listings.</strong> A piece of
            original data or research that trafficked blogs <em>want</em> to cite earns the kind of
            link DR4 rewards. (That&apos;s exactly why we published{" "}
            <Link href="/state-of-indie-organic-traffic">the traffic report</Link> — and why
            it&apos;s free to cite.)
          </li>
          <li>
            <strong>Earn links from sites that get organic traffic.</strong> Guest posts, expert
            quotes, and roundups on sites that themselves rank — quality and topical relevance over
            raw count.
          </li>
          <li>
            <strong>Keep the directory badges for what they&apos;re good at.</strong> Referral
            clicks and social proof, not DR. Don&apos;t rip them out; just stop expecting authority
            from them.
          </li>
          <li>
            <strong>Know your own real number.</strong> DR is a proxy; your verified organic clicks
            are the thing itself.{" "}
            <Link href="/login">Connect Search Console</Link> and see where you sit on the{" "}
            <Link href="/leaderboard">momentum board</Link>.
          </li>
        </ul>
        <p>
          The era of winning DR by volume is ending on December 1. The era of winning it by being a
          site people actually visit never does.{" "}
          <Link href="/state-of-indie-organic-traffic">See the numbers for yourself →</Link>
        </p>
        <h2>Update, December 1: what DR4 did to RealRank</h2>
        <p>
          DR4 is live, and we promised to be honest about our own number. RealRank&apos;s Domain
          Rating went <strong>from 11 to 34</strong>. That fits everything above: under DR4, links only
          count for much when they come from sites people actually visit, and about half of all
          domains stopped counting. A site whose links come from genuinely trafficked pages moves up
          when the noise drops out.
        </p>
        <p>
          The usual caveats apply. DR is a third-party score, not a Google ranking factor, so it
          doesn&apos;t change our traffic by itself, and it may still shift while the new model settles.
          What it does mean for makers: an <Link href="/submit">owner-verified listing</Link> on
          RealRank is a followed link from a site whose authority rose under DR4, while many launch
          directories&apos; fell.
        </p>
        <h2>Update, December 23: DR 57</h2>
        <p>
          Three weeks on, Ahrefs shows RealRank at <strong>DR 57</strong>, up from 34 on December 1 and 11
          before the change. Third-party trackers that follow DR day by day show the same steady climb
          through December. It&apos;s still one company&apos;s score, not a Google ranking factor, and it can
          move again. The current number is always on the <Link href="/submit">listing page</Link>.
        </p>
      </>
    ),
  },
  {
    slug: "where-to-launch-your-project-launch-directories",
    title: "Where to launch your project in 2026: a working map of the launch directories",
    description:
      "Launching is no longer one big day on one big site - it's a distributed launch across dozens of directories, each worth a backlink, a trickle of referral traffic, and a badge. Here's a practical map of the launch-directory landscape, how to run a launch across it without losing a weekend, and why a listing is a claim while a verified rank is proof.",
    date: "2026-10-13",
    keywords: [
      "where to launch a startup",
      "launch directories",
      "startup directories 2026",
      "product launch sites",
      "dofollow backlink directories",
      "indie hacker launch",
    ],
    Body: () => (
      <>
        <p>
          Launching a project used to mean one big day on one big site. You saved it up,
          you posted at 12:01am Pacific, and you refreshed for twelve hours. That still
          exists, but it&apos;s no longer the whole game. A modern launch is{" "}
          <strong>distributed</strong>: you submit to a long tail of smaller directories,
          each of which sends a trickle of referral traffic, hands you a backlink, and
          gives you a badge to show. Individually they&apos;re tiny. Together they&apos;re
          a launch.
        </p>
        <p>
          We know because we did it. The directories scrolling past in RealRank&apos;s
          &quot;Featured on&quot; strip are the ones we actually submitted to. This is the
          map we wish we&apos;d had before we started - what these sites are, how to work
          through them without losing a weekend, and the one thing a listing can&apos;t do
          that you&apos;ll still need.
        </p>

        <h2>Why launch directories still work</h2>
        <p>
          Three reasons, in order of how long the value lasts:
        </p>
        <ul>
          <li>
            <strong>Backlinks.</strong> Most of these directories give you a followed link
            back to your site when you list (or when you add their badge). One link is
            noise; thirty relevant links from launch and maker sites is a real, compounding
            SEO signal that keeps paying long after launch week.
          </li>
          <li>
            <strong>Referral traffic and discovery.</strong> Each directory has its own
            audience of makers, early adopters and other founders browsing for tools. The
            per-site numbers are small, but it&apos;s qualified traffic, and a few of them
            will convert or share.
          </li>
          <li>
            <strong>Social proof.</strong> The badges stack into a &quot;featured on&quot;
            row that tells a first-time visitor other people have already vetted you. It
            costs you a reciprocal link and buys you credibility.
          </li>
        </ul>
        <p>
          The honest caveat: none of these is a growth strategy on its own. The value is in
          the aggregate and in the backlinks that compound. Treat a launch sweep as a
          one-time foundation, not a channel you return to weekly.
        </p>

        <h2>The modern launch-directory map</h2>
        <p>
          The landscape sorts into a few rough types. Plenty of sites span more than one,
          but thinking in groups makes a launch sweep far faster to plan.
        </p>

        <p>
          <strong>Launch feeds and &quot;new this week&quot; boards.</strong> The closest
          thing to the classic launch-day format - you post, you appear in a dated feed,
          sometimes you get upvotes or a daily/weekly ranking.{" "}
          <A href="https://devhunt.org">DevHunt</A>,{" "}
          <A href="https://startupfa.me">Startup Fame</A>,{" "}
          <A href="https://twelve.tools">Twelve Tools</A>,{" "}
          <A href="https://www.superlaun.ch">Super Launch</A>,{" "}
          <A href="https://launchigniter.com">LaunchIgniter</A>,{" "}
          <A href="https://noonlaunch.com">Noonlaunch</A>,{" "}
          <A href="https://nicklaunches.com">Nick Launches</A>,{" "}
          <A href="https://letslaunch.today">LetsLaunch</A>,{" "}
          <A href="https://launchstreak.dev">Launch Streak</A>,{" "}
          <A href="https://bricklaun.ch">Brick Launch</A>,{" "}
          <A href="https://lemonlaunch.dev">LemonLaunch</A>,{" "}
          <A href="https://easylaunch.dev">EasyLaunch</A> and{" "}
          <A href="https://launchaf.com">LaunchAF</A> all live here.
        </p>

        <p>
          <strong>Curated tool and maker directories.</strong> Less about a launch moment,
          more about being catalogued where people browse by category over time.{" "}
          <A href="https://findly.tools">Findly.tools</A>,{" "}
          <A href="https://www.founder.best">Founder.best</A>,{" "}
          <A href="https://www.tinyshelf.co">tinyshelf</A>,{" "}
          <A href="https://www.foundrlist.com">FoundrList</A>,{" "}
          <A href="https://spacerrapps.com">SpacerrApps</A>,{" "}
          <A href="https://confettisaas.com">ConfettiSaaS</A>,{" "}
          <A href="https://codehype.ai">CodeHype</A>,{" "}
          <A href="https://swipetolaunch.com">SwipeToLaunch</A>,{" "}
          <A href="https://marketingdb.live">MarketingDB</A> and{" "}
          <A href="https://wired.business">Wired Business</A> are the kind you submit once
          and leave working in the background.
        </p>

        <p>
          <strong>SEO / dofollow badge directories.</strong> These lean explicitly into the
          backlink value - you add their badge, they give you a followed link, and
          verification is the badge itself.{" "}
          <A href="https://dang.ai">DANG!</A> and{" "}
          <A href="https://easydofollow.dev">EasyDoFollow</A> are the clearest examples. The
          trade is simple and fair: a link out from your footer for a link back from theirs.
        </p>

        <p>
          <strong>Alternative-finders.</strong> A newer, high-intent niche:{" "}
          <A href="https://findalternative.to">findalternative.to</A> catalogues projects by
          the established tool they replace, catching people who are actively shopping for a
          switch. If your product is &quot;a cheaper/simpler/open X,&quot; this is where that
          framing pays off. (We liked the model enough to build{" "}
          <Link href="/alternatives-to">our own alternatives directory</Link>.)
        </p>

        <h2>How to run a launch across them without losing a weekend</h2>
        <ol>
          <li>
            <strong>Write your assets once.</strong> Name, a one-line tagline, a 2-3
            sentence description, a square logo, one or two screenshots, and your links.
            Keep them in a single doc and paste - every directory asks for the same six
            things in a different order.
          </li>
          <li>
            <strong>Batch the submissions, stagger the backlinks.</strong> Submitting to
            twenty directories in an afternoon is fine. What you don&apos;t want is twenty
            brand-new footer links appearing on your site in the same hour - add the badges
            over a few days so the link profile looks like what it is: organic.
          </li>
          <li>
            <strong>Actually add the badges.</strong> The reciprocal link is the deal, and
            it&apos;s where most of the durable SEO value is. A &quot;featured on&quot; strip
            like the one at the bottom of our homepage is the natural home for them.
          </li>
          <li>
            <strong>Tag your links and watch referrals.</strong> Add a UTM to each
            submission so you can see which directories actually send humans, not just
            crawlers. Most won&apos;t move the needle; a couple will surprise you, and
            those are worth a second pass.
          </li>
        </ol>

        <h2>A listing is a claim. A rank is proof.</h2>
        <p>
          Here&apos;s the thing every one of these directories has in common, and it&apos;s
          the reason we built RealRank. The moment you submit, most of them hand you a badge
          - &quot;Featured on,&quot; &quot;Launched on,&quot; &quot;Verified on.&quot; That
          badge proves exactly one thing: you filled out a form. It says nothing about
          whether the project gets traffic. And after the launch dust settles, that&apos;s
          the only question anyone - an investor, a customer, an acquirer - actually asks.
        </p>
        <p>
          RealRank is the directory for the answer to that question. You{" "}
          <Link href="/submit">list your project free in under a minute</Link>, the same as
          anywhere else - a permanent link, a spot on the directory, a badge. But you can
          also <Link href="/login">connect Google Search Console</Link> (read-only) and let
          your <em>verified</em> organic clicks rank you on a public board that no one can
          buy their way onto. A listing says you launched. A verified rank says it worked.
        </p>
        <p>
          So run the sweep - all of it. Submit to the feeds, get catalogued in the
          directories, collect the badges, earn the backlinks. Then come{" "}
          <Link href="/submit">list on RealRank</Link> too, watch the newest projects land
          on the <Link href="/launches">launches feed</Link>, and when you&apos;re ready to
          turn &quot;we launched&quot; into &quot;here&apos;s the proof,&quot; connect your
          Search Console and claim a rank you didn&apos;t have to pay for.
        </p>
      </>
    ),
  },
  {
    slug: "free-alternatives-to-the-tools-you-pay-for",
    title: "Free, independent alternatives to the tools you already pay for",
    description:
      "A growing directory of indie projects that set out to replace the expensive, closed tools — self-declared, owner-verified with a badge, and listed free on RealRank. How the directory works, and why it's deliberately not a traffic ranking.",
    date: "2026-10-05",
    keywords: [
      "free alternatives",
      "open source alternatives",
      "indie SaaS alternatives",
      "alternative to",
      "indie maker directory",
    ],
    Body: () => (
      <>
        <p>
          Every popular tool spawns a wave of leaner, cheaper, often open-source
          alternatives built by indie makers. The hard part is finding them — they don&apos;t
          have the marketing budget to outrank the incumbent they&apos;re replacing. So we
          added a simple directory: projects list themselves free and say which tool they&apos;re
          an alternative to. You can browse the whole thing from{" "}
          <Link href="/alternatives-to">alternatives to popular tools</Link>.
        </p>
        <h2>How a project gets listed</h2>
        <p>
          Listing is free, with one condition: the project has to add a RealRank badge to its
          own site. We check for it before the listing goes live, so every entry is
          owner-verified — a real person who controls the site put it there. It&apos;s a
          reciprocal link, not a paid placement, and it keeps the directory free of drive-by
          spam. If you&apos;ve built something, you can{" "}
          <Link href="/submit">list it in under a minute</Link> and name the tool it replaces.
        </p>
        <h2>Why this is a directory, not a ranking</h2>
        <p>
          It would be easy to slap numbers on these and call it a &quot;top 10,&quot; but that
          would quietly undo the one thing RealRank is strict about. Our{" "}
          <Link href="/leaderboard">main leaderboard</Link> ranks sites only by{" "}
          <strong>verified</strong> Google Search Console clicks — real, measured organic
          momentum that no one can buy or fake. The alternatives directory is a different,
          lighter thing: a self-declared list, useful for discovery, honest about what it is.
          A project that wants to prove it&apos;s genuinely growing can{" "}
          <Link href="/login">connect Search Console</Link> and earn a verified, ranked spot.
        </p>
        <h2>Finding an alternative</h2>
        <p>
          Start from the tool you want to replace on the{" "}
          <Link href="/alternatives-to">directory index</Link>, open its page, and you&apos;ll
          see the indie projects taking it on. Each links straight out to the real product —
          no interstitials, no affiliate gymnastics. If the alternative you know about
          isn&apos;t there yet, the maker just hasn&apos;t listed it; point them our way.
        </p>
      </>
    ),
  },
  {
    slug: "similarweb-alternative-verified-traffic",
    title: "Free SimilarWeb alternatives in 2026 (and the one that's exact for your own site)",
    description:
      "The best free SimilarWeb alternatives, honestly compared: which free tools estimate any site's traffic, which measure your own exactly, and how to get SimilarWeb-style data for free without trusting a guess.",
    date: "2026-09-22",
    updated: "2026-11-10",
    keywords: [
      "free SimilarWeb alternative",
      "SimilarWeb free alternatives",
      "SimilarWeb free",
      "how to get SimilarWeb for free",
      "SimilarWeb alternative",
      "free website traffic checker",
      "verified organic traffic",
    ],
    Body: () => (
      <>
        <p>
          People reach for SimilarWeb to answer two very different questions:{" "}
          <em>&quot;how much traffic does a site I don&apos;t own get?&quot;</em> and{" "}
          <em>&quot;how much traffic does <strong>my</strong> site get?&quot;</em> The free
          alternatives split the same way. Some estimate any site, with the same caveats as
          SimilarWeb itself. Others measure your own site exactly, for free. Pick by the
          question you are asking.
        </p>

        <h2>Can you get SimilarWeb for free?</h2>
        <p>
          Partly. SimilarWeb has a free tier and a browser extension that show headline
          estimates - total visits, traffic sources, top countries - for most sites, with the
          deeper reports kept behind its paid plans. For a quick look at a big site, that is
          often enough. For anything small, remember what the number is: an estimate
          extrapolated from a browsing panel, not a measurement.
        </p>

        <h2>Free alternatives for estimating any site&apos;s traffic</h2>
        <p>
          These all model traffic for sites you don&apos;t control. They are useful for
          sizing competitors and markets, and they share SimilarWeb&apos;s weakness: the
          smaller the site, the rougher the guess.
        </p>
        <ul>
          <li>
            <strong>Ahrefs&apos; free traffic checker</strong> - estimates a site&apos;s
            organic search traffic and its top pages from Ahrefs&apos; keyword rankings. Good
            for the SEO slice specifically; it does not try to count direct or social visits.
          </li>
          <li>
            <strong>Semrush (free account)</strong> - a limited number of free lookups per day
            in its domain overview, with estimated organic and paid traffic.
          </li>
          <li>
            <strong>Ubersuggest (free searches)</strong> - a few free daily lookups showing
            estimated organic traffic and ranking keywords. Simple, and fine for a first look.
          </li>
        </ul>
        <p>
          A useful habit: check the same site in two of them. When independent estimators
          disagree by 2-3x - common for small sites - neither number deserves much weight.
        </p>

        <h2>Free alternatives for your own site (exact, not estimated)</h2>
        <p>
          For a site you own, you don&apos;t need an estimate at all.
        </p>
        <ul>
          <li>
            <strong>Google Search Console</strong> - free, from Google, and the source of truth
            for your organic search clicks, impressions and queries.
          </li>
          <li>
            <strong>Google Analytics or a privacy-first analytics tool</strong> - your total
            visits across every channel, measured on your own pages.
          </li>
          <li>
            <strong>RealRank</strong> - free. It reads your verified Search Console clicks
            (read-only) and ranks you against every other site that has done the same, so a
            comparison is measurement against measurement rather than one panel guess against
            another. It is the closest thing to SimilarWeb&apos;s &quot;how do I stack
            up?&quot; view without estimates - see the{" "}
            <Link href="/best/fastest-growing">fastest-growing websites</Link> for what that
            looks like.
          </li>
        </ul>

        <h2>Why estimates miss on small sites</h2>
        <p>
          SimilarWeb and its peers don&apos;t see your server logs or your analytics. They
          model a clickstream panel - browsing data from extensions, apps and partners - and
          extrapolate to the whole web. For sites with millions of visits that is directional
          and often close. For the long tail, where almost every indie and early-stage SaaS
          site lives, the panel barely samples you, which is why founders routinely see a
          figure{" "}
          <Link href="/is-my-traffic-real">off by 30-80% in either direction</Link> from what
          they know is true.
        </p>
        <p>
          That matters most when you want to <em>show</em> your traffic - to an investor, a
          customer, a marketplace or a timeline full of strangers. An estimate can&apos;t be
          audited, so a skeptical reader discounts it. A verified click count can be checked,
          so it counts as proof. You can test the gap with{" "}
          <Link href="/is-my-traffic-real">Is my traffic real?</Link>, then{" "}
          <Link href="/login">connect Search Console</Link> to publish the real figure.
        </p>

        <h2>Where RealRank is not a SimilarWeb replacement</h2>
        <p>
          To be clear about scope: RealRank only ever shows verified numbers from sites that
          connected their own Search Console. It cannot tell you a competitor&apos;s traffic
          unless that competitor chose to prove it publicly. For a rough read on a rival, an
          estimator is still the tool for the job - held loosely.
        </p>
        <p>
          So match the tool to the question. Estimating the competition: SimilarWeb&apos;s
          free tier or one of the estimators above, cross-checked. Knowing or proving your own
          traffic: your verified Search Console clicks, free, on the{" "}
          <Link href="/leaderboard">RealRank board</Link>. For the deeper why, see{" "}
          <Link href="/blog/verified-vs-estimated-traffic">
            verified traffic vs estimated traffic
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    slug: "ahrefs-traffic-alternative-verified-clicks",
    title: "The verified alternative to Ahrefs' organic traffic estimate",
    description:
      "Ahrefs' organic traffic number is modelled from keyword rankings times search volume times a click-through curve. It's a smart estimate, not a measurement. Here's the verified alternative for your own site, and when to keep using Ahrefs anyway.",
    date: "2026-09-20",
    updated: "2026-12-11",
    keywords: [
      "is there a free version of ahrefs",
      "Ahrefs alternative",
      "Ahrefs traffic accuracy",
      "organic traffic estimate",
      "verified traffic",
      "search console clicks",
    ],
    Body: () => (
      <>
        <p>
          Ahrefs is a genuinely excellent tool, and the &quot;Organic traffic&quot; number
          on a Site Explorer page is one of the most quoted figures in SEO. It is also, for
          your own site, the wrong number to quote - because it is a model, not a
          measurement. If you want the real figure, there is a free verified alternative.
        </p>
        <h2>What the Ahrefs traffic number really is</h2>
        <p>
          Ahrefs does not observe your visitors. It knows which keywords your pages rank for
          (from its own crawl and index), estimates the monthly search volume of each
          keyword, and applies a click-through-rate curve by position to guess how many of
          those searches become clicks. Sum that across all your ranking keywords and you
          get an <em>estimated</em> organic traffic figure. It is a clever chain of
          estimates, and every link in the chain has error: keyword volumes are themselves
          modelled, CTR curves vary wildly by intent and SERP layout, and Ahrefs cannot see
          the long-tail queries that never show up in its keyword database. The result can
          be reasonable for big informational sites and badly off for a product site whose
          traffic concentrates on a few branded or transactional terms.
        </p>
        <h2>The verified alternative: what Google already counted</h2>
        <p>
          Google Search Console has the number Ahrefs is trying to approximate, because it
          counts your organic clicks directly, including all the long-tail queries Ahrefs
          never sees. Connect it read-only and you replace the modelled estimate with the
          measured total. RealRank uses exactly that verified figure to rank you, so instead
          of &quot;Ahrefs thinks you get about X&quot; you get &quot;Google recorded X, and
          here is where that puts you.&quot; You can see how far your own estimate strays
          with <Link href="/is-my-traffic-real">Is my traffic real?</Link> and then{" "}
          <Link href="/login">publish the verified number</Link>.
        </p>
        <p>
          This matters most the moment you use the number as evidence. An Ahrefs screenshot
          is easy to wave away - the reader knows it is an estimate, and they know you picked
          the flattering view. A verified click count on a public{" "}
          <Link href="/leaderboard">momentum board</Link> is not something you can tune, so it
          reads as proof rather than marketing.
        </p>
        <h2>Is there a free version of Ahrefs?</h2>
        <p>
          Yes, for sites you own. <A href="https://ahrefs.com/webmaster-tools">Ahrefs Free</A>{" "}
          (it used to be called Ahrefs Webmaster Tools) gives you Site Explorer, Site Audit and
          web analytics for any website you verify, with monthly limits. What it won&apos;t do
          is analyse sites you don&apos;t own; competitor research needs a paid plan. You
          don&apos;t need workarounds like virtual cards to cycle free trials, which break
          Ahrefs&apos; terms and can get the account closed. Verify your own site for free,
          and pair it with Search Console for the clicks Ahrefs can only estimate.
        </p>
        <h2>When to keep using Ahrefs</h2>
        <p>
          The verified alternative replaces the traffic <em>estimate</em>, not Ahrefs itself.
          Backlink analysis, keyword research, rank tracking, content gap analysis, auditing
          competitors you have no access to - that is Ahrefs&apos; home turf and RealRank does
          none of it. The honest division of labour: use Ahrefs to find opportunities and
          study sites you cannot connect, and use your verified Search Console clicks to state
          - and prove - what your own site actually earns. If you want to turn Ahrefs&apos;
          &quot;opportunity&quot; view into action, the{" "}
          <Link href="/dashboard/leaks">search-leak finder</Link> does the same last-mile job
          on your real data.
        </p>
      </>
    ),
  },
  {
    slug: "semrush-traffic-alternative-verified",
    title: "A verified alternative to Semrush Traffic Analytics",
    description:
      "Semrush Traffic Analytics estimates visits from panel and machine-learning models, so it will never match your own analytics exactly. For your own site, here's the free verified alternative - and a clear line on what Semrush still does that it can't.",
    date: "2026-09-18",
    keywords: [
      "Semrush alternative",
      "Semrush Traffic Analytics accuracy",
      "verified traffic",
      "organic clicks",
      "free traffic tool",
    ],
    Body: () => (
      <>
        <p>
          Semrush Traffic Analytics is designed to estimate any domain&apos;s visits, which
          is exactly why it will never agree with your own analytics. That is not a bug; a
          model built to guess about sites it cannot access is doing a different job than a
          tool that counts the site it can. For your own domain, the counting tool wins, and
          it is free.
        </p>
        <h2>Why the Semrush number and your real number never match</h2>
        <p>
          Traffic Analytics blends clickstream panels, machine-learning models and other
          third-party signals to approximate visits, sources and engagement for domains
          Semrush has no direct measurement of. Like every panel-based estimator, its
          accuracy scales with your size: the bigger and more mainstream the site, the more
          the panel has to work with. For a new SaaS, a niche tool, or an indie project, the
          panel sees a handful of your sessions at best, so the &quot;visits&quot; figure is
          an extrapolation with a wide error bar. Comparing that against your own numbers is
          comparing an estimate with a measurement, and the two are not supposed to line up.
        </p>
        <h2>The alternative for your domain: verified clicks, ranked</h2>
        <p>
          You already have the measurement Semrush is approximating. Google Search Console
          records your organic clicks; a read-only connection surfaces the exact total, and
          RealRank ranks you on it. Nothing is modelled, nothing is extrapolated - it is the
          number Google counted, shown on a public board where every other listing was
          verified the same way. Check your own gap with{" "}
          <Link href="/is-my-traffic-real">Is my traffic real?</Link>, then{" "}
          <Link href="/login">connect Search Console</Link> to make it official. If you want
          the maths behind the ranking, the{" "}
          <Link href="/momentum-score">momentum calculator</Link> shows exactly how a
          verified click count becomes a score.
        </p>
        <h2>What Semrush still does that this doesn't</h2>
        <p>
          Keep Semrush for the jobs that need an estimate of things you cannot measure:
          sizing a competitor, researching a keyword universe, auditing a domain you have no
          login for, planning against a market. RealRank deliberately refuses to estimate,
          so it has nothing to say about sites that have not connected their own data. Think
          of them as opposite tools for opposite questions: Semrush for informed guesses
          about the outside world, verified Search Console clicks for the truth about your
          own. When the number is going to be used as proof rather than research, the
          verified one is the only one worth publishing. The broader argument lives in{" "}
          <Link href="/blog/verified-vs-estimated-traffic">
            verified traffic vs estimated traffic
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    slug: "every-realrank-tool-explained",
    title: "Every tool on RealRank, and exactly what each one does",
    description:
      "A field guide to the whole RealRank toolkit: the free calculators, the leaderboard and its views, the proof surfaces you can embed, the dashboard tools that read your Search Console, and the machine-readable board for AI agents. What each tool takes in, what it gives back, and when to reach for it.",
    date: "2026-09-21",
    keywords: [
      "RealRank tools",
      "momentum calculator",
      "organic traffic tools",
      "search console tools",
      "verified traffic leaderboard",
    ],
    Body: () => (
      <>
        <p>
          RealRank is one stubborn idea expressed as a dozen small tools: rank
          websites by organic-search clicks that <strong>Google itself verifies</strong>,
          and never by a number someone typed in. Around that idea sits a toolkit -
          some of it free and login-free, some of it unlocked when you connect Search
          Console. This is the full field guide. For each tool you get what it takes
          in, what it hands back, and the moment it earns its place.
        </p>
        <p>
          One thing ties all of them together, so it is worth saying once up front.
          A third-party estimate (SimilarWeb, Ahrefs, Semrush) is modelled from
          sampled panels and is routinely off by{" "}
          <Link href="/is-my-traffic-real">30-80% in either direction</Link>. A
          screenshot is a cropped, best-day, un-auditable image. Google Search Console
          clicks are your own measured clicks, pulled over a read-only connection. That
          is the only input RealRank trusts, and every tool below is a different lens on
          it.
        </p>

        <h2>The free calculators (no login, nothing published)</h2>
        <p>
          These four run entirely on numbers you type in. Nothing is saved, nothing goes
          public, and you do not need an account. They exist so you can see where you
          stand before deciding whether to connect anything.
        </p>
        <p>
          <strong>
            <Link href="/momentum-score">Momentum calculator</Link>
          </strong>{" "}
          is the one that mirrors the board&apos;s actual maths. You enter your Search
          Console clicks for the last 7 days and the last 28 days. It compares your
          recent daily rate (the 7-day window) against your prior daily rate (days 8
          through 28, so it is a like-for-like 7-versus-21 comparison), then produces a
          momentum score of{" "}
          <em>(1 + growth rate) x log10(7-day clicks + 1) x 100</em>. The log term
          rewards volume with diminishing returns, and the growth multiplier is what lets
          a small, fast-rising site out-score a bigger, flat one. It is the same formula
          the leaderboard uses, so the number you get here is the number you would land
          on if you published.
        </p>
        <p>
          <strong>
            <Link href="/momentum-score">Momentum calculator</Link>
          </strong>{" "}
          takes the same two inputs and turns them into a single shareable letter grade,
          from A+ down to F, based on your week-over-prior growth. It is built to be
          screenshot-and-post friendly: a grade is easier to brag about (or commiserate
          over) than a raw ratio, and it funnels toward a <em>verified</em> grade on the
          board rather than a self-reported one.
        </p>
        <p>
          <strong>
            <Link href="/is-my-traffic-real">Is my traffic real?</Link>
          </strong>{" "}
          answers the question the whole site is named after. Enter what a third-party
          tool estimates for your monthly organic visitors, then enter your verified
          28-day clicks, and it shows you the gap as a percentage. Most of the time the
          estimate is inflated, and seeing the overstatement in plain numbers is the
          fastest way to understand why RealRank refuses to rank on estimates at all.
        </p>
        <p>
          <strong>
            <Link href="/report-card">Report card</Link>
          </strong>{" "}
          rolls your numbers into a single shareable scorecard - momentum, growth and
          volume in one card designed to be posted. Think of it as the calculators&apos;
          output dressed for an audience.
        </p>

        <h2>The leaderboard and its views</h2>
        <p>
          The board is the product, and it has more than one way to be read. Every view
          below draws from the same verified data and refreshes every 24 hours, so the
          numbers never disagree with each other.
        </p>
        <p>
          <strong>
            <Link href="/leaderboard">The leaderboard</Link>
          </strong>{" "}
          ranks by momentum by default: growth velocity, last 7 days against the prior
          21. Flip it to the <em>Volume</em> view and it ranks by total organic clicks
          over the last 28 days instead - useful when you want raw size rather than
          direction. Sites that have connected but have no clicks in the window yet are
          not hidden; they sit at the bottom in a &quot;warming up&quot; state so a fresh
          site is visible the moment it joins.
        </p>
        <p>
          <strong>
            <Link href="/launches">Launches</Link>
          </strong>{" "}
          is the board read as a launch feed: the newest verified sites next to this
          week&apos;s fastest climbers. It is where a just-connected site shows up first,
          and unlike a pay-to-list directory, the position is decided by real clicks, not
          who paid to sit at the top.
        </p>
        <p>
          <strong>
            <Link href="/movers">Movers &amp; Shakers</Link>
          </strong>{" "}
          surfaces movement rather than absolute position: who climbed, who slipped, and
          who is brand new since the last refresh. It reuses the same per-site rank
          change the main board shows, so &quot;up 12 places&quot; means the same thing
          everywhere.
        </p>
        <p>
          <strong>
            <Link href="/underdogs">Underdogs</Link>
          </strong>{" "}
          is the &quot;punching above their weight&quot; cut: low-authority domains
          (Domain Rating of 5 or under) that are ranking well on verified momentum
          anyway. It ranks by momentum earned per unit of authority, so a DR 3 site
          out-clicking a DR 61 incumbent is exactly the story it tells. Authority is only
          ever context here, never a ranking input.
        </p>
        <p>
          <strong>
            <Link href="/founding">Founding</Link>
          </strong>{" "}
          tracks a one-time program: the first 50 sites to join keep a permanent Founder
          badge. The page shows how many founding spots are claimed and how many remain.
          It is the one place on the board where being early is itself the reward.
        </p>
        <p>
          <strong>
            <Link href="/stats">Stats</Link>
          </strong>{" "}
          zooms out from individual sites to the whole board: an anonymized benchmark of
          median growth, the share of sites growing versus declining, and the fastest
          verified movers, alongside RealRank&apos;s own first-party traffic. Conclusions
          are aggregated, so it is a read on the market without exposing any single
          site&apos;s raw numbers.
        </p>
        <p>
          Prefer your own vertical? The category boards (SaaS, ecommerce, media and the
          rest) are the same ranking scoped to one type of site, so you are compared with
          peers rather than the entire internet.
        </p>

        <h2>Proof you can show anywhere</h2>
        <p>
          A ranking is only useful if you can point at it. These surfaces turn your
          verified position into something you can link, compare and embed.
        </p>
        <p>
          <strong>Site profiles and rank cards</strong> give every listed site a public
          page with its verified momentum, a timeline of how it has moved, its clicks and
          its Domain Rating for context. It is the link you send when someone asks
          &quot;how do I know that number is real?&quot;
        </p>
        <p>
          <strong>Head-to-head compare</strong> puts two sites side by side on the same
          verified metrics - momentum, clicks and DR - so a comparison is settled on
          measured clicks instead of vibes or duelling screenshots.
        </p>
        <p>
          <strong>The embeddable badge and widget</strong> put your live verified number
          on your own site or README. Because it reads from the same source as the board,
          it updates as your traffic does, and a reader can click through to your profile
          to check it. It is a screenshot that can never go stale or be faked.
        </p>

        <h2>The dashboard tools (after you connect Search Console)</h2>
        <p>
          Connecting Google Search Console is read-only - RealRank requests only the{" "}
          <code>webmasters.readonly</code> scope, so it can read your clicks and nothing
          else. Once connected, two tools go beyond ranking and start finding you traffic.
        </p>
        <p>
          <strong>
            <Link href="/dashboard/leaks">Search-leak finder</Link>
          </strong>{" "}
          reads your real per-query impressions and clicks to show where organic traffic
          leaks before it reaches you: queries stuck just off page one, and rankings that
          earn impressions but not the click. These are the highest-leverage fixes in SEO
          because the demand is already there - you are losing it at the last step.
        </p>
        <p>
          <strong>
            <Link href="/dashboard/channels">Channels</Link>
          </strong>{" "}
          answers a different question: which marketing channels actually bring paying
          customers. It pairs tracking links with Stripe so a click can be followed all
          the way to revenue, then ranks your channels by money and efficiency rather than
          raw traffic. It is the one tool here that is about dollars, not clicks.
        </p>

        <h2>Getting found by machines</h2>
        <p>
          <strong>
            <Link href="/agent-visibility">Agent visibility</Link>
          </strong>{" "}
          and the accompanying MCP endpoint expose the board in a machine-readable form,
          so AI agents and assistants can cite verified rankings directly rather than
          scraping a page or trusting an estimate. As more discovery happens through
          agents instead of blue links, a verified, structured record of who actually gets
          traffic becomes something those agents can quote.
        </p>

        <h2>The signals under the hood</h2>
        <p>
          Two more things run quietly behind the tools above. <strong>Domain Rating</strong>{" "}
          (via Open PageRank, on a 0 to 10 scale) appears as a context chip on the board
          and on profiles. It is deliberately never part of the ranking - it is there so
          you can see, at a glance, when a small-authority site is beating a big one on
          real clicks. And <strong>outbound-click tracking</strong> now measures how often
          visitors click through from a board row to the listed site, a first-party
          engagement signal RealRank owns outright, laying the groundwork for a future
          &quot;most visited&quot; view.
        </p>

        <h2>The throughline</h2>
        <p>
          Every tool on this page is the same conviction viewed from a different angle.
          The calculators let you estimate the number privately. The board and its views
          rank it publicly. The profiles, comparisons and badge let you prove it to
          anyone. The dashboard tools help you grow it. And the agent endpoint makes it
          legible to the machines doing more of the discovering. The scarce thing on the
          modern web is not a website - it is proof that one gets traffic. RealRank is the
          toolkit for showing that proof, one verified click at a time. When you are
          ready, <Link href="/login">connect Search Console</Link> and claim your spot.
        </p>
      </>
    ),
  },
  {
    slug: "prove-your-site-gets-traffic",
    title: "Anyone can vibe-code a site now. Proving it gets traffic is the new flex.",
    description:
      "AI made shipping a website trivial, so \"I built it\" stopped being impressive. The scarce, valuable thing now is verified proof that your site actually gets organic traffic. Here's why, and how to show it.",
    date: "2026-09-04",
    keywords: [
      "vibe coding",
      "AI built websites",
      "verified organic traffic",
      "proof of traffic",
      "indie hackers",
    ],
    Body: () => (
      <>
        <p>
          Eighteen months ago, shipping a polished web app took a small team and a
          few weeks. Today one person and an AI ship one before lunch. That is
          genuinely wonderful - and it has quietly broken something.
        </p>
        <p>
          When everyone can ship, <strong>&quot;I built it&quot; stops being
          impressive.</strong> Your timeline is full of launches. Half of them look
          identical because they came out of the same tools. The scarce thing is no
          longer the build. It&apos;s the answer to the only question that matters:{" "}
          <em>does anyone actually show up?</em>
        </p>
        <h2>Screenshots are noise now</h2>
        <p>
          The old flex was a dashboard screenshot - &quot;we hit 100k visitors 🚀&quot;.
          Nobody believes those anymore, and they&apos;re right not to. A screenshot
          is a cropped, best-day, un-auditable image. Third-party estimators like
          SimilarWeb or Ahrefs aren&apos;t much better; they model traffic from
          sampled panels and are routinely off by{" "}
          <Link href="/is-my-traffic-real">30-80% in either direction</Link>. When the
          number can&apos;t be checked, a skeptical reader rounds it down to zero.
        </p>
        <h2>Why organic traffic is the honest signal</h2>
        <p>
          Paid traffic can be bought. A viral spike is a moment, not a trend. But
          organic search traffic is <strong>durable demand</strong> - real people
          searching for the thing you made, and finding you, week after week. It&apos;s
          the closest thing to proof that your product has a reason to exist. And
          crucially, it&apos;s <strong>verifiable</strong>: Google Search Console is
          Google&apos;s own count of the clicks your pages earned from search. You
          can&apos;t inflate your own Search Console.
        </p>
        <h2>The new flex: a rank you can&apos;t fake</h2>
        <p>
          That&apos;s the whole idea behind RealRank. You connect Search Console
          (read-only), and your <em>verified</em> organic clicks rank you on a public
          board. No screenshots, no estimates, no paying for position. And because the
          board is ranked by <Link href="/momentum-score">momentum</Link> - how fast
          you&apos;re growing, not how big you are - a two-week-old app that&apos;s
          climbing can sit above a bloated incumbent that&apos;s flat.
        </p>
        <p>
          If you&apos;re shipping fast, this is the receipt. Curious where you&apos;d
          land? <Link href="/momentum-score">Check your momentum score</Link> in ten
          seconds, or{" "}
          <Link href="/login">connect Search Console</Link> and claim a{" "}
          <Link href="/founding">founding spot</Link> while the board is still small.
          In a web full of sites that look real, being the one that can prove it is the
          only flex left.
        </p>
      </>
    ),
  },
  {
    slug: "your-traffic-screenshot-means-nothing",
    title: "Your traffic screenshot means nothing (and everyone already knows it)",
    description:
      "A cropped analytics screenshot proves nothing - it's the easiest number in tech to fake or cherry-pick. Here's why verified traffic is becoming the only metric people trust, and what to show instead.",
    date: "2026-09-03",
    keywords: [
      "verified traffic",
      "traffic screenshot",
      "similarweb accuracy",
      "google search console",
      "proof of traffic",
    ],
    Body: () => (
      <>
        <p>
          You&apos;ve seen the post: a founder drops a screenshot of a spiky analytics
          chart, &quot;insane month 🤯&quot;, thousands of likes. Be honest about your
          first reaction. It probably wasn&apos;t admiration - it was{" "}
          <em>&quot;sure, on your best day, with bots, and which tool is that
          anyway?&quot;</em>
        </p>
        <p>
          That reflex is correct, and it&apos;s why screenshots have quietly stopped
          working as proof.
        </p>
        <h2>A screenshot is the easiest number to fake</h2>
        <p>
          Not even fake, usually - just <em>flattered</em>. You can pick the best
          7-day window. You can show sessions instead of users, or lump direct and
          referral in with organic. You can screenshot a tool that counts bot hits. And
          if someone really wants to lie, editing a number in dev tools takes fifteen
          seconds. The reader knows all of this, so a screenshot carries almost no
          weight in the moments that count - raising, selling, landing a big customer,
          getting a partner to take you seriously.
        </p>
        <h2>Estimates aren&apos;t proof either</h2>
        <p>
          &quot;Fine,&quot; you say, &quot;SimilarWeb says I get 40k a month.&quot; But
          SimilarWeb, Ahrefs and Semrush don&apos;t see your traffic - they model it
          from clickstream panels and keyword math, then extrapolate. For small and
          mid-size sites those guesses swing wildly. Enter your real numbers next to
          theirs and{" "}
          <Link href="/is-my-traffic-real">watch the gap</Link>; it&apos;s often 50%+.
          An estimate is someone else&apos;s guess about you. That&apos;s not evidence.
        </p>
        <h2>What actually counts as proof</h2>
        <p>
          One number can&apos;t be flattered or guessed: the clicks Google itself
          recorded for you. Google Search Console is Google&apos;s own ledger of how
          many times someone clicked through to your site from search. Pull it
          read-only and you have a figure you can put in front of an investor or an
          acquirer without a caveat - the same way{" "}
          <A href="https://trustmrr.com/">TrustMRR</A> made verified Stripe revenue the
          norm for founders who used to just claim an MRR.
        </p>
        <h2>Show a badge, not a screenshot</h2>
        <p>
          RealRank turns that verified number into something you can actually show:
          a public rank and a{" "}
          <Link href="/#leaderboard">live badge</Link> that updates itself and links
          back to a profile anyone can inspect. It&apos;s the difference between
          telling someone you&apos;re growing and letting them check.{" "}
          <Link href="/login">Connect Search Console</Link>, publish your verified
          traffic, and stop asking people to take your word for it.
        </p>
      </>
    ),
  },
  {
    slug: "best-time-to-join-a-leaderboard-is-when-its-empty",
    title: "The best time to get on a leaderboard is while it's empty",
    description:
      "Everyone waits for a leaderboard to be big before they join. That's backwards. The empty board is the opportunity - here's the case for going early.",
    date: "2026-09-02",
    keywords: [
      "founding member",
      "early adopter",
      "leaderboard",
      "indie hacker growth",
      "first mover",
    ],
    Body: () => (
      <>
        <p>
          There&apos;s a instinct that kicks in when you land on a new leaderboard with
          a handful of sites on it: <em>&quot;I&apos;ll come back when it&apos;s
          bigger.&quot;</em> It feels sensible. It&apos;s exactly backwards.
        </p>
        <h2>Empty is leverage, not a red flag</h2>
        <p>
          A full board is a crowded race - hundreds of sites, and cracking the top is
          hard. An empty one is wide open. The same effort that buys you rank #340 in a
          year buys you <strong>rank #3 today</strong>. And on a board ranked by{" "}
          <Link href="/momentum-score">momentum</Link> rather than raw size, you
          don&apos;t even need big numbers - you need to be moving. A small site
          growing fast wins now.
        </p>
        <h2>Early status compounds</h2>
        <p>
          Being early isn&apos;t just an easier climb; it&apos;s a permanent marker.
          The first sites on RealRank become{" "}
          <Link href="/founding">founding members</Link> with a badge that sticks - the
          &quot;I was here first&quot; that you can&apos;t buy later at any price.
          And every visitor the board picks up as it grows discovers <em>you</em>,
          sitting near the top, for free.
        </p>
        <h2>The honest version</h2>
        <p>
          Yes, the board is small right now. That&apos;s the trade: you get in before
          it&apos;s obvious, the way the good spots always work. The people who joined
          the directories, communities and boards that later mattered didn&apos;t wait
          for proof they were worth joining - they were early, and that&apos;s why it
          paid.
        </p>
        <p>
          If your site gets any organic traffic at all, you can be on the board in
          about a minute. <Link href="/login">Connect Search Console</Link>, claim a{" "}
          <Link href="/founding">founding spot</Link>, and let a quiet board do the
          quiet work of putting you near the top before everyone else shows up.
        </p>
      </>
    ),
  },
  {
    slug: "outbid-lol-explained",
    title: "Outbid.lol, explained: the $178K pay-to-rank board that started the .lol craze",
    description:
      "How Jonathan Wilke's outbid.lol turned a three-hour side project into a viral pay-to-rank leaderboard - and why it kicked off the .lol directory wave of 2026.",
    date: "2026-08-26",
    keywords: ["outbid.lol", "Jonathan Wilke", "pay to rank", ".lol directory", "leaderboard"],
    Body: () => (
      <>
        <p>
          In August 2026 a single-page website called{" "}
          <A href="https://outbid.lol/">outbid.lol</A> did something most SaaS
          products never manage: it became the most-shared link in indie tech
          within a day. The builder, German indie hacker{" "}
          <strong>Jonathan Wilke</strong> (also behind supastarter), reportedly
          put it together in about three hours.
        </p>
        <h2>The mechanic: pay $1 more, take the top spot</h2>
        <p>
          Outbid.lol threw out algorithms and ad auctions for one blunt rule:
          whoever pays one dollar more than the current leader takes the #1
          position on a public board. That&apos;s it. The result was a live,
          real-money game of king-of-the-hill that funded startups and solo
          developers couldn&apos;t stop playing.
        </p>
        <p>
          The numbers got absurd fast. Multiple write-ups reported roughly{" "}
          <strong>$178,000 in 77 hours</strong> (
          <A href="https://superframeworks.com/articles/outbid-lol-viral-launch">SuperFrameworks</A>
          ), more than 200,000 visitors in the first 24 hours, and an unsolicited
          acquisition offer before day one was over (
          <A href="https://automatio.ai/articles/dev-tools/inside-outbid-lol-the-pay-to-rank-board-taking-over-tech">automatio.ai</A>
          ).
        </p>
        <h2>Why it spread</h2>
        <p>
          Three ingredients: it was <strong>public</strong> (everyone could see
          the ranking), <strong>competitive</strong> (your rank could be taken at
          any moment), and <strong>shareable</strong> (&quot;I&apos;m #1&quot; is
          irresistible). Teams started monitoring the board minute by minute to
          protect the referral traffic a top spot sent them.
        </p>
        <h2>The catch with pay-to-rank</h2>
        <p>
          Pay-to-rank is a brilliant monetization gag, but the ranking measures
          exactly one thing: <em>who spent the most money right now</em>. It
          tells you nothing about which products are actually growing. As the
          clones multiplied, that limitation became the obvious opening.
        </p>
        <p>
          That&apos;s the gap <strong>RealRank</strong> fills. Instead of paying
          for a position, sites connect Google Search Console and are ranked by{" "}
          <strong>verified organic clicks</strong> - real growth, not real
          spend. See how it works on the{" "}
          <Link href="/">live leaderboard</Link> or the{" "}
          <Link href="/about">methodology page</Link>.
        </p>
      </>
    ),
  },
  {
    slug: "lol-pay-to-rank-frenzy-2026",
    title: "The .lol pay-to-rank frenzy of 2026: outbid, the clones, and what comes next",
    description:
      "Outbid.lol spawned 170+ copycats in weeks. Here's a clear-eyed look at the .lol directory frenzy, why pay-to-rank plateaus, and where verified leaderboards go from here.",
    date: "2026-08-26",
    keywords: [".lol directories", "pay to rank", "outbid clones", "indie hackers", "leaderboard trend"],
    Body: () => (
      <>
        <p>
          When <A href="https://outbid.lol/">outbid.lol</A> exploded, the indie
          world did what it always does with a working formula: it copied it. By
          most counts the pay-to-rank format went from a handful of boards to{" "}
          <strong>170+ live and dead clones</strong> within weeks (
          <A href="https://saascity.io/blog/lol-bidding-directory-frenzy-outbid-payluck-2026">SaaSCity</A>
          ), each a variation on &quot;pay to sit at the top.&quot;
        </p>
        <h2>Why clones plateau</h2>
        <p>
          Pay-to-rank has a ceiling built into it. The board only rewards the
          highest bidder, so once the novelty fades you&apos;re left with a
          ranking that means &quot;richest this week&quot; - not
          &quot;best,&quot; not &quot;fastest-growing,&quot; not &quot;most
          useful.&quot; Visitors learn to discount it, and the auction cools.
        </p>
        <h2>The counter-trend: verified data</h2>
        <p>
          The more durable branch of the .lol wave is <em>verification</em>.{" "}
          <A href="https://trustmrr.com/">TrustMRR</A> (from Marc Lou) ranks
          startups by <strong>Stripe-verified revenue</strong> - no
          self-reported screenshots. The insight is that a ranking is only worth
          browsing if the underlying number is real and hard to fake.
        </p>
        <p>
          RealRank applies that same principle to a different metric:{" "}
          <strong>organic search traffic</strong>. Every site on the board has
          connected Google Search Console, so its click totals are pulled
          straight from Google - not estimated, not typed in. And because the
          default sort is <Link href="/about">momentum</Link> (growth velocity),
          a fast-rising small site can out-rank a flat giant.
        </p>
        <h2>Where this goes</h2>
        <p>
          The pay-to-rank boards were the spark; verified boards are the staying
          power. Expect the .lol category to consolidate around a few
          credible, data-backed leaderboards per metric - revenue (TrustMRR),
          and organic traffic (<Link href="/">RealRank</Link>). If you run a
          site, claiming a verified rank now is free and compounding.
        </p>
      </>
    ),
  },
  {
    slug: "trustmrr-vs-realrank",
    title: "TrustMRR verifies your revenue. RealRank verifies your traffic.",
    description:
      "Marc Lou's TrustMRR proved founders will connect real data for a trustworthy ranking. RealRank does the same for organic search traffic via Google Search Console.",
    date: "2026-08-26",
    keywords: ["TrustMRR", "verified MRR", "verified traffic", "RealRank", "Marc Lou", "indie SaaS"],
    Body: () => (
      <>
        <p>
          In late 2025, reacting to the flood of faked MRR screenshots, Marc Lou
          built <A href="https://trustmrr.com/">TrustMRR</A> reportedly in a couple
          of days: a directory where founders connect Stripe, LemonSqueezy, or Polar
          to publish <strong>tamper-proof revenue</strong>. It now lists hundreds of
          startups and draws serious traffic (
          <A href="https://aiso.blog/trustmrr-review/">review</A>). The lesson was
          simple and powerful: <em>people trust rankings built on verified data,
          not vibes.</em>
        </p>
        <h2>Same idea, different metric</h2>
        <p>
          Revenue is one proof of traction. <strong>Organic search
          traffic</strong> is another - arguably the one every founder obsesses
          over and the one most often exaggerated. RealRank is the verified
          leaderboard for that metric:
        </p>
        <ul>
          <li>
            <strong>TrustMRR:</strong> connect Stripe → publish verified MRR →
            ranked by revenue.
          </li>
          <li>
            <strong>RealRank:</strong> connect Google Search Console
            (read-only) → publish verified clicks → ranked by{" "}
            <Link href="/about">momentum</Link> or volume.
          </li>
        </ul>
        <h2>Why verified traffic matters</h2>
        <p>
          Tools like SimilarWeb <em>estimate</em> traffic from models and can be
          off by an order of magnitude. Search Console is the source of truth -
          it&apos;s your actual click data from Google. A leaderboard built on it
          can&apos;t be gamed with a screenshot.
        </p>
        <p>
          If you already verify revenue on TrustMRR, verifying traffic on{" "}
          <Link href="/">RealRank</Link> is the natural next badge - and it takes
          one click to <Link href="/login">connect Search Console</Link>. The two
          together tell a complete traction story: real money and real demand.
        </p>
      </>
    ),
  },
  {
    slug: "pay-to-rank-vs-earn-your-rank",
    title: "Pay-to-rank vs earn-your-rank: why RealRank ranks by verified clicks",
    description:
      "Pay-to-rank boards rank by spend. RealRank ranks by verified organic growth. Here's the difference, and why earn-your-rank is the more useful leaderboard.",
    date: "2026-08-26",
    keywords: ["pay to rank", "earn your rank", "verified traffic", "momentum score", "SEO leaderboard"],
    Body: () => (
      <>
        <p>
          The .lol boom made &quot;leaderboard&quot; a marketing channel again.
          But there are two very different kinds, and it&apos;s worth being clear
          which one you&apos;re on.
        </p>
        <h2>Pay-to-rank</h2>
        <p>
          You buy the position. It&apos;s fun, it&apos;s viral, and it can raise
          real money - <A href="https://outbid.lol/">outbid.lol</A> proved that.
          But the ranking answers only &quot;who paid most,&quot; so it decays
          into a spending contest and browsers stop trusting the order.
        </p>
        <h2>Earn-your-rank</h2>
        <p>
          You earn the position with performance the platform can verify.
          RealRank pulls each site&apos;s organic clicks from Google Search
          Console and ranks by a <Link href="/about">momentum score</Link>:
        </p>
        <blockquote>
          momentum = (1 + growth) × log10(clicks in last 7 days + 1) × 100
        </blockquote>
        <p>
          Growth is your last 7 days versus the prior 21, weighted by a
          logarithm of volume so a small site with real momentum can beat a large
          flat one - without letting noise (5 → 15 clicks) top a steady 40k-click
          site. You can also flip to a pure <strong>volume</strong> view.
        </p>
        <h2>Why earn-your-rank wins long term</h2>
        <ul>
          <li><strong>Trust:</strong> the number is verified, not bought or typed in.</li>
          <li><strong>Fairness:</strong> new entrants can climb by growing, not by outspending.</li>
          <li><strong>Usefulness:</strong> the board actually surfaces what&apos;s working.</li>
        </ul>
        <p>
          It&apos;s free to claim your spot - <Link href="/login">connect Search
          Console</Link> and let real growth decide the order. Browse the{" "}
          <Link href="/">live leaderboard</Link> to see momentum in action.
        </p>
      </>
    ),
  },
  {
    slug: "read-search-console-momentum",
    title: "How to read your Search Console momentum - and actually improve it",
    description:
      "Your RealRank momentum comes straight from Google Search Console. Here's how to interpret the 7-day-vs-21-day trend behind it, and the levers that move it.",
    date: "2026-08-27",
    keywords: ["search console momentum", "organic clicks trend", "SEO growth", "how to improve rankings", "GSC"],
    Body: () => (
      <>
        <p>
          RealRank doesn&apos;t invent a growth number for you - it reads your{" "}
          <strong>actual clicks</strong> from Google Search Console and computes
          momentum from the shape of that trend. So the fastest way to
          understand your rank is to understand the two windows behind it.
        </p>
        <h2>The two windows that decide your momentum</h2>
        <p>
          Momentum compares your <strong>last 7 days</strong> of organic clicks
          against the <strong>prior 21 days</strong>, expressed as an average
          daily rate. If your recent week is beating your earlier baseline,
          you&apos;re accelerating and your momentum climbs. If it&apos;s
          slipping, you cool off. The volume of clicks is folded in
          logarithmically, so a real surge on a small site counts, but random
          5-to-15-click wobble can&apos;t leapfrog a steady performer. The full
          formula is on the <Link href="/about">methodology page</Link>, and the
          reasoning behind it in{" "}
          <Link href="/blog/pay-to-rank-vs-earn-your-rank">earn-your-rank</Link>.
        </p>
        <h2>How to read your own trend in GSC</h2>
        <p>
          Open Search Console → <em>Performance → Search results</em>, set the
          date range to <strong>Last 28 days</strong>, and turn on{" "}
          <em>Clicks</em>. Mentally split the chart: the most recent 7 days
          versus the three weeks before. That eyeball comparison is essentially
          what RealRank scores. A rising right-hand edge is momentum; a flat or
          drooping one is a plateau to break.
        </p>
        <h2>The levers that actually move it</h2>
        <ul>
          <li>
            <strong>Refresh decaying winners.</strong> Find pages whose clicks
            fell quarter-over-quarter and update them - new data, a better
            title, an added section. Recovering existing rankings moves the
            7-day window faster than net-new pages.
          </li>
          <li>
            <strong>Improve titles on high-impression, low-CTR queries.</strong>{" "}
            Sort your queries by impressions, find the ones with a weak
            click-through rate, and rewrite those titles. It converts traffic you
            already earned but weren&apos;t capturing.
          </li>
          <li>
            <strong>Ship on a cadence.</strong> Momentum rewards a rising recent
            week, so a steady publishing or updating rhythm compounds better than
            one big batch followed by silence.
          </li>
          <li>
            <strong>Fix what fell out of the index.</strong> Coverage drops and
            accidental <code>noindex</code> tags quietly erase clicks. The{" "}
            <em>Pages</em> report tells you what Google stopped serving.
          </li>
        </ul>
        <p>
          None of this games the board - it&apos;s the same work that grows the
          business. That&apos;s the point of a verified leaderboard: the only way
          up is real growth. Connect your property and watch the trend on your{" "}
          <Link href="/dashboard">dashboard</Link>, or see where you&apos;d land
          on the <Link href="/">live board</Link>.
        </p>
      </>
    ),
  },
  {
    slug: "verified-vs-estimated-traffic",
    title: "Verified traffic vs estimated traffic: why SimilarWeb and RealRank disagree",
    description:
      "Third-party tools model your traffic from clickstream panels and can be wildly off. Search Console is the source of truth. Here's why the numbers differ - and which to trust.",
    date: "2026-08-27",
    updated: "2026-12-11",
    keywords: [
      "verified traffic",
      "similarweb accuracy",
      "estimated traffic",
      "search console data",
      "traffic estimates",
      "traffic comparison vs topic research tool",
    ],
    Body: () => (
      <>
        <p>
          If you&apos;ve ever looked up your own site on a traffic-estimation
          tool and thought &quot;that&apos;s not even close,&quot; you&apos;re
          not imagining it. Estimated traffic and verified traffic are two
          fundamentally different things, and the gap matters when a leaderboard
          is involved.
        </p>
        <h2>How estimates are made</h2>
        <p>
          Tools like SimilarWeb, Semrush, and Ahrefs don&apos;t see your real
          analytics. They <em>model</em> traffic from a mix of clickstream panels
          (browsing data from a sample of users), keyword-ranking databases, and
          machine-learned extrapolation. For huge sites the model is decent. For
          the long tail - most startups and indie projects - the sample is thin,
          so the estimate can be off by an order of magnitude in either
          direction. That&apos;s inherent to sampling, not a bug.
        </p>
        <h2>What Search Console actually is</h2>
        <p>
          Google Search Console reports your{" "}
          <strong>real clicks from Google Search</strong> - not a sample, not a
          model. It&apos;s Google telling you how many times someone clicked
          through to your site from its results. There&apos;s no closer source of
          truth for organic search traffic, because it <em>is</em> the source.
        </p>
        <h2>Why RealRank uses the verified number</h2>
        <p>
          A leaderboard is only as trustworthy as its worst data point. If
          rankings came from estimates, a site could out- or under-rank purely
          because a model guessed wrong. RealRank sidesteps that entirely: every
          site connects Search Console (read-only) and its clicks are read
          straight from Google. Nobody types in a number; nobody uploads a
          screenshot. This is the same verification principle{" "}
          <Link href="/blog/trustmrr-vs-realrank">TrustMRR applied to revenue</Link>{" "}
          via Stripe.
        </p>
        <h2>Traffic comparison tools vs topic research tools</h2>
        <p>
          These get lumped together because the same suites sell both, but they answer
          different questions. A <strong>traffic comparison</strong> tool (SimilarWeb,
          Semrush&apos;s Traffic Analytics) estimates how many visits a domain gets and where
          they come from, so you can size up competitors. A <strong>topic research</strong>{" "}
          tool (Semrush&apos;s Topic Research, Ahrefs&apos; Content Explorer and similar)
          suggests what to write: the questions, subtopics and headlines people search for
          around a subject. One tells you how big someone is; the other tells you what to
          publish next.
        </p>
        <p>
          Neither verifies anything. Traffic comparison numbers are the modelled estimates
          described above, and topic research volumes are modelled too. For your own site,
          Search Console beats both: it shows your real clicks, and its query report is a
          topic research list built from what people actually searched before they found you.
        </p>
        <h2>The practical takeaway</h2>
        <p>
          Use estimation tools for what they&apos;re good at - competitive
          research on sites you <em>don&apos;t</em> own, where they&apos;re your
          only option. But for proving your own traffic, or comparing yourself
          fairly against peers, verified beats estimated every time. That&apos;s
          the whole reason RealRank exists - see the{" "}
          <Link href="/best/lol-directories">verified vs pay-to-rank landscape</Link>{" "}
          or <Link href="/login">connect your own property</Link>. Evaluating a site
          someone else owns, say before buying it? Use our{" "}
          <Link href="/blog/verify-website-traffic-before-buying">due-diligence checklist</Link>.
        </p>
      </>
    ),
  },
  {
    slug: "grow-saas-organic-traffic",
    title: "How to increase organic traffic for a SaaS business: the founder's playbook",
    description:
      "How to increase organic search traffic for a SaaS business, starting with the easiest wins: the pages Google already shows, ranked by effort and time to results, plus a 90-day plan and the mistakes that stall small SaaS sites.",
    date: "2026-08-27",
    updated: "2026-12-11",
    keywords: [
      "increase organic traffic for saas business",
      "grow SaaS organic traffic",
      "easiest organic traffic for saas",
      "best organic traffic strategy for saas",
      "SaaS SEO",
      "founder SEO playbook",
    ],
    projectCategory: "saas",
    Body: () => (
      <>
        <p>
          Paid acquisition stops the moment you stop paying. Organic search is the opposite: a
          page that ranks keeps sending visitors for months or years at almost no extra cost.
          That compounding is why organic traffic is the growth number most SaaS founders
          quietly obsess over, and the one RealRank was built to rank fairly. This is the
          playbook we&apos;d follow to increase it, starting with the easiest wins rather than
          the most impressive ones.
        </p>

        <h2>Start with what Google already shows you</h2>
        <p>
          The easiest organic traffic for a SaaS isn&apos;t a new page. It&apos;s the searches
          you already appear for and don&apos;t get clicked on. Open Google Search Console,
          go to Performance, turn on <em>Average position</em>, and sort queries by
          impressions. Three groups matter:
        </p>
        <ul>
          <li>
            <strong>Positions 4 to 15 with real impressions.</strong> Google already thinks the
            page is relevant. A better section, a clearer title or a few internal links often
            moves these onto page one in weeks.
          </li>
          <li>
            <strong>Lots of impressions, almost no clicks.</strong> Usually a title or
            description that doesn&apos;t match what the searcher wants. Rewriting it is an
            hour&apos;s work.
          </li>
          <li>
            <strong>Queries you never targeted.</strong> Long questions your page half-answers
            are a list of articles your buyers are asking you to write.
          </li>
        </ul>
        <p>
          Our <Link href="/dashboard/leaks">search-leak finder</Link> pulls exactly these out
          of your own Search Console data, and the{" "}
          <Link href="/search-console-regex">regex builder</Link> filters for question-style or
          long-tail queries if you&apos;d rather do it by hand.
        </p>

        <h2>The easiest organic wins, ranked by effort</h2>
        <p>
          Roughly in order of effort, lowest first. The time to results is a rough guide for a
          site Google already indexes; a brand-new domain takes longer across the board.
        </p>
        <ol>
          <li>
            <strong>Fix titles on pages with impressions but no clicks.</strong> Effort: an
            hour per page. Results: days to a few weeks. Match the words searchers use, say
            who it&apos;s for, and promise a concrete answer.
          </li>
          <li>
            <strong>Push page-two pages onto page one.</strong> Effort: a few hours per page.
            Results: weeks. Add the section the top results have and you don&apos;t, answer the
            question in the first paragraph, and link to the page from your most-visited pages.
          </li>
          <li>
            <strong>Write honest comparison and alternative pages.</strong> Effort: a day each.
            Results: weeks to a couple of months. &quot;[Competitor] alternative&quot; and
            &quot;[Tool A] vs [Tool B]&quot; searchers are close to buying, and few competitors
            write these fairly. Don&apos;t pretend you win every row; credibility is what
            converts.
          </li>
          <li>
            <strong>Answer the problem-aware questions.</strong> Effort: a day each. Results:
            one to three months. Before people search for your category, they search for their
            problem: &quot;why is my invoice overdue&quot; comes long before &quot;invoicing
            software.&quot; These convert worse per visit but are easier to rank for and catch
            buyers early.
          </li>
          <li>
            <strong>Build pages from data you really have.</strong> Effort: a week to set up.
            Results: months, then it compounds. Integrations, templates, use cases, locations:
            one useful page each, generated from real data. The trap is thin near-duplicates;
            every page has to answer a distinct search with something only that page has.
          </li>
          <li>
            <strong>Publish something worth citing.</strong> Effort: weeks. Results: slow but
            durable. Original data, a free tool or an honest teardown earns the links that lift
            every other page on the site.
          </li>
        </ol>

        <h2>What &quot;best&quot; looks like for a small SaaS</h2>
        <p>
          The best organic strategy for a small SaaS is narrow. Pick one problem your product
          solves and cover it completely: the how-to questions, the comparisons, the templates,
          the glossary terms. Twenty pages on one topic, linked to each other, beat a hundred
          scattered posts, because Google can see you know the subject and readers can move
          from a question to your product in one click. Widen only after the first cluster
          ranks.
        </p>

        <h2>How long it takes</h2>
        <p>
          Refreshes and title fixes can show up within weeks. New pages on an established
          domain usually take one to three months to settle. A new domain with few links can
          take longer before anything ranks for competitive terms, which is why the long,
          specific questions are the right place to start: almost nobody competes for them.
        </p>

        <h2>Mistakes that stall SaaS organic traffic</h2>
        <ul>
          <li>Chasing high-volume head terms the big players own, instead of the long tail you can win.</li>
          <li>Publishing thin, templated pages that say nothing new; they can drag the whole site down.</li>
          <li>Writing and never linking: a page no other page links to is hard for Google to value.</li>
          <li>Ignoring click-through rate. Ranking fifth with a dull title can earn fewer clicks than ranking eighth with a sharp one.</li>
          <li>Measuring with a tool&apos;s estimate. Estimates are badly off for small sites; your Search Console clicks aren&apos;t.</li>
        </ul>

        <h2>A 90-day plan</h2>
        <ul>
          <li>
            <strong>Weeks 1 to 2:</strong> connect Search Console, list pages at positions 4 to
            15 and pages with impressions but no clicks, and fix the top ten.
          </li>
          <li>
            <strong>Weeks 3 to 6:</strong> write three comparison or alternative pages and five
            problem-aware answers, all in one topic, all linking to each other and to your
            product.
          </li>
          <li>
            <strong>Weeks 7 to 12:</strong> refresh whatever moved onto page two, add one piece
            worth citing, and check which pages earn clicks, not just impressions.
          </li>
        </ul>

        <h2>Organic is one channel, not the only one</h2>
        <p>
          Search compounds but starts slowly. To get your first visitors while it warms up,
          pair it with a faster channel; our{" "}
          <Link href="/blog/saas-traffic-generation-channels-ranked">
            SaaS traffic generation guide
          </Link>{" "}
          ranks the options by effort and how soon each one sends anyone.
        </p>

        <h2>Measure momentum, not vanity</h2>
        <p>
          Total traffic flatters incumbents. What tells you the playbook is working is{" "}
          <em>momentum</em>: this week beating the weeks before. That&apos;s exactly what
          RealRank scores, straight from your verified Search Console data, so you can see the
          curve bend. <Link href="/login">Connect your property</Link>, or see who&apos;s
          growing fastest on the{" "}
          <Link href="/best/fastest-growing/saas">SaaS momentum board</Link>.
        </p>
      </>
    ),
  },
  {
    slug: "connect-search-console-read-only-safe",
    title: "Is it safe to connect Google Search Console? What read-only access really means",
    description:
      "RealRank asks for read-only Search Console access and nothing else. Here's exactly what that scope can and can't do, how your data is handled, and how to revoke it anytime.",
    date: "2026-08-27",
    keywords: ["search console read-only", "webmasters.readonly", "oauth safety", "connect google search console", "data privacy"],
    Body: () => (
      <>
        <p>
          Connecting any account to a third-party service deserves a moment of
          suspicion - good instinct. So here&apos;s a straight answer about what
          happens when you connect Google Search Console to RealRank, with no
          hand-waving.
        </p>
        <h2>The exact permission we request</h2>
        <p>
          One scope: <code>webmasters.readonly</code>. The word{" "}
          <strong>readonly</strong> is the whole story. It lets RealRank{" "}
          <em>read</em> the search-performance data for properties you already own
          - clicks, impressions, the list of your verified sites. It{" "}
          <strong>cannot</strong> change your settings, submit or remove URLs,
          alter sitemaps, add or remove users, or touch anything outside Search
          Console. There is no write access to give away because we never ask for
          it.
        </p>
        <h2>What we actually read, and store</h2>
        <p>
          For properties <em>you choose to publish</em>, we read your total
          organic clicks over the last 7 and 28 days - the minimum needed to
          compute <Link href="/about">momentum and volume</Link>. We don&apos;t
          pull your individual queries or URLs into the public board. Your
          Google refresh token is <strong>encrypted at rest</strong> and never
          exposed to the browser or to other users; it&apos;s used server-side
          only, to refresh those click totals on schedule.
        </p>
        <h2>You stay in control</h2>
        <ul>
          <li>
            <strong>Nothing is public until you publish it.</strong> Connecting
            just lists your verified properties on your private dashboard. You
            pick which - if any - go on the board.
          </li>
          <li>
            <strong>Unpublish anytime</strong> to remove a site from the public
            leaderboard.
          </li>
          <li>
            <strong>Revoke access in one click</strong> from your{" "}
            <A href="https://myaccount.google.com/permissions">Google account permissions</A>{" "}
            page - that instantly cuts off our read access, independent of
            RealRank.
          </li>
        </ul>
        <h2>Why read-only is the honest design</h2>
        <p>
          A leaderboard has no legitimate reason to modify your Search Console. By
          requesting the narrowest possible scope, the worst-case blast radius is
          bounded to &quot;someone could see the click totals you already chose to
          publish&quot; - which is the entire point of a public board. That&apos;s
          the same trust-through-verification idea behind the whole{" "}
          <Link href="/best/lol-directories">verified-leaderboard movement</Link>.
          Ready? <Link href="/login">Connect Search Console</Link>.
        </p>
      </>
    ),
  },
  {
    slug: "indie-hacker-leaderboards-2026",
    title: "The indie hacker leaderboard landscape in 2026",
    description:
      "From pay-to-rank boards to Stripe-verified revenue to verified organic traffic - a field guide to the leaderboards indie hackers are watching in 2026, and what each actually measures.",
    date: "2026-08-27",
    keywords: ["indie hacker leaderboards", "startup directories 2026", "outbid.lol", "trustmrr", "realrank", ".lol trend"],
    Body: () => (
      <>
        <p>
          2026 turned the public leaderboard into a genre of its own. What began
          as a viral money-game spun off into a whole category of ranking sites,
          each measuring something different. Here&apos;s a field guide to the
          ones worth knowing and, more importantly, <em>what each one actually
          proves</em>.
        </p>
        <h2>The spark: pay-to-rank</h2>
        <p>
          <A href="https://outbid.lol/">outbid.lol</A>, from{" "}
          <strong>Jonathan Wilke</strong>, lit the fuse - pay a dollar more than
          the leader to take #1, reportedly ~$178K in 77 hours, and a wave of
          170+ clones behind it (full story in{" "}
          <Link href="/blog/outbid-lol-explained">our breakdown</Link>). These
          boards are pure spectacle and pure spend: the ranking measures who paid
          most, right now, and nothing else. Fun, viral, and - by design -
          impossible to &quot;earn.&quot;
        </p>
        <h2>The correction: verified data</h2>
        <p>
          The durable branch of the trend swapped spend for proof.
        </p>
        <ul>
          <li>
            <strong><A href="https://trustmrr.com/">TrustMRR</A></strong> (Marc
            Lou) ranks startups by <em>Stripe-verified revenue</em> - connect
            your payment provider, publish tamper-proof MRR. Hundreds of startups and a{" "}
            <A href="https://trustmrr.com/special-category/lol">.lol category</A>{" "}
            of its own.
          </li>
          <li>
            <strong><Link href="/">RealRank</Link></strong> ranks by{" "}
            <em>verified organic traffic</em> - connect Google Search Console
            (read-only), publish real click totals, get ranked by momentum or
            volume.
          </li>
        </ul>
        <p>
          Different metrics, same principle: a ranking is only worth browsing if
          the number behind it is real and hard to fake. We made that case in{" "}
          <Link href="/blog/pay-to-rank-vs-earn-your-rank">pay-to-rank vs earn-your-rank</Link>.
        </p>
        <h2>Where the category settles</h2>
        <p>
          Expect consolidation around a few <strong>credible boards per
          metric</strong> rather than endless clones. Revenue has a clear leader;
          organic traffic is being claimed now. The pay-to-rank boards will keep
          popping up as launch stunts - they&apos;re great marketing - but the
          leaderboards founders actually <em>keep a tab open on</em> will be the
          verified ones, because those are the ones that mean something.
        </p>
        <p>
          If you run a site, the verified boards are the ones worth a badge on
          your homepage. <Link href="/login">Claim your verified traffic rank</Link>{" "}
          - it&apos;s free and it compounds.
        </p>
      </>
    ),
  },
  {
    slug: "momentum-score-explained",
    title: "What's a good momentum score? Reading - and climbing - the RealRank board",
    description:
      "Momentum isn't an absolute grade, it's a ranking of growth velocity. Here's how to interpret your score, why it moves week to week, and the honest ways to climb.",
    date: "2026-08-27",
    keywords: ["momentum score", "realrank ranking", "growth velocity", "how to rank higher", "SEO momentum"],
    Body: () => (
      <>
        <p>
          The most common question about RealRank is &quot;what&apos;s a{" "}
          <em>good</em> momentum score?&quot; The honest answer: it&apos;s not a
          grade out of 100 - it&apos;s a <strong>ranking of velocity</strong>. A
          score is only meaningful relative to everyone else&apos;s on the board
          that day.
        </p>
        <h2>Why the number isn&apos;t absolute</h2>
        <p>
          Momentum combines two things: how fast your recent week is growing
          versus your prior three weeks, and a logarithm of your click volume so
          the growth is anchored to real traffic. That means a small site
          doubling its clicks can post a higher momentum than a large site
          growing 5% - which is the point. The board rewards{" "}
          <em>who&apos;s accelerating</em>, not who&apos;s biggest. The exact
          formula lives on the <Link href="/about">methodology page</Link>.
        </p>
        <h2>Why your score moves week to week</h2>
        <p>
          Because the 7-day window slides every day, your score is naturally
          alive. A great launch week will spike it, then it settles as that week
          becomes the new baseline. A drop isn&apos;t failure - it often just
          means last week set a high bar. Watch the <em>trend</em> of your rank
          over weeks, not any single day.
        </p>
        <h2>Two views, two questions</h2>
        <ul>
          <li>
            <strong>Momentum</strong> answers &quot;who&apos;s growing fastest
            right now?&quot; - the default board.
          </li>
          <li>
            <strong>Volume</strong> answers &quot;who&apos;s biggest?&quot; -
            total clicks over 28 days, for when you want the incumbents.
          </li>
        </ul>
        <p>
          Flip between them with the toggle on the{" "}
          <Link href="/">leaderboard</Link>. Most fast-growing sites rank far
          higher on momentum than volume - that contrast <em>is</em> the story
          worth sharing.
        </p>
        <h2>The honest ways to climb</h2>
        <p>
          There&apos;s no trick, because the input is verified: the only way up is
          more real clicks this week than last. Refresh decaying pages, fix titles
          on high-impression queries, and ship on a cadence - the specifics are in{" "}
          <Link href="/blog/read-search-console-momentum">reading your Search Console momentum</Link>{" "}
          and the{" "}
          <Link href="/blog/grow-saas-organic-traffic">organic growth playbook</Link>.
          Do the work, and the board reflects it automatically.{" "}
          <Link href="/login">Connect Search Console</Link> to get on it.
        </p>
      </>
    ),
  },
  {
    slug: "sc-domain-vs-url-prefix",
    title: "sc-domain vs URL-prefix: which Search Console property should you publish?",
    description:
      "Google Search Console has two property types, and they report different totals. Here's the difference, which one to verify, and which to publish on RealRank for the truest numbers.",
    date: "2026-08-27",
    keywords: ["sc-domain vs url-prefix", "search console property types", "domain property", "GSC verification", "which property"],
    Body: () => (
      <>
        <p>
          When you open Search Console you&apos;ll see properties prefixed either
          with <code>sc-domain:</code> or a full <code>https://</code> URL. They
          look similar but count different things - and picking the wrong one to
          publish can under-report your traffic. Here&apos;s the plain-English
          version.
        </p>
        <h2>URL-prefix properties</h2>
        <p>
          A URL-prefix property covers <strong>exactly one prefix</strong> -{" "}
          <code>https://www.example.com/</code> and{" "}
          <code>https://example.com/</code> are two separate properties, and
          neither includes the other&apos;s traffic or your subdomains. It&apos;s
          verified per-prefix (HTML tag, file, DNS, or Analytics). If you only
          verify <code>https://example.com/</code> but most visitors land on the{" "}
          <code>www</code> version, you&apos;ll see a fraction of your real
          clicks.
        </p>
        <h2>Domain properties (<code>sc-domain:</code>)</h2>
        <p>
          A domain property covers <strong>every subdomain and both
          protocols</strong> - <code>www</code> and bare, <code>http</code> and{" "}
          <code>https</code>, <code>blog.</code>, <code>app.</code>, all of it -
          under one roof. It&apos;s verified once via DNS. For almost everyone
          this is the <strong>truest single picture</strong> of your organic
          traffic, which is why it&apos;s worth setting up.
        </p>
        <h2>Which to publish on RealRank</h2>
        <p>
          Publish the property that represents your <em>whole site</em>. In
          practice that&apos;s almost always the <code>sc-domain:</code> domain
          property - it aggregates every entrance to your site, so your momentum
          and volume reflect all of your organic traffic rather than one
          subdomain. RealRank handles <code>sc-domain:</code> properties natively
          and displays a clean hostname for them on the board.
        </p>
        <h2>If you only have a URL-prefix property</h2>
        <p>
          It still works - RealRank will rank it - but consider adding the domain
          property too (a single DNS record) so nothing is missed. Once
          it&apos;s verified in Google, it&apos;ll appear on your{" "}
          <Link href="/dashboard">RealRank dashboard</Link> ready to publish.
        </p>
        <p>
          Not sure any of it is safe to connect? We break down the exact
          read-only permission in{" "}
          <Link href="/blog/connect-search-console-read-only-safe">what read-only access really means</Link>.
          Otherwise, <Link href="/login">connect and pick your property</Link>.
        </p>
      </>
    ),
  },
  {
    slug: "rank-badge-social-proof",
    title: "Turn your rank into social proof: the embeddable RealRank badge",
    description:
      "A verified rank is only worth as much as the people who see it. Here's how the embeddable RealRank badge turns your organic-traffic ranking into homepage-ready social proof.",
    date: "2026-08-27",
    keywords: ["rank badge", "social proof", "embeddable badge", "verified traffic badge", "startup credibility"],
    Body: () => (
      <>
        <p>
          &quot;#3 fastest-growing SaaS by verified organic traffic&quot; is a
          very different claim from &quot;we&apos;re growing fast.&quot; One is a
          checkable third-party fact; the other is a founder&apos;s adjective. The
          RealRank badge exists to turn the first kind of statement into
          something you can put on your homepage.
        </p>
        <h2>Why a verified badge converts</h2>
        <p>
          Social proof works when it&apos;s <em>credible</em>, and credibility
          comes from being independently verifiable. A badge backed by Google
          Search Console data - that a visitor can click through to confirm on
          the public board - carries weight that a self-declared stat can&apos;t.
          It&apos;s the same reason a{" "}
          <Link href="/blog/trustmrr-vs-realrank">Stripe-verified revenue badge</Link>{" "}
          lands differently than an MRR screenshot.
        </p>
        <h2>How the badge works</h2>
        <p>
          Every published site gets an SVG badge showing its live rank. Because
          it&apos;s server-rendered from the same data as the board, it
          can&apos;t go stale or be faked - it always reflects your current
          standing. Drop it in your footer, your README, a launch post, or a
          pitch deck. When your rank improves, the badge updates itself.
        </p>
        <h2>Where to use it</h2>
        <ul>
          <li>
            <strong>Homepage &amp; pricing pages</strong> - right where
            hesitation happens.
          </li>
          <li>
            <strong>GitHub README</strong> - for developer-tool and open-source
            projects, a live traffic rank is unusual and eye-catching.
          </li>
          <li>
            <strong>Launch and &quot;we&apos;re #N&quot; posts</strong> - the
            badge gives the claim a source, and the source links back to you.
          </li>
        </ul>
        <h2>The compounding loop</h2>
        <p>
          Here&apos;s the quiet benefit: every badge links back to your{" "}
          <Link href="/">RealRank profile</Link>, and every share points more
          people at the board. Verified rank drives credibility, credibility
          drives shares, shares drive discovery - a growth loop where the fuel is
          simply real growth you were achieving anyway.
        </p>
        <p>
          Get your badge by publishing a property -{" "}
          <Link href="/login">connect Search Console</Link>, and it&apos;s
          generated automatically for your site.
        </p>
      </>
    ),
  },
  {
    slug: "measure-pay-to-rank-roi",
    title: "Did your outbid.lol bid actually move your traffic? Measuring pay-to-rank ROI with verified data",
    description:
      "A pay-to-rank bid rents you attention for a few days. The real question is whether it left behind lasting organic growth. Here's how to measure that with verified Search Console data.",
    date: "2026-08-27",
    keywords: ["outbid.lol ROI", "pay to rank ROI", "referral vs organic traffic", "momentum timeline", "verified traffic"],
    Body: () => (
      <>
        <p>
          You paid to sit at #1 on <A href="https://outbid.lol/">outbid.lol</A>{" "}
          (or one of its 170+ clones) for a day or two. Visitors came. Now the
          honest question: <strong>was it worth it?</strong> The answer depends
          entirely on which kind of traffic you&apos;re measuring - and most
          people measure the wrong one.
        </p>
        <h2>Two very different kinds of traffic</h2>
        <p>
          A pay-to-rank spot sends you <strong>referral traffic</strong>: people
          clicking straight from the board to your site while your bid is live.
          It&apos;s real, but it&apos;s rented - it stops the moment someone
          outbids you. You&apos;ll see it in your own analytics (Vercel
          Analytics or Google Analytics) as a referral from the board&apos;s
          domain.
        </p>
        <p>
          What you actually want to know is whether that burst created{" "}
          <strong>organic growth you keep</strong>: did the attention make people
          Google your brand, link to you, and discover you through search
          afterwards? That&apos;s the compounding kind - and it shows up in{" "}
          <A href="https://search.google.com/search-console/about">Google Search Console</A>, not in referral logs.
        </p>
        <h2>Why the spike alone doesn&apos;t tell you anything</h2>
        <p>
          Every paid placement produces a spike. The spike is not the signal.
          The signal is <em>what the line does after the spike</em>:
        </p>
        <ul>
          <li>
            <strong>Falls back to where it started</strong> → you rented
            attention. Fine as a launch stunt, but zero lasting traffic ROI.
          </li>
          <li>
            <strong>Settles at a higher baseline than before</strong> → the bid
            seeded real demand: brand searches, links, word of mouth. That&apos;s
            organic growth you didn&apos;t have to keep paying for.
          </li>
        </ul>
        <p>
          This is the whole difference between{" "}
          <Link href="/blog/pay-to-rank-vs-earn-your-rank">pay-to-rank and earn-your-rank</Link>,
          made visible.
        </p>
        <h2>How to measure it with RealRank</h2>
        <p>
          Every <Link href="/">RealRank</Link> site profile now shows a{" "}
          <strong>momentum timeline</strong>: your daily organic clicks pulled
          straight from Search Console, with the most recent 7 days highlighted.
          To read your bid&apos;s real ROI:
        </p>
        <ol>
          <li>
            <Link href="/login">Connect Search Console</Link> and publish your
            site (read-only; <Link href="/blog/connect-search-console-read-only-safe">here&apos;s exactly what that means</Link>).
          </li>
          <li>
            Find the days around your bid on the timeline.
          </li>
          <li>
            Compare the <em>after</em> baseline to the <em>before</em> baseline -
            not the peak. If the recent-7-day pace stays above the prior line,
            the bid bought you durable growth. If it snaps back, it didn&apos;t.
          </li>
        </ol>
        <p>
          Because the data is <Link href="/blog/verified-vs-estimated-traffic">verified, not estimated</Link>,
          the comparison is trustworthy - you&apos;re looking at your actual
          Google clicks, not a model&apos;s guess.
        </p>
        <h2>The smarter play</h2>
        <p>
          Pay-to-rank and verified rank aren&apos;t rivals - they&apos;re a
          funnel. Use a bid for the spike, then use your{" "}
          <Link href="/blog/momentum-score-explained">momentum score</Link> to
          prove whether it converted into lasting organic traffic. Over time, the
          growth that sticks is the growth that ranks you on RealRank for free.{" "}
          <Link href="/login">Claim your profile</Link> and start watching the
          line that actually matters.
        </p>
      </>
    ),
  },
  {
    slug: "introducing-channels",
    title: "Introducing Channels: see which marketing actually brings paying customers",
    description:
      "RealRank Channels tracks which sources - X, Reddit, directories, even outbid boards - bring paying customers, ranked by revenue and efficiency. Attribution verified through Stripe.",
    date: "2026-08-31",
    keywords: ["channel attribution", "marketing ROI", "stripe attribution", "indie SaaS analytics", "RealRank Channels"],
    Body: () => (
      <>
        <p>
          RealRank started as a way to prove one thing with real data: which
          websites are actually growing. Today it does the same for the question
          every founder loses sleep over - <strong>which marketing is actually
          working?</strong> Meet <strong>Channels</strong>, now built into your
          RealRank dashboard.
        </p>
        <h2>The problem it kills</h2>
        <p>
          You post on X, drop links in three subreddits, submit to five
          directories, maybe even bid on an <A href="https://outbid.lol/">outbid
          board</A>. A week later you have a pile of visits and no idea which of
          those actually produced <em>customers</em>. Google Analytics buries the
          answer; most tools stop at pageviews. So you keep spending time on
          channels that feel busy but pay nothing.
        </p>
        <h2>How Channels works</h2>
        <p>
          It&apos;s deliberately minimal - no multi-touch models, no bloated
          funnels. Just the chain that matters:
        </p>
        <ul>
          <li><strong>Create a tracking link</strong> for each channel (one for X, one for r/SaaS, one per directory).</li>
          <li><strong>Share it.</strong> RealRank counts the visits and carries an attribution id through to your site.</li>
          <li><strong>Connect Stripe</strong> (a webhook + one line in your checkout). Paid conversions map back to the channel that referred them.</li>
          <li><strong>Read the ranking:</strong> visits → signups → customers → revenue → revenue per visit.</li>
        </ul>
        <p>
          The board sorts by <strong>revenue, then efficiency</strong> - so the
          channel quietly printing customers rises to the top, and the one
          burning your evenings for zero sales sinks. Same philosophy as the
          public leaderboard: <em>rank by what&apos;s real, not what&apos;s
          loud.</em>
        </p>
        <h2>Verified, like everything else here</h2>
        <p>
          Revenue attribution comes straight from <strong>Stripe</strong> - not a
          guess, not a self-reported number. It&apos;s the same
          verification principle behind RealRank&apos;s{" "}
          <Link href="/blog/verified-vs-estimated-traffic">verified traffic</Link>{" "}
          and TrustMRR&apos;s <Link href="/blog/trustmrr-vs-realrank">verified revenue</Link>.
        </p>
        <h2>The perfect companion to your pay-to-rank ROI</h2>
        <p>
          We wrote about how to tell whether an{" "}
          <Link href="/blog/measure-pay-to-rank-roi">outbid.lol bid actually moved
          your traffic</Link>. Channels closes the loop: point a tracking link at
          your bid and you&apos;ll see not just the clicks it sent, but whether
          any of them <em>became paying customers</em>. That&apos;s the number
          that decides if a channel deserves another dollar.
        </p>
        <p>
          Channels is free while it&apos;s new.{" "}
          <Link href="/login">Connect Search Console to open your dashboard</Link>{" "}
          and create your first tracking link - then finally spend your time where
          it actually pays.
        </p>
      </>
    ),
  },
  {
    slug: "verify-website-traffic-before-buying",
    title: "How to verify a website's traffic before you buy it (a due-diligence checklist)",
    description:
      "Buying a website or SaaS? Don't trust screenshots or SimilarWeb estimates. Here's how to verify organic traffic with Search Console access, what to check in it, the red flags to look for, and how to keep checking after the deal.",
    date: "2026-11-22",
    keywords: [
      "verify website traffic",
      "buying a website due diligence",
      "check website traffic before buying",
      "is website traffic real",
      "Flippa traffic verification",
      "Google Search Console access buyer",
    ],
    Body: () => (
      <>
        <p>
          Most of a content site&apos;s or small SaaS&apos;s price rests on one claim: that
          people find it through search and keep coming back. That claim usually arrives as
          a screenshot, a SimilarWeb estimate, or both. Neither is proof. A screenshot is a
          cropped, best-day image, and an estimate is a model that is often wildly off for
          small sites. Here is how to check the traffic properly.
        </p>

        <h2>1. Ask for read-only Search Console access, not screenshots</h2>
        <p>
          Google Search Console is the closest thing to ground truth for organic search: it
          records the clicks Google actually sent. The seller can add you without handing
          over their account: in Search Console, <strong>Settings → Users and
          permissions → Add user</strong>, with <strong>Restricted</strong> permission.
          You can then see the data yourself, and they can remove you after the deal.
        </p>
        <p>
          If the seller refuses any form of read-only access, treat that as information.
        </p>

        <h2>2. Check the right things once you&apos;re in</h2>
        <ul>
          <li>
            <strong>The full 16 months.</strong> Search Console keeps 16 months of
            performance data. Look at the whole range, not the last 28 days: a recent spike
            before a sale is a classic warning sign.
          </li>
          <li>
            <strong>Brand vs non-brand.</strong> Traffic from people searching the
            site&apos;s own name doesn&apos;t transfer the same way as traffic from generic
            searches. Split them with a regex filter (our{" "}
            <Link href="/search-console-regex">Search Console regex builder</Link> writes it
            for you).
          </li>
          <li>
            <strong>Concentration.</strong> Under Pages and Queries, check whether most
            clicks come from one page or one keyword. One ranking change can wipe that out.
          </li>
          <li>
            <strong>Search type.</strong> Web search is the steady part. Image clicks and
            Discover (a separate report) can be large and very volatile.
          </li>
          <li>
            <strong>Countries.</strong> Does the audience match the niche and the
            monetisation? Traffic from countries with low ad rates or no buyers is worth
            less than the total suggests.
          </li>
          <li>
            <strong>Google updates.</strong> Line the timeline up against recent core
            updates. A site that has dropped with each one carries more risk.
          </li>
        </ul>

        <h2>3. Treat third-party estimates as a rough sanity check only</h2>
        <p>
          SimilarWeb, Ahrefs and Semrush model traffic for any site from panels and keyword
          rankings. They are useful for comparing big sites and spotting trends, but for the
          small and mid-sized sites most people actually buy, they can be off by several
          times in either direction. We wrote up why in{" "}
          <Link href="/blog/verified-vs-estimated-traffic">verified vs estimated traffic</Link>
          , and our <Link href="/is-my-traffic-real">traffic reality check</Link> puts an
          estimate next to the verified number.
        </p>

        <h2>4. Verify revenue separately</h2>
        <p>
          Traffic and revenue are different claims. Ask for read-only access to the payment
          processor, or a revenue-verification service. Traffic that doesn&apos;t line up
          with the revenue it supposedly produces is the question to dig into.
        </p>

        <h2>5. Keep a verified view after the call</h2>
        <p>
          Access gets revoked, and numbers move between the first call and closing. A
          lighter option is to ask the seller to connect the site to{" "}
          <Link href="/">RealRank</Link> (read-only, free). The site gets a public profile
          with its verified organic clicks for the last 7 and 28 days and its momentum,
          refreshed daily from Search Console, so you can keep checking without asking for
          access again. If the site is already on the board, its{" "}
          <Link href="/report-card">traffic report card</Link> gives you the grade in one
          look.
        </p>

        <h2>Red flags, in one list</h2>
        <ul>
          <li>Screenshots only, and no read-only access of any kind.</li>
          <li>A sharp rise in the last two or three months before listing the site.</li>
          <li>Most clicks from a single page, a single keyword or the site&apos;s own name.</li>
          <li>Large image or Discover traffic presented as steady search traffic.</li>
          <li>Traffic that drops with each Google core update.</li>
          <li>Traffic and revenue that tell different stories.</li>
        </ul>

        <p>
          None of this replaces a proper review of the business, but it stops the most
          common mistake: paying for traffic that was never really there.
        </p>
      </>
    ),
  },
];

export function getArticle(slug: string): Article | undefined {
  return articles.find((a) => a.slug === slug);
}
