import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { LandingContent, LocationContent, SocialContent } from "../types";
import { ANCHORS, googleMapsEmbedUrl, googleMapsUrl } from "./landing/content";
import { ContentLink } from "./landing/content-link";
import { ScrollReveal } from "./landing/scroll-reveal";
import { SocialLinks } from "./landing/social-links";
import { TrainingFocus } from "./landing/training-focus";
import { TrialButton } from "./landing/trial-button";

/**
 * The public home page (Galo's Website Design 2026): a dark, full-bleed
 * landing. Header and footer come from the landing variant of the shell.
 */

const PAGE_X = "px-4 md:px-10";
/** Stagger for [data-reveal] siblings, in ms. */
const delay = (i: number) => ({ "--reveal-delay": `${i * 120}ms` }) as CSSProperties;

/** Photos inside a card zoom a little while the card is hovered. */
const HOVER_ZOOM = "transition-transform duration-700 ease-(--ease-standard) group-hover:scale-[1.04]";

const H2 = "font-display text-3xl leading-none font-medium uppercase sm:text-[40px]";

/** The approach cards take the design's colours in order: performance, recovery, community. */
const TONES = ["text-nh-orange", "text-nh-recovery", "text-nh-lime"];

const ORANGE_BUTTON =
  "inline-flex h-10 items-center justify-center rounded-full bg-nh-orange px-10 font-display text-sm font-extrabold whitespace-nowrap text-black uppercase transition-colors hover:bg-[#f09a1c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/** Paragraphs split on blank lines; a single line break stays a line break. */
function paragraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

function Photo({ src, alt, className, eager = false }: { src: string; alt: string; className?: string; eager?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" className={cn("object-cover", className)} />;
}

function Hero({ hero }: { hero: LandingContent["hero"] }) {
  return (
    <section className="relative isolate flex h-[min(100svh,715px)] min-h-[520px] items-end justify-center overflow-hidden bg-nh-night px-4 pb-[clamp(5rem,13.5vw,12.125rem)] sm:h-[clamp(560px,49.65vw,715px)]">
      <Photo src={hero.image_url} alt="" eager className="nh-hero-photo absolute inset-0 -z-10 h-full w-full object-[62%_center]" />
      <h1 className="nh-hero-title text-center font-display text-[clamp(2.25rem,5.2vw,3.125rem)] leading-none font-medium text-white">{hero.title}</h1>
    </section>
  );
}

function Intro({ intro }: { intro: LandingContent["intro"] }) {
  return (
    <section id={ANCHORS.why} className={cn("scroll-mt-28 pt-14 md:pt-[73px]", PAGE_X)}>
      <div className="mx-auto grid max-w-[1360px] gap-10 lg:grid-cols-[455px_minmax(0,731px)] lg:gap-[97px]">
        <div data-reveal className="flex flex-col justify-between gap-8 lg:pt-3.5">
          <p className="max-w-[170px] font-display text-xl leading-[25px] font-medium text-nh-orange uppercase">{intro.kicker}</p>
          <Photo src={intro.image_url} alt="The NUHABIT training floor" className="hidden aspect-[455/237] w-full rounded-[5px] lg:block" />
        </div>
        <div data-reveal style={delay(1)}>
          <h2 className={H2}>{intro.title}</h2>
          <p className="mt-1 max-w-[532px] font-display text-xl leading-7 text-white sm:text-2xl">{intro.lead}</p>
          <div className="mt-6 space-y-4 font-display text-base leading-tight whitespace-pre-line text-white md:mt-[34px]">
            {paragraphs(intro.text).map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <Photo src={intro.image_url} alt="The NUHABIT training floor" className="mt-8 aspect-[455/237] w-full rounded-[5px] lg:hidden" />
          {intro.cta_label ? (
            <ContentLink href={intro.cta_href} className={cn(ORANGE_BUTTON, "mt-8 md:mt-[62px]")}>{intro.cta_label}</ContentLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Approach({ approach }: { approach: LandingContent["approach"] }) {
  return (
    <section id={ANCHORS.approach} aria-labelledby="approach-title" className={cn("scroll-mt-28 pt-24 lg:pt-[182px]", PAGE_X)}>
      <div className="mx-auto max-w-[1360px]">
        <h2 id="approach-title" data-reveal className={H2}>{approach.title}</h2>
        <ul className="mt-6 grid gap-12 md:mt-[35px] md:grid-cols-3 md:gap-[26px]">
          {approach.items.map((item, i) => (
            <li key={`${i}-${item.title}`} data-reveal style={delay(i + 1)} className="group flex flex-col">
              <div className="overflow-hidden rounded-[5px]">
                <Photo src={item.image_url} alt="" className={cn("aspect-[435/434] w-full", HOVER_ZOOM)} />
              </div>
              <h3 className={cn("mt-1 font-display text-2xl leading-7 font-extrabold uppercase", TONES[i % TONES.length])}>{item.title}</h3>
              {/* The design sets the first card's copy regular and the others bold. */}
              <p className={cn("mt-4 font-display text-base leading-tight text-white", i === 0 ? "font-normal" : "font-bold")}>
                <span className="block">{item.lead}</span>
                {item.text}
              </p>
              {item.link_label ? (
                <ContentLink href={item.link_href} className="mt-5 self-start font-display text-sm text-white hover:text-nh-orange">
                  {item.link_label} <span aria-hidden>↗</span>
                </ContentLink>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The gradient band: the routine statement over it, then the training formats panel. */
function Routine({ routine, training }: { routine: LandingContent["routine"]; training: LandingContent["training"] }) {
  return (
    <section id={ANCHORS.training} aria-labelledby="routine-title" className="relative isolate mt-24 scroll-mt-28 overflow-hidden pt-16 pb-24 lg:mt-[163px] lg:pt-[70px] lg:pb-[120px]">
      <Photo src={routine.image_url} alt="" className="absolute inset-0 -z-20 h-full w-full" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[229px] bg-gradient-to-b from-black to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[229px] bg-gradient-to-t from-black to-transparent" />
      <h2 id="routine-title" className="mx-auto max-w-[1115px] px-4 font-display text-[clamp(2rem,5vw,4.5rem)] leading-[0.8] font-bold text-white uppercase">
        <span data-reveal className="block">{routine.line_1}</span>
        <span data-reveal style={delay(2)} className="mt-3 block text-right sm:mt-0 sm:pl-[22%] sm:text-left">{routine.line_2}</span>
      </h2>
      <div className={cn("mt-16 lg:mt-[171px]", PAGE_X)}>
        <div data-reveal className="mx-auto max-w-[1360px]">
          <TrainingFocus {...training} />
        </div>
      </div>
    </section>
  );
}

function Facilities({ facilities }: { facilities: LandingContent["facilities"] }) {
  return (
    <section id={ANCHORS.recovery} aria-labelledby="facilities-title" className="scroll-mt-28">
      <h2 id="facilities-title" data-reveal className={cn(H2, "mx-auto max-w-[1440px]", PAGE_X)}>{facilities.title}</h2>
      <ul
        tabIndex={0}
        aria-label="Facilities, scroll sideways for more"
        className="no-scrollbar mt-6 flex snap-x snap-mandatory scroll-px-4 gap-[23px] overflow-x-auto px-4 pb-2 focus-visible:outline-2 focus-visible:outline-nh-orange md:mt-[35px] md:scroll-px-10 md:px-10"
      >
        {facilities.items.map((item, i) => (
          <li key={`${i}-${item.title}`} data-reveal style={delay(i)} className="group w-[78vw] max-w-[400px] shrink-0 snap-start sm:w-[400px]">
            <div className="overflow-hidden rounded-[5px]">
              <Photo src={item.image_url} alt="" className={cn("aspect-[400/434] w-full", HOVER_ZOOM)} />
            </div>
            <h3 className="mt-1 font-display text-2xl leading-7 font-extrabold text-white uppercase">{item.title}</h3>
            <p className="mt-2 font-display text-base leading-tight text-white">{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Community({ community }: { community: LandingContent["community"] }) {
  return (
    <section id={ANCHORS.community} aria-labelledby="community-title" className="relative isolate mt-24 min-h-[640px] scroll-mt-20 overflow-hidden bg-[#d9d9d6] lg:mt-[148px] lg:aspect-[1440/827] lg:min-h-0">
      <Photo src={community.image_url} alt="Four NUHABIT members laughing together after a workout" className="absolute inset-0 -z-10 h-full w-full object-[40%_bottom]" />
      <div className={cn("pt-10 lg:pt-[57px]", PAGE_X)}>
        <div data-reveal className="mx-auto max-w-[1360px] text-black">
          <h2 id="community-title" className={H2}>{community.title}</h2>
          <p className="mt-2 font-display text-xl leading-7 sm:text-2xl">{community.lead}</p>
          <p className="mt-2.5 max-w-[565px] font-display text-base leading-tight">{community.text}</p>
          <div className="mt-8 md:mt-12">
            <TrialButton>{community.cta_label}</TrialButton>
          </div>
        </div>
      </div>
    </section>
  );
}

function Location({ title, location }: { title: string; location: LocationContent }) {
  return (
    <section id={ANCHORS.location} aria-labelledby="location-title" className="relative isolate h-[560px] scroll-mt-20 overflow-hidden bg-[#e8e6e1] md:h-[520px]">
      <iframe
        title={`Map of ${location.name}`}
        src={googleMapsEmbedUrl(location.map_query)}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="absolute inset-0 -z-10 h-full w-full border-0"
      />
      <div className={cn("pointer-events-none pt-4 md:pt-[76px]", PAGE_X)}>
        <div className="mx-auto max-w-[1360px]">
          <div data-reveal className="pointer-events-auto flex flex-col rounded-[5px] bg-[#d7d7d7]/30 p-6 text-black backdrop-blur-md sm:w-[357px] md:min-h-[367px] md:px-[29px] md:pt-[26px] md:pb-8">
            <h2 id="location-title" className="font-display text-[40px] leading-7 font-medium uppercase">{title}</h2>
            <address className="mt-8 font-display text-base leading-tight not-italic">
              {location.name}
              {location.address.map((line, i) => <span key={i} className="block">{line}</span>)}
            </address>
            <a
              href={googleMapsUrl(location.map_query)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex h-10 items-center justify-center self-start rounded-full bg-nh-orange px-10 font-display text-sm font-extrabold whitespace-nowrap text-black uppercase transition-colors hover:bg-[#f09a1c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black md:mt-auto"
            >
              {location.map_label}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The Instagram grid as a slow marquee; it links to the Instagram profile when one is set. */
function Socials({ socials, social }: { socials: LandingContent["socials"]; social: SocialContent }) {
  const strip = (copy: number) => (
    <div key={copy} className="flex shrink-0">
      {socials.photos.map((photo, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={`${i}-${photo.image_url}`} src={photo.image_url} alt="" loading="lazy" className="h-[260px] w-auto max-w-none sm:h-[422px]" />
      ))}
    </div>
  );
  const instagram = /^https?:\/\//.test(social.instagram) ? social.instagram : "";
  const reel = (
    <div aria-hidden className="flex w-max animate-[career-marquee_60s_linear_infinite] motion-reduce:animate-none">
      {[0, 1].map(strip)}
    </div>
  );
  return (
    <section id={ANCHORS.socials} aria-labelledby="socials-title" className="scroll-mt-28 pt-24 lg:pt-[108px]">
      <div data-reveal className={cn("mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4", PAGE_X)}>
        <h2 id="socials-title" className={cn(H2, "tracking-[-0.01em]")}>{socials.title}</h2>
        <SocialLinks social={social} />
      </div>
      <div className="mt-8 overflow-hidden md:mt-11">
        {instagram ? (
          <a href={instagram} target="_blank" rel="noopener noreferrer" aria-label="See NUHABIT on Instagram" className="block focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-nh-orange">
            {reel}
          </a>
        ) : reel}
      </div>
    </section>
  );
}

export function HomePage({ content, location, social }: { content: LandingContent; location: LocationContent; social: SocialContent }) {
  return (
    <div className="bg-black text-white">
      <ScrollReveal />
      <Hero hero={content.hero} />
      <Intro intro={content.intro} />
      <Approach approach={content.approach} />
      <Routine routine={content.routine} training={content.training} />
      <Facilities facilities={content.facilities} />
      <Community community={content.community} />
      <Location title={content.location.title} location={location} />
      <Socials socials={content.socials} social={social} />
      <div aria-hidden className="h-24 lg:h-[144px]" />
    </div>
  );
}
