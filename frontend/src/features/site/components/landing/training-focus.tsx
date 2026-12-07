import { TRAINING } from "./content";

/** "Train with purpose" panel as drawn in the design: the open format, the others dimmed, a photo. */
export function TrainingFocus() {
  return (
    <div className="grid gap-8 rounded-[5px] bg-nh-panel/50 p-6 backdrop-blur-sm md:p-9 lg:min-h-[600px] lg:grid-cols-[minmax(0,1fr)_minmax(0,655px)] lg:gap-10 lg:py-[39px] lg:pr-[25px] lg:pl-9">
      <div>
        <p className="font-display text-xl leading-7 text-nh-orange uppercase">{TRAINING.kicker}</p>
        <h3 className="mt-6 font-display text-[28px] leading-none font-bold text-white uppercase sm:text-[40px] md:mt-[18px]">{TRAINING.active.title}</h3>
        <p className="mt-3 max-w-[428px] font-display text-base leading-tight text-white">{TRAINING.active.text}</p>
        <ul className="mt-10 flex flex-col gap-10 md:mt-[40px]">
          {TRAINING.others.map((title) => (
            <li key={title} className="font-display text-[28px] leading-none font-medium text-white/35 uppercase sm:text-[40px]">{title}</li>
          ))}
        </ul>
      </div>
      <div className="overflow-hidden rounded-[5px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={TRAINING.image} alt="Hybrid training at NUHABIT" loading="lazy" className="aspect-[655/523] h-full w-full object-cover" />
      </div>
    </div>
  );
}
