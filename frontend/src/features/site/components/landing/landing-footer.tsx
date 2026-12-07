import Link from "next/link";
import { FOOTER } from "../../content-2026";
import type { FooterContent } from "../../types";
import { ANCHORS, FOOTER_COLUMNS, LEGAL_LINKS } from "./content";
import { Wordmark } from "./landing-header";
import { NewsletterForm } from "./newsletter-form";

/** Newsletter band, then the footer card: wordmark, three link columns and the legal row. */
export function LandingFooter({ content = FOOTER }: { content?: FooterContent }) {
  return (
    <footer className="bg-nh-night px-4 pt-14 pb-8 text-nh-paper md:px-10 md:pt-[73px] md:pb-[34px]">
      <section id={ANCHORS.newsletter} aria-labelledby="newsletter-title" className="scroll-mt-28 space-y-7 text-center">
        <h2 id="newsletter-title" className="font-display text-3xl leading-none font-medium tracking-[-0.01em] uppercase sm:text-4xl lg:text-[50px]">
          {content.newsletter_title}
        </h2>
        <NewsletterForm placeholder={content.newsletter_placeholder} submit={content.newsletter_submit} success={content.newsletter_success} />
      </section>

      <div className="mx-auto mt-14 grid max-w-[1360px] gap-10 rounded-[5px] bg-nh-panel/50 p-6 md:mt-[66px] md:p-[27px] lg:min-h-[461px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pr-10">
        <Link href="/" aria-label="NUHABIT, go to the home page" className="self-start">
          <Wordmark className="h-10 w-auto sm:h-14 lg:h-[56px]" />
        </Link>
        <div className="flex flex-col justify-between gap-10 lg:pt-[23px]">
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
            {FOOTER_COLUMNS.map((column, i) => (
              <ul key={i} className="flex flex-col gap-2.5">
                {column.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="inline-block py-2 font-display text-base leading-none text-[#f5f1e8] uppercase hover:text-nh-orange">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
          </nav>
          <div className="flex flex-wrap gap-x-5 gap-y-2 font-display text-xs text-nh-paper uppercase">
            {content.copyright ? <p>{content.copyright}</p> : null}
            {LEGAL_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-nh-orange">{item.label}</Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
