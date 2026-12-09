"use client";

import {
  Check,
  Dumbbell,
  Footprints,
  Gauge,
  MoveRight,
  Play,
  Target,
  Timer,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import type { Exercise, ExerciseCategory } from "@/lib/gym/hyrox";
import { VideoSheet } from "../components/video-sheet";
import { useT } from "../lib/i18n";
import { useExerciseLibrary } from "../lib/queries-workout";
import { TrainTabs } from "./train-tabs";
import { Spinner } from "../ui";

const CATEGORY_ICON: Record<ExerciseCategory, LucideIcon> = {
  ERG: Gauge,
  SLED: MoveRight,
  JUMP: Zap,
  CARRY: Dumbbell,
  LUNGE: Footprints,
  THROW: Target,
  RUN: Timer,
  CONDITIONING: Zap,
};

/* Panduan yang sudah dibuka disimpan di perangkat, cukup untuk centang dan progres. */
const WATCHED_KEY = "nh-guides-watched";
const WATCHED_EVENT = "nh-guides-watched";

function subscribeWatched(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(WATCHED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(WATCHED_EVENT, onChange);
  };
}
const readWatched = () => localStorage.getItem(WATCHED_KEY) ?? "[]";
const noWatched = () => "[]";

function markWatched(id: string) {
  const ids = new Set<string>(JSON.parse(readWatched()));
  ids.add(id);
  localStorage.setItem(WATCHED_KEY, JSON.stringify([...ids]));
  window.dispatchEvent(new Event(WATCHED_EVENT));
}

function StationTile({ ex, watched, onPlay }: { ex: Exercise; watched: boolean; onPlay: () => void }) {
  const t = useT();
  const Icon = CATEGORY_ICON[ex.category];
  const spec = [
    ex.defaultSpec.distanceM ? `${ex.defaultSpec.distanceM} m` : null,
    ex.defaultSpec.reps ? `${ex.defaultSpec.reps} ${t("reps")}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <button
      onClick={onPlay}
      className="nh-surface-ink relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-3xl p-4 text-left text-white shadow-[0_10px_30px_rgb(19_19_19/0.18)] transition-transform duration-150 active:scale-[0.97]"
    >
      <span
        aria-hidden
        className="nh-display pointer-events-none absolute -right-2 -bottom-6 text-[7.5rem] leading-none text-white/[0.06]"
      >
        {ex.hyroxStationOrder ?? ""}
      </span>
      <div className="flex items-start justify-between">
        <span className="flex size-9 items-center justify-center rounded-2xl bg-white/10">
          <Icon size={18} strokeWidth={2.2} />
        </span>
        {watched ? (
          <span className="flex size-6 items-center justify-center rounded-full bg-nh-lime text-nh-ink" aria-label={t("Watched")}>
            <Check size={14} strokeWidth={3} />
          </span>
        ) : null}
      </div>
      <div className="relative">
        {ex.hyroxStationOrder ? (
          <p className="text-[10px] font-bold tracking-[0.18em] text-white/50 uppercase">
            {t("Station {n}", { n: ex.hyroxStationOrder })}
          </p>
        ) : null}
        <p className="nh-display mt-1 text-lg leading-tight">{ex.name}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="truncate text-xs text-white/60">{spec || t("Technique guide")}</span>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-nh-lime text-nh-ink">
            <Play size={14} fill="currentColor" />
          </span>
        </div>
      </div>
    </button>
  );
}

function StationGrid({ items, watched, onPlay }: { items: Exercise[]; watched: Set<string>; onPlay: (ex: Exercise) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map((ex) => (
        <StationTile key={ex.id} ex={ex} watched={watched.has(ex.id)} onPlay={() => onPlay(ex)} />
      ))}
    </div>
  );
}

/** Dedicated technique library: one how-to video per exercise. */
export function TutorialsPage() {
  const t = useT();
  const { data: library, isLoading } = useExerciseLibrary();
  const [playing, setPlaying] = useState<Exercise | null>(null);
  const watchedRaw = useSyncExternalStore(subscribeWatched, readWatched, noWatched);

  if (isLoading || !library) return <Spinner label={t("Loading guides…")} />;

  const watched = new Set<string>(JSON.parse(watchedRaw));
  const withVideo = library.exercises.filter((e) => e.videoUrl);
  // Referensi: stasiun race + lari (id "ex_run"); di sini lari dikenali dari kategorinya.
  const isRaceMovement = (e: Exercise) => e.hyroxStationOrder !== null || e.category === "RUN";
  const stations = withVideo
    .filter(isRaceMovement)
    .sort((a, b) => (a.hyroxStationOrder ?? 0) - (b.hyroxStationOrder ?? 0));
  const alternatives = withVideo.filter((e) => !isRaceMovement(e));
  const done = withVideo.filter((e) => watched.has(e.id)).length;
  const next = stations.find((e) => !watched.has(e.id)) ?? stations[0];

  const play = (ex: Exercise) => {
    markWatched(ex.id);
    setPlaying(ex);
  };

  return (
    <div className="flex flex-col gap-5">
      <h1 className="nh-display text-3xl">{t("Guides")}</h1>
      <TrainTabs />

      <section className="relative isolate overflow-hidden rounded-3xl p-5 text-white shadow-[0_14px_40px_rgb(19_19_19/0.22)]">
        <Image
          src="/site/home/training-hybrid.webp"
          alt=""
          fill
          sizes="(min-width: 640px) 480px, 100vw"
          className="-z-20 object-cover"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#131313] via-[#131313]/75 to-[#131313]/30" />

        <p className="text-[10px] font-bold tracking-[0.22em] text-white/60 uppercase">{t("Technique library")}</p>
        <p className="nh-display mt-16 text-3xl leading-tight">{t("Master all 8 stations.")}</p>
        <p className="mt-1.5 text-sm text-white/70">{t("One short video per movement - watch before you race the clock.")}</p>

        <div className="mt-4 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-nh-lime transition-[width] duration-500"
              style={{ width: `${withVideo.length ? (done / withVideo.length) * 100 : 0}%` }}
            />
          </div>
          <span className="text-xs font-bold text-white/80 tabular-nums">
            {t("{done}/{total} watched", { done, total: withVideo.length })}
          </span>
        </div>

        {next ? (
          <button onClick={() => play(next)} className="nh-btn-brand mt-4 w-full">
            <Play size={16} fill="currentColor" />
            {next.hyroxStationOrder
              ? t("Play station {n}: {name}", { n: next.hyroxStationOrder, name: next.name })
              : next.name}
          </button>
        ) : null}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between px-1">
          <p className="text-[11px] font-extrabold tracking-[0.16em] text-nh-muted uppercase">{t("Race stations")}</p>
          <p className="text-[11px] font-semibold text-nh-muted">{t("1 km run before each station")}</p>
        </div>
        <StationGrid items={stations} watched={watched} onPlay={play} />
      </section>

      {alternatives.length > 0 ? (
        <section>
          <p className="mb-3 px-1 text-[11px] font-extrabold tracking-[0.16em] text-nh-muted uppercase">{t("Substitutes")}</p>
          <StationGrid items={alternatives} watched={watched} onPlay={play} />
        </section>
      ) : null}

      {playing?.videoUrl ? (
        <VideoSheet title={playing.name} videoUrl={playing.videoUrl} onClose={() => setPlaying(null)} />
      ) : null}
    </div>
  );
}
