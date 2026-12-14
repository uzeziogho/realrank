import Link from "next/link";
import { Logo } from "@/components/logo";
import { TrackedLink } from "@/components/tracked-link";
import {
  siteConfig,
  categories,
  boardLinks,
  directoryLinks,
  toolLinks,
  memberLinks,
  learnLinks,
  guideLinks,
  makerLinks,
} from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 py-10">
      <div className="container flex flex-col gap-8 lg:flex-row lg:justify-between">
        <div className="max-w-xs">
          <Logo markSize={22} />
          <p className="mt-3 text-sm text-muted-foreground">{siteConfig.tagline}</p>
          <a
            href={`https://x.com/${siteConfig.twitter.replace(/^@/, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-current">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            Follow on X ({siteConfig.twitter})
          </a>

          {/* Live Domain Rating badge (domainrating.app), exactly as their embed
              code gives it: the #v= fragment is their verification code. */}
          <a href="https://domainrating.app/realrank.lol#v=f76f5ab382" target="_blank" className="mt-4 inline-flex w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://domainrating.app/badge/realrank.lol.svg" alt="Domain Rating of realrank.lol" height="56" />
          </a>
        </div>

        {/* Same groups, same order, same names as the header menus. */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <p className="text-sm font-medium">Projects</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {directoryLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium">Verified sites</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {boardLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium">For makers</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {makerLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium">Tools</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {[...toolLinks, ...memberLinks].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium">Company</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {learnLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
                </li>
              ))}
              {guideLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
                </li>
              ))}
              {/* Ads, sponsorship and partnership offers arrive by email, and
                  /pricing was the only page that gave an address — too far in
                  for someone who lands on the board and wants to talk. */}
              <li>
                <TrackedLink
                  event="sponsor_contact_click"
                  label="footer"
                  href={`mailto:${siteConfig.email.sponsors}?subject=${encodeURIComponent(`${siteConfig.name} — advertising / partnership`)}`}
                  className="hover:text-foreground"
                >
                  Advertise or partner
                </TrackedLink>
              </li>
              <li>
                <TrackedLink
                  event="support_contact_click"
                  label="footer"
                  href={`mailto:${siteConfig.email.support}?subject=${encodeURIComponent(`${siteConfig.name} support`)}`}
                  className="hover:text-foreground"
                >
                  Contact support
                </TrackedLink>
              </li>
              <li><Link href="/privacy" className="hover:text-foreground">Privacy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium">Categories</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/category/${c.slug}`} className="hover:text-foreground">
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="container mt-8 border-t border-border/60 pt-6 text-sm text-muted-foreground">
        <p>
          © {new Date().getFullYear()} {siteConfig.name}. Rankings from verified Google Search Console data.
        </p>
      </div>
    </footer>
  );
}
