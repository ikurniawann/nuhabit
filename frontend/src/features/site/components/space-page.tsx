import { SPACE } from "./about/content";
import { GettingHere } from "./about/getting-here";
import { Container, PageHero, Picture, Section } from "./site-section";

/** The Space, written from the NUHABIT deck: the zones of Pasaraya Blok M, renders and how to get there. */
export function SpacePage() {
  return (
    <>
      <PageHero kicker={SPACE.kicker} title={SPACE.title} text={SPACE.text} image={SPACE.image} />
      <Section className="pt-4">
        <Container className="space-y-10 md:space-y-16">
          {SPACE.zones.map((zone) => (
            <article
              key={zone.title}
              className="grid grid-cols-1 items-center gap-6 md:grid-cols-2 md:gap-12 md:[&:nth-child(even)>img:first-child]:order-2"
            >
              <Picture src={zone.image} alt={zone.title} className="aspect-[16/10] w-full" />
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
            {SPACE.gallery.map((src) => (
              <li key={src}><Picture src={src} alt="" className="aspect-[16/10] w-full" /></li>
            ))}
          </ul>
        </Container>
      </Section>
      <Section className="pt-0">
        <Container>
          <GettingHere />
        </Container>
      </Section>
    </>
  );
}
