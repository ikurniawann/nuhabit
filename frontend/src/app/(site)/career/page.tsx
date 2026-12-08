"use client";

/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BriefcaseBusiness,
  ChevronDown,
  Clock3,
  MapPin,
} from "lucide-react";

const studioImages = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDJr8IKAu_mCH2MXuI0aBsNIWp2CsmUx2bPP--qivo51UWxxyAdNGCKrk_1XY7XHmZ_wAZLFWYTKuFjdHi0-4zAZanbIiUxWbpBU-ZkJedhWA7FCcObdBkJaLGL3PHefi86Y984mxF1mw843hAo6Ip1R4ia5c_LN2Pv1hLYMDdwBC9rQEjdxterd171OS-FTEK2sYSDoW1aagus7Gp-WoN9KGhI5NmQt8HqbJmn9xoVU5Om859B60lbw67wnqYWuS7LhAnmXiLIeGc",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuB-QbuLlImiqXu15EoPcx4w3iKZkKC-2E67oGPDGX4zjVMb8-0kFSuNAiOy4uEorrWyRSDJ2MsUc8U9dMywq3_UGDgy6YU3zoRxRCNcxZrRHIWKDgg-d2cM_FJV7MrpJm6K_up6b4hREXMWt1w_73zaub3XUMPVOCD4UfN1rXcb52zPrcdGU4gFdOR1GLufis_GC9Tx3zarzTU6x1toa0NLiLmB-hM5qz8zxffbQ491hUKCLOydanez-5fkrD0S2cD3znhPKpv1AN8",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDtAxc1rnIOAcMycwzDJ2jEEGuvbAE8ZPq74bOgyELlKvw7WuCbiSmXR3l2l3S4Ylf48ohds6dYc6SrLy21jIuX1fFYe10TJG2ferRBZwbcQ8O_GFcykkLBjYCxcKK0rdFLRvNKLjLH5gOpcv11EMPTul-JXocjEiFAXPy2lyZscWfuS2t9xGIqcWSLv3Aylj5gMOuhg-2XY2hRBCVRFXr5-g9PINz0kS1j-_69ISAUOyI1U23JOGIAsAIoD7NOhdqlBlHJFhhlbbw",
];

interface JobOpening {
  id: string;
  position_id: string | null;
  brand_id: string | null;
  department_id: string | null;
  title: string;
  slug: string;
  department: string;
  location: string;
  employment_type: string;
  work_mode: string;
  headcount: number;
  description: string | null;
  requirements: string | null;
  benefits: string | null;
  closing_date: string | null;
  department_ref?: { id: string; name: string; code: string } | null;
}

async function fetchPublicJobs(): Promise<JobOpening[]> {
  const res = await fetch("/api/job-openings/public");
  const json: { data?: unknown } = await res.json();
  return Array.isArray(json.data) ? (json.data as JobOpening[]) : [];
}

export default function CareerPage() {
  const [showNotice, setShowNotice] = useState(true);
  // A failed load shows an empty list ("No open positions"), as before.
  const { data: jobs, isPending: jobsLoading } = useQuery({ queryKey: ["career-jobs"], queryFn: fetchPublicJobs });

  const departments = useMemo(() => {
    const groups = new Map<string, JobOpening[]>();
    (jobs ?? []).forEach((job) => {
      const key = job.department_ref?.name || job.department || "Operations";
      groups.set(key, [...(groups.get(key) || []), job]);
    });
    return Array.from(groups.entries()).map(([name, roles]) => ({ name, roles }));
  }, [jobs]);

  return (
    <div className="bg-black text-white career-roundo">

      <div className="overflow-x-hidden pb-20 pt-10 sm:pt-14">
        <section className="mx-auto mb-20 max-w-[1280px] px-4 text-center sm:px-6 lg:px-10">
          <h1 className="mb-6 font-display text-4xl leading-none font-medium uppercase sm:text-[50px]">
            Join our team
          </h1>
          <div className="mx-auto max-w-3xl space-y-6 text-lg leading-relaxed text-white/75">
            <p>
              NüHabit is growing a team that builds warm, imaginative, and precise experiences across hospitality,
              media, design, and technology.
            </p>
            <p>
              If you are passionate about making thoughtful work at 150% and discovering new possibilities, we would love to
              meet you.
            </p>
          </div>
        </section>

        <section className="mb-20 w-full overflow-hidden">
          <div className="mx-auto mb-6 max-w-[1280px] px-4 sm:px-6 lg:px-10">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-white/75">Our Studio Space</h2>
          </div>
          <div className="relative flex w-full overflow-hidden">
            <div className="career-marquee flex whitespace-nowrap">
              {[...studioImages, ...studioImages].map((src, index) => (
                <div key={`${src}-${index}`} className="group relative mx-2 aspect-[3/4] w-[58vw] shrink-0 cursor-crosshair sm:w-[35vw] md:w-[25vw]">
                  <img src={src} alt={`Studio ${index + 1}`} className="h-full w-full object-cover grayscale" />
                  <div className="absolute inset-0 bg-black opacity-40 transition-opacity duration-700 group-hover:opacity-20" />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="open-roles" className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-10">
          <div className="space-y-3">
            {jobsLoading && (
              <div className="border-y border-white/15 py-10 text-center text-white/75">
                Loading open roles...
              </div>
            )}

            {!jobsLoading && departments.length === 0 && (
              <div className="border-y border-white/15 py-10 text-center text-white/75">
                No open positions at this time. Check back later.
              </div>
            )}

            {!jobsLoading && departments.map((department) => (
              <details key={department.name} className="group border-b border-white/15 open:pb-6" open={department.roles.length > 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-6">
                  <h2 className="font-display text-2xl font-medium leading-tight uppercase">{department.name}</h2>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-bold uppercase tracking-[0.18em] text-white/75">
                      {department.roles.length} Positions
                    </span>
                    <ChevronDown className="h-5 w-5 transition-transform duration-300 group-open:rotate-180" />
                  </div>
                </summary>

                {department.roles.length === 0 ? (
                  <div className="py-6 text-center italic text-white/75">No open positions at this time. Check back later.</div>
                ) : (
                  <div className="space-y-2 px-1">
                    {department.roles.map((job) => (
                      <Link
                        key={job.id}
                        href={`/portal?job_opening_id=${job.id}&position_id=${job.position_id || ""}&brand_id=${job.brand_id || ""}`}
                        className="group/item flex flex-col justify-between gap-4 rounded-[5px] bg-nh-panel/50 p-6 transition-all duration-300 hover:bg-nh-panel md:flex-row md:items-center"
                      >
                        <div>
                          <h3 className="text-2xl font-medium leading-tight transition-colors group-hover/item:text-nh-orange">
                            {job.title}
                          </h3>
                          <div className="mt-3 flex flex-wrap items-center gap-6 text-sm font-medium text-white/75">
                            <span className="flex items-center gap-1.5">
                              <MapPin className="h-4 w-4" />
                              {job.location}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Clock3 className="h-4 w-4" />
                              {job.employment_type}
                            </span>
                          </div>
                          {job.description && (
                            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75">
                              {job.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] transition-colors hover:border-nh-orange hover:text-nh-orange">
                            View Details
                          </span>
                          <span className="hidden rounded-full border border-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] md:inline-block">
                            {job.work_mode}
                          </span>
                          <ArrowRight className="h-5 w-5 -translate-x-2 text-nh-orange opacity-0 transition-all duration-300 group-hover/item:translate-x-0 group-hover/item:opacity-100" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-20 max-w-[1280px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col items-center justify-between gap-10 rounded-[5px] bg-nh-panel/50 p-8 text-center md:flex-row md:p-16 md:text-left">
            <div className="max-w-xl">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-nh-orange text-black">
                <BriefcaseBusiness className="h-5 w-5" />
              </div>
              <h2 className="mb-3 font-display text-3xl font-medium leading-tight uppercase">Don&apos;t see a role for you?</h2>
              <p className="text-base leading-relaxed text-white/75">
                We are always on the lookout for exceptional talent. Send us your profile and let&apos;s start a conversation
                about future possibilities.
              </p>
            </div>
            <Link
              href="/portal"
              className="whitespace-nowrap rounded-full bg-nh-orange px-10 py-3 font-display text-sm font-extrabold uppercase text-black transition-colors hover:bg-[#f09a1c]"
            >
              General Application
            </Link>
          </div>
        </section>
      </div>


      {showNotice && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm px-2 sm:bottom-6 sm:right-6">
          <div className="rounded-lg border border-white/10 bg-nh-night p-6 text-white shadow-2xl">
            <p className="mb-5 text-xs font-semibold leading-relaxed opacity-80">
              All current job openings are posted first on our official website. Please avoid filling out forms on
              third-party platforms, downloading apps, or sharing personal information outside official channels.
            </p>
            <button
              type="button"
              onClick={() => setShowNotice(false)}
              className="w-full rounded-full border border-white/15 py-3 text-sm font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-nh-orange hover:text-black hover:border-nh-orange"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
