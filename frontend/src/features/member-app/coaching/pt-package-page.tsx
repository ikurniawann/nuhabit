"use client";

import { Check, CheckCircle2, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ApiError } from "../lib/api";
import { joinDot } from "../lib/classes-view";
import { fill, useT } from "../lib/i18n";
import { initialsOf } from "../lib/initials";
import { m } from "../lib/links";
import { useOrderPtPackage, usePtOptions, usePtPackages } from "../lib/queries-coaching";
import { Spinner, formatIdr } from "../ui";

/**
 * Order a PT package: pick the trainer, then the number of sessions, then
 * confirm the summary. The trainer approves it and the front desk takes the
 * payment, so nothing is charged here.
 */
export function PtPackagePage() {
  const t = useT();
  const { data: options, isLoading } = usePtOptions();
  const [coachId, setCoachId] = useState("");
  const [packageId, setPackageId] = useState("");
  const [checked, setChecked] = useState<number[]>([]);
  const [error, setError] = useState("");
  const packages = usePtPackages(coachId);
  const order = useOrderPtPackage();

  if (isLoading) return <Spinner label={t("Loading coaches…")} />;

  const coach = options?.coaches.find((c) => c.id === coachId);
  const pkg = packages.data?.find((p) => p.id === packageId);

  if (order.isSuccess && coach && pkg) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3 pt-6 text-center">
          <CheckCircle2 size={64} className="text-nh-ok" />
          <h1 className="nh-display text-3xl font-black">{t("Order sent")}</h1>
          <p className="text-nh-muted">{joinDot(pkg.name, coach.name, formatIdr(pkg.price_idr))}</p>
        </div>
        <ol className="nh-card flex flex-col gap-3 text-sm">
          <li>
            <p className="font-black">{fill(t("1. {coach} approves the order"), { coach: coach.name })}</p>
            <p className="text-nh-muted">{t("You get a notification when it happens.")}</p>
          </li>
          <li>
            <p className="font-black">{t("2. Pay at the front desk")}</p>
            <p className="text-nh-muted">{t("Show this order within 7 days. Your PT credits are ready right after.")}</p>
          </li>
        </ol>
        <Link href={m("/pt")} className="nh-btn-brand">
          {t("See my order")}
        </Link>
      </div>
    );
  }

  const confirmations =
    coach && pkg
      ? [
          fill(t("My trainer is {coach}. The sessions are for this trainer only."), { coach: coach.name }),
          fill(t("I get {n} sessions, valid {days} days after payment."), { n: pkg.sessions, days: pkg.validity_days }),
          fill(t("I pay {price} at the front desk."), { price: formatIdr(pkg.price_idr) }),
        ]
      : [];

  const submit = async () => {
    if (!coach || !pkg) return;
    setError("");
    try {
      await order.mutateAsync({ coach_id: coach.id, package_id: pkg.id });
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("Request failed."));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <Link href={m("/pt")} className="flex items-center gap-1 text-sm font-bold text-nh-muted">
        <ChevronLeft size={16} />
        {t("Personal training")}
      </Link>
      <div>
        <h1 className="nh-display text-3xl font-black">{t("Buy a PT package")}</h1>
        <p className="mt-1 text-sm text-nh-muted">{t("Order here, pay at the front desk once your trainer approves.")}</p>
      </div>

      <section className="flex flex-col gap-2">
        <p className="nh-label !mb-0">{t("Trainer")}</p>
        {options && options.coaches.length > 0 ? (
          options.coaches.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setCoachId(c.id);
                setPackageId("");
                setChecked([]);
              }}
              className="nh-card flex items-center gap-3 !p-3 text-left"
              aria-pressed={c.id === coachId}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-nh-ink-soft text-sm font-black text-white">
                {initialsOf(c.name)}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-black">{c.name}</span>
                <span className="block truncate text-xs text-nh-muted">{c.specialization || t("Coach")}</span>
              </span>
            </button>
          ))
        ) : (
          <div className="nh-card text-sm text-nh-muted">{t("No coach is taking personal training sessions yet.")}</div>
        )}
      </section>

      {coach ? (
        <section className="flex flex-col gap-2">
          <p className="nh-label !mb-0">{t("Package")}</p>
          {packages.isLoading ? (
            <Spinner label={t("Loading packages…")} />
          ) : packages.isError ? (
            <div className="nh-card text-sm text-nh-danger">{packages.error.message}</div>
          ) : packages.data?.length === 0 ? (
            <div className="nh-card text-sm text-nh-muted">{t("No PT packages on sale yet. Ask the front desk.")}</div>
          ) : (
            packages.data?.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setPackageId(p.id);
                  setChecked([]);
                }}
                className="nh-card flex items-center justify-between gap-3 text-left"
                aria-pressed={p.id === packageId}
              >
                <span className="min-w-0">
                  <span className="block font-black">{p.name}</span>
                  <span className="block text-sm text-nh-muted">
                    {fill(t("{n} sessions · valid {days} days"), { n: p.sessions, days: p.validity_days })}
                  </span>
                  {p.description ? <span className="mt-0.5 block text-xs text-nh-muted">{p.description}</span> : null}
                </span>
                <span className="flex shrink-0 items-center gap-2 font-black text-nh-forest">
                  {formatIdr(p.price_idr)}
                  {p.id === packageId ? <Check size={18} /> : null}
                </span>
              </button>
            ))
          )}
        </section>
      ) : null}

      {coach && pkg ? (
        <>
          <section className="nh-card flex flex-col gap-1.5 text-sm">
            <p className="nh-label !mb-0">{t("Order summary")}</p>
            {[
              [t("Trainer"), coach.name],
              [t("Package"), pkg.name],
              [t("Sessions"), String(pkg.sessions)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <span className="text-nh-muted">{label}</span>
                <span className="text-right font-bold">{value}</span>
              </div>
            ))}
            <div className="mt-1 flex justify-between border-t border-nh-line pt-2 font-black">
              <span>{t("Total")}</span>
              <span className="text-nh-forest">{formatIdr(pkg.price_idr)}</span>
            </div>
          </section>

          <section className="flex flex-col gap-3">
            {confirmations.map((text, i) => (
              <label key={text} className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5 shrink-0 accent-nh-forest"
                  checked={checked.includes(i)}
                  onChange={(e) => setChecked((list) => (e.target.checked ? [...list, i] : list.filter((x) => x !== i)))}
                />
                {text}
              </label>
            ))}
          </section>

          {error ? (
            <p role="alert" className="rounded-xl bg-nh-danger/15 p-3 text-sm font-bold text-nh-danger">
              {error}
            </p>
          ) : null}
          <button
            className="nh-btn-brand"
            disabled={checked.length < confirmations.length || order.isPending}
            onClick={() => void submit()}
          >
            {t("Approve and send order")}
          </button>
        </>
      ) : null}
    </div>
  );
}
