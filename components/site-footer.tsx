import Link from "next/link";
import { ChevronDown } from "lucide-react";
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
        {/* Phones: each group folds behind its heading (a CSS-only toggle, so
            every link stays in the page for crawlers). sm and up: open columns. */}
        <div className="grid grid-cols-1 border-t border-border/60 sm:grid-cols-3 sm:gap-8 sm:border-0 lg:grid-cols-6">
          <FooterGroup id="projects" title="Projects">
              {directoryLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
                </li>
              ))}
          </FooterGroup>
          <FooterGroup id="verified-sites" title="Verified sites">
              {boardLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
                </li>
              ))}
          </FooterGroup>
          <FooterGroup id="for-makers" title="For makers">
              {makerLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
                </li>
              ))}
          </FooterGroup>
          <FooterGroup id="tools" title="Tools">
              {[...toolLinks, ...memberLinks].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">{l.label}</Link>
                </li>
              ))}
          </FooterGroup>
          <FooterGroup id="company" title="Company">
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
          </FooterGroup>
          <FooterGroup id="categories" title="Categories">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/category/${c.slug}`} className="hover:text-foreground">
                    {c.label}
                  </Link>
                </li>
              ))}
          </FooterGroup>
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

function FooterGroup({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <div className="group border-b border-border/60 sm:border-0">
      <input type="checkbox" id={`footer-${id}`} className="peer sr-only sm:hidden" />
      <label
        htmlFor={`footer-${id}`}
        className="flex cursor-pointer items-center justify-between py-3.5 text-sm font-medium sm:cursor-default sm:py-0"
      >
        {title}
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-has-[:checked]:rotate-180 sm:hidden" />
      </label>
      <ul className="hidden space-y-2 pb-4 text-sm text-muted-foreground peer-checked:block sm:mt-3 sm:block sm:pb-0">
        {children}
      </ul>
    </div>
  );
}
