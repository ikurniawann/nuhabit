import Link from "next/link";
import { cn } from "@/lib/utils";
import type { SocialContent } from "../types";
import {
  ANCHORS, APPROACH, COMMUNITY, FACILITIES, HERO, INTRO, LOCATION, ROUTINE, SOCIALS,
  googleMapsEmbedUrl, googleMapsUrl, type ApproachTone,
} from "./landing/content";
import { OrangeButton } from "./landing/landing-header";
import { SocialLinks } from "./landing/social-links";
import { TrainingFocus } from "./landing/training-focus";
import { TrialButton } from "./landing/trial-button";

/**
 * The public home page (Galo's Website Design 2026): a dark, full-bleed
 * landing. Header and footer come from the landing variant of the shell.
 */

const PAGE_X = "px-4 md:px-10";
const H2 = "font-display text-3xl leading-none font-medium uppercase sm:text-[40px]";

const TONE: Record<ApproachTone, string> = {
  performance: "text-nh-orange",
  recovery: "text-nh-recovery",
  community: "text-nh-lime",
};

function Photo({ src, alt, className, eager = false }: { src: string; alt: string; className?: string; eager?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" className={cn("object-cover", className)} />;
}

function Hero() {
  return (
    <section className="relative isolate flex h-[min(100svh,715px)] min-h-[520px] items-end justify-center overflow-hidden bg-nh-night px-4 pb-[clamp(5rem,13.5vw,12.125rem)] sm:h-[clamp(560px,49.65vw,715px)]">
      <Photo src={HERO.image} alt="" eager className="absolute inset-0 -z-10 h-full w-full object-[62%_center]" />
      <h1 className="text-center font-display text-[clamp(2.25rem,5.2vw,3.125rem)] leading-none font-medium text-white">{HERO.title}</h1>
    </section>
  );
}

function Intro() {
  return (
    <section id={ANCHORS.why} className={cn("scroll-mt-28 pt-14 md:pt-[73px]", PAGE_X)}>
      <div className="mx-auto grid max-w-[1360px] gap-10 lg:grid-cols-[455px_minmax(0,731px)] lg:gap-[97px]">
        <div className="flex flex-col justify-between gap-8 lg:pt-3.5">
          <p className="max-w-[170px] font-display text-xl leading-[25px] font-medium text-nh-orange uppercase">{INTRO.kicker}</p>
          <Photo src={INTRO.image} alt="The NUHABIT training floor" className="hidden aspect-[455/237] w-full rounded-[5px] lg:block" />
        </div>
        <div>
          <h2 className={H2}>{INTRO.title}</h2>
          <p className="mt-1 max-w-[532px] font-display text-xl leading-7 text-white sm:text-2xl">{INTRO.lead}</p>
          <div className="mt-6 space-y-4 font-display text-base leading-tight whitespace-pre-line text-white md:mt-[34px]">
            {INTRO.paragraphs.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
          </div>
          <Photo src={INTRO.image} alt="The NUHABIT training floor" className="mt-8 aspect-[455/237] w-full rounded-[5px] lg:hidden" />
          <OrangeButton href={INTRO.cta.href} className="mt-8 md:mt-[62px]">{INTRO.cta.label}</OrangeButton>
        </div>
      </div>
    </section>
  );
}

function Approach() {
  return (
    <section id={ANCHORS.approach} aria-labelledby="approach-title" className={cn("scroll-mt-28 pt-24 lg:pt-[182px]", PAGE_X)}>
      <div className="mx-auto max-w-[1360px]">
        <h2 id="approach-title" className={H2}>{APPROACH.title}</h2>
        <ul className="mt-6 grid gap-12 md:mt-[35px] md:grid-cols-3 md:gap-[26px]">
          {APPROACH.items.map((item) => (
            <li key={item.title} className="flex flex-col">
              <Photo src={item.image} alt="" className="aspect-[435/434] w-full rounded-[5px]" />
              <h3 className={cn("mt-1 font-display text-2xl leading-7 font-extrabold uppercase", TONE[item.tone])}>{item.title}</h3>
              <p className={cn("mt-4 font-display text-base leading-tight text-white", item.bold ? "font-bold" : "font-normal")}>
                <span className="block">{item.lead}</span>
                {item.text}
              </p>
              <Link href={item.link.href} className="mt-5 self-start font-display text-sm text-white hover:text-nh-orange">
                {item.link.label} <span aria-hidden>↗</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The gradient band: the routine statement over it, then the training formats panel. */
function Routine() {
  return (
    <section id={ANCHORS.training} aria-labelledby="routine-title" className="relative isolate mt-24 scroll-mt-28 overflow-hidden pt-16 pb-24 lg:mt-[163px] lg:pt-[70px] lg:pb-[120px]">
      <Photo src={ROUTINE.image} alt="" className="absolute inset-0 -z-20 h-full w-full" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[229px] bg-gradient-to-b from-black to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[229px] bg-gradient-to-t from-black to-transparent" />
      <h2 id="routine-title" className="mx-auto max-w-[1115px] px-4 font-display text-[clamp(2rem,5vw,4.5rem)] leading-[0.8] font-bold text-white uppercase">
        <span className="block">{ROUTINE.lines[0]}</span>
        <span className="mt-3 block text-right sm:mt-0 sm:pl-[22%] sm:text-left">{ROUTINE.lines[1]}</span>
      </h2>
      <div className={cn("mt-16 lg:mt-[171px]", PAGE_X)}>
        <div className="mx-auto max-w-[1360px]">
          <TrainingFocus />
        </div>
      </div>
    </section>
  );
}

function Facilities() {
  return (
    <section id={ANCHORS.recovery} aria-labelledby="facilities-title" className="scroll-mt-28">
      <h2 id="facilities-title" className={cn(H2, "mx-auto max-w-[1440px]", PAGE_X)}>{FACILITIES.title}</h2>
      <ul
        tabIndex={0}
        aria-label="Facilities, scroll sideways for more"
        className="no-scrollbar mt-6 flex snap-x snap-mandatory scroll-px-4 gap-[23px] overflow-x-auto px-4 pb-2 focus-visible:outline-2 focus-visible:outline-nh-orange md:mt-[35px] md:scroll-px-10 md:px-10"
      >
        {FACILITIES.items.map((item) => (
          <li key={item.title} className="w-[78vw] max-w-[400px] shrink-0 snap-start sm:w-[400px]">
            <Photo src={item.image} alt="" className="aspect-[400/434] w-full rounded-[5px]" />
            <h3 className="mt-1 font-display text-2xl leading-7 font-extrabold text-white uppercase">{item.title}</h3>
            <p className="mt-2 font-display text-base leading-tight text-white">{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Community() {
  return (
    <section id={ANCHORS.community} aria-labelledby="community-title" className="relative isolate mt-24 min-h-[640px] scroll-mt-20 overflow-hidden bg-[#d9d9d6] lg:mt-[148px] lg:aspect-[1440/827] lg:min-h-0">
      <Photo src={COMMUNITY.image} alt="Four NUHABIT members laughing together after a workout" className="absolute inset-0 -z-10 h-full w-full object-[40%_bottom]" />
      <div className={cn("pt-10 lg:pt-[57px]", PAGE_X)}>
        <div className="mx-auto max-w-[1360px] text-black">
          <h2 id="community-title" className={H2}>{COMMUNITY.title}</h2>
          <p className="mt-2 font-display text-xl leading-7 sm:text-2xl">{COMMUNITY.lead}</p>
          <p className="mt-2.5 max-w-[565px] font-display text-base leading-tight">{COMMUNITY.text}</p>
          <div className="mt-8 md:mt-12">
            <TrialButton>{COMMUNITY.cta}</TrialButton>
          </div>
        </div>
      </div>
    </section>
  );
}

function Location() {
  return (
    <section id={ANCHORS.location} aria-labelledby="location-title" className="relative isolate h-[560px] scroll-mt-20 overflow-hidden bg-[#e8e6e1] md:h-[520px]">
      <iframe
        title={`Map of ${LOCATION.name}`}
        src={googleMapsEmbedUrl(LOCATION.mapQuery)}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="absolute inset-0 -z-10 h-full w-full border-0"
      />
      <div className={cn("pointer-events-none pt-4 md:pt-[76px]", PAGE_X)}>
        <div className="mx-auto max-w-[1360px]">
          <div className="pointer-events-auto flex flex-col rounded-[5px] bg-[#d7d7d7]/30 p-6 text-black backdrop-blur-md sm:w-[357px] md:min-h-[367px] md:px-[29px] md:pt-[26px] md:pb-8">
            <h2 id="location-title" className="font-display text-[40px] leading-7 font-medium uppercase">{LOCATION.title}</h2>
            <address className="mt-8 font-display text-base leading-tight not-italic">
              {LOCATION.name}
              {LOCATION.lines.map((line) => <span key={line} className="block">{line}</span>)}
            </address>
            <a
              href={googleMapsUrl(LOCATION.mapQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex h-10 items-center justify-center self-start rounded-full bg-nh-orange px-10 font-display text-sm font-extrabold whitespace-nowrap text-black uppercase transition-colors hover:bg-[#f09a1c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black md:mt-auto"
            >
              {LOCATION.cta}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The Instagram grid as a slow marquee; it links to the Instagram profile when one is set. */
function Socials({ social }: { social: SocialContent }) {
  const strip = (copy: number) => (
    <div key={copy} className="flex shrink-0">
      {SOCIALS.strips.map((s) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={s.src} src={s.src} alt="" width={s.width} height={s.height} loading="lazy" className="h-[260px] w-auto max-w-none sm:h-[422px]" />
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
      <div className={cn("mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4", PAGE_X)}>
        <h2 id="socials-title" className={cn(H2, "tracking-[-0.01em]")}>{SOCIALS.title}</h2>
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

export function HomePage({ social }: { social: SocialContent }) {
  return (
    <div className="bg-black text-white">
      <Hero />
      <Intro />
      <Approach />
      <Routine />
      <Facilities />
      <Community />
      <Location />
      <Socials social={social} />
      <div aria-hidden className="h-24 lg:h-[144px]" />
    </div>
  );
}
