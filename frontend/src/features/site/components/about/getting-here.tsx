import type { LocationContent } from "../../types";
import { googleMapsUrl } from "../landing/content";
import { Kicker, Tile } from "../site-section";

/** Pasaraya Blok M: the address, how far it is from nearby areas and the building's entrances. */
export function GettingHere({ location }: { location: LocationContent }) {
  return (
    <Tile className="grid gap-8 p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] md:p-9">
      <div className="space-y-4">
        <Kicker>{location.kicker}</Kicker>
        <h2 className="font-display text-3xl leading-none font-medium text-white uppercase sm:text-[40px]">{location.title}</h2>
        <address className="font-display text-base leading-snug text-white/80 not-italic">
          {location.name}
          {location.address.map((line, i) => <span key={i} className="block">{line}</span>)}
        </address>
        <a
          href={googleMapsUrl(location.map_query)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center rounded-full bg-nh-orange px-8 font-display text-sm font-extrabold text-black uppercase hover:bg-[#f09a1c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {location.map_label}
        </a>
      </div>
      <div>
        <h3 className="font-display text-base font-medium text-nh-orange uppercase">Around the location</h3>
        <ul className="mt-4 divide-y divide-white/10">
          {location.distances.map((d, i) => (
            <li key={`${i}-${d.place}`} className="flex items-baseline justify-between py-2.5 font-display text-base text-white">
              <span>{d.place}</span>
              <span className="text-white/60">{d.km} km</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="font-display text-base font-medium text-nh-orange uppercase">Ways in</h3>
        <ul className="mt-4 divide-y divide-white/10">
          {location.entrances.map((e, i) => (
            <li key={i} className="py-2.5 font-display text-base text-white">{e}</li>
          ))}
        </ul>
      </div>
    </Tile>
  );
}
