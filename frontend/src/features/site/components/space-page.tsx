import type { LocationContent, VenueContent } from "../types";
import { GettingHere } from "./about/getting-here";
import { Container, PageHero, Picture, Section } from "./site-section";

/** The Space, written from the NUHABIT deck: the zones of Pasaraya Blok M, renders and how to get there. */
export function SpacePage({ venue, location }: { venue: VenueContent; location: LocationContent }) {
  return (
    <>
      <PageHero kicker={venue.kicker} title={venue.title} text={venue.text} image={venue.image_url} />
      <Section className="pt-4">
        <Container className="space-y-10 md:space-y-16">
          {venue.zones.map((zone, i) => (
            <article
              key={`${i}-${zone.title}`}
              className="grid grid-cols-1 items-center gap-6 md:grid-cols-2 md:gap-12 md:[&:nth-child(even)>img:first-child]:order-2"
            >
              <Picture src={zone.image_url} alt={zone.title} className="aspect-[16/10] w-full" />
              <div className="space-y-3">
                <h2 className="font-display text-3xl leading-none font-medium text-white uppercase sm:text-[40px]">{zone.title}</h2>
                <p className="max-w-[520px] font-display text-lg leading-7 text-white/85">{zone.text}</p>
              </div>
            </article>
          ))}
        </Container>
      </Section>
      <Section className="pt-0">
        <Container>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-[23px]">
            {venue.gallery.map((photo, i) => (
              <li key={`${i}-${photo.image_url}`}><Picture src={photo.image_url} alt="" className="aspect-[16/10] w-full" /></li>
            ))}
          </ul>
        </Container>
      </Section>
      <Section className="pt-0">
        <Container>
          <GettingHere location={location} />
        </Container>
      </Section>
    </>
  );
}
