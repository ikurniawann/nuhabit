import { cn } from "@/lib/utils";
import { STORY, type HabitTone } from "./about/content";
import { OrangeButton } from "./landing/landing-header";
import { Container, Kicker, PageHero, Picture, Section, SectionHeading, Tile } from "./site-section";

const TONE: Record<HabitTone, string> = {
  performance: "text-nh-orange",
  recovery: "text-[#5b6be0]",
  fuel: "text-nh-paper",
  community: "text-nh-lime",
};

/** Our Story, written from the NUHABIT deck: the vision, the four habits and a day at the gym. */
export function BrandPage() {
  const { shift, habits, day, cta } = STORY;
  return (
    <>
      <PageHero kicker={STORY.kicker} title={STORY.title} text={STORY.text} image={STORY.image} />

      <Section>
        <Container className="grid gap-6 lg:grid-cols-[455px_minmax(0,731px)] lg:gap-[97px]">
          <div className="lg:pt-2.5"><Kicker>{shift.kicker}</Kicker></div>
          <div className="space-y-5">
            <h2 className="font-display text-3xl leading-none font-medium text-white uppercase sm:text-[40px]">{shift.title}</h2>
            <p className="max-w-[640px] font-display text-lg leading-7 text-white/85 sm:text-xl">{shift.text}</p>
          </div>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container className="space-y-8">
          <SectionHeading kicker={habits.kicker} title={habits.title} />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {habits.items.map((item) => (
              <li key={item.title}>
                <Tile className="h-full space-y-4 md:p-7">
                  <h3 className={cn("font-display text-2xl leading-7 font-extrabold uppercase", TONE[item.tone])}>{item.title}</h3>
                  <ul className="space-y-1.5 font-display text-base text-white/85">
                    {item.points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                </Tile>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container className="space-y-8">
          <SectionHeading kicker={day.kicker} title={day.title} text={day.text} />
          <ol className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {day.moments.map((m) => (
              <li key={m.time}>
                <Picture src={m.image} alt="" className="aspect-[3/4] w-full" />
                <p className="mt-3 font-display text-xl font-bold text-nh-orange">{m.time}</p>
                <p className="font-display text-base text-white uppercase">{m.label}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container className="flex flex-col items-center gap-6 text-center">
          <h2 className="font-display text-3xl leading-none font-medium text-white uppercase sm:text-[50px]">{cta.title}</h2>
          <OrangeButton href={cta.href}>{cta.label}</OrangeButton>
        </Container>
      </Section>
    </>
  );
}
