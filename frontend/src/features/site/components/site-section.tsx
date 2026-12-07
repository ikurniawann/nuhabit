// Design rules for the public site: docs/design/website-2026.md
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1440px] px-4 md:px-10", className)}>{children}</div>;
}

export function Section({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return <section id={id} className={cn("py-12 md:py-[73px]", className)}>{children}</section>;
}

/** The orange line above a heading ("NOT YOUR ORDINARY GYM" in the design). */
export function Kicker({ children }: { children: ReactNode; onInk?: boolean }) {
  return <p className="font-display text-base leading-6 font-medium text-nh-orange uppercase md:text-xl">{children}</p>;
}

export function SectionHeading({
  kicker,
  title,
  text,
  as: Tag = "h2",
}: {
  kicker?: string;
  title: string;
  text?: string;
  as?: "h1" | "h2";
  onInk?: boolean;
}) {
  return (
    <div className="max-w-3xl space-y-3">
      {kicker ? <Kicker>{kicker}</Kicker> : null}
      <Tag className={cn("font-display text-3xl leading-none font-medium text-balance text-white uppercase sm:text-[40px]", Tag === "h1" && "sm:text-[50px]")}>
        {title}
      </Tag>
      {text ? <p className="max-w-[640px] font-display text-base leading-snug text-white/80 md:text-lg">{text}</p> : null}
    </div>
  );
}

/** A translucent dark panel with a 5px radius, the design's card. */
export function Tile({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-[5px] bg-nh-panel/50 p-6", className)}>{children}</div>;
}

/** An image or a neutral placeholder when the URL is empty. */
export function Picture({ src, alt, className }: { src: string | null | undefined; alt: string; className?: string }) {
  if (!src) {
    return <div aria-hidden className={cn("rounded-[5px] bg-nh-panel", className)} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={cn("rounded-[5px] object-cover", className)} />;
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="rounded-[5px] bg-nh-panel/50 px-6 py-10 text-center text-sm text-white/60">{children}</p>;
}

/** The old grid-intersection mark. The 2026 design has none, so it renders nothing. */
export function Crosshair(_props: { className?: string; onInk?: boolean }) {
  return null;
}

/** The orange circle with an arrow that ends display links. */
export function ArrowSquare({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-nh-orange text-black transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5", className)}>
      <ArrowUpRight className="size-5" />
    </span>
  );
}

/** Stock photos shipped with the member app, used until the editor sets real ones. */
export const FALLBACK_PHOTOS = {
  hero: "/member-assets/img/hero-login.jpg",
  method: "/member-assets/img/class-mob.jpg",
  community: "/member-assets/img/class-test.jpg",
  classes: ["/member-assets/img/class-str.jpg", "/member-assets/img/class-eng.jpg", "/member-assets/img/class-wod.jpg", "/member-assets/img/class-fund.jpg"],
} as const;

/** Sub-page header: kicker, title and text on the left, an optional photo on the right (like the home intro). */
export function PageHero({ kicker, title, text, image, children }: {
  kicker: string;
  title: string;
  text?: string;
  image?: string;
  children?: ReactNode;
}) {
  return (
    <Section className="pb-8 md:pb-10">
      <Container>
        <div className={cn("grid gap-8 lg:gap-[60px]", image && "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]")}>
          <div className="flex flex-col justify-end gap-5">
            <Kicker>{kicker}</Kicker>
            <h1 className="font-display text-4xl leading-none font-medium text-balance text-white uppercase sm:text-[50px]">{title}</h1>
            {text ? <p className="max-w-[560px] font-display text-lg leading-7 text-white/85 sm:text-2xl sm:leading-8">{text}</p> : null}
            {children ? <div className="flex flex-wrap gap-3 pt-3">{children}</div> : null}
          </div>
          {image ? (
            <Picture src={image} alt="" className="aspect-[16/10] h-full w-full sm:aspect-[21/9] lg:aspect-auto lg:min-h-[22rem]" />
          ) : null}
        </div>
      </Container>
    </Section>
  );
}

/** The timetable page, opened on a branch when one is known. */
export function timetableHref(branchSlug?: string): string {
  return branchSlug ? `/training/timetable?branch=${encodeURIComponent(branchSlug)}` : "/training/timetable";
}
