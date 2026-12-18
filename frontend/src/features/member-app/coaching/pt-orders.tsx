"use client";

import { Check, Clock } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../lib/api";
import { joinDot } from "../lib/classes-view";
import { fill, useT } from "../lib/i18n";
import { PT_ORDER_STATUS, usePtOrderAction, usePtOrders, type PtOrder } from "../lib/queries-coaching";
import { StatusBadge, formatDay, formatIdr } from "../ui";

/** The member's PT package orders: who still has to approve, and what to do next. */
export function PtOrders() {
  const t = useT();
  const { data: orders } = usePtOrders();
  const shown = (orders ?? []).filter((o) => o.status === "open" || o.status === "paid");
  if (shown.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="nh-display text-xl font-black">{t("My PT packages")}</h2>
      {shown.map((o) => (
        <OrderCard key={o.id} order={o} />
      ))}
    </section>
  );
}

function OrderCard({ order: o }: { order: PtOrder }) {
  const t = useT();
  const act = usePtOrderAction();
  const [error, setError] = useState("");
  const status = PT_ORDER_STATUS[o.status];
  const run = (action: "approve" | "cancel") => {
    setError("");
    act.mutate({ id: o.id, action }, { onError: (e) => setError(e instanceof ApiError ? e.message : t("Request failed.")) });
  };
  const approvals = [
    { label: t("You"), at: o.member_approved_at },
    { label: o.coach_name, at: o.coach_approved_at },
  ];
  const next = !o.member_approved_at
    ? t("Check the trainer, sessions and price, then approve.")
    : !o.coach_approved_at
      ? fill(t("Waiting for {coach} to approve."), { coach: o.coach_name })
      : fill(t("Approved by both. Pay at the front desk before {date}."), { date: formatDay(o.expires_at) });

  return (
    <div className="nh-card flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-black">{o.package_name}</p>
          <p className="text-sm text-nh-muted">
            {joinDot(o.coach_name, fill(t("{n} sessions"), { n: o.sessions }), formatIdr(o.price_idr))}
          </p>
        </div>
        <StatusBadge status={status.label} tone={status.tone} />
      </div>
      {o.status === "open" ? (
        <>
          <div className="flex flex-wrap gap-2">
            {approvals.map((a) => (
              <span key={a.label} className={`nh-chip ${a.at ? "bg-nh-ok/10 text-nh-ok" : "bg-nh-raised text-nh-muted"}`}>
                {a.at ? <Check size={12} /> : <Clock size={12} />} {a.label}
              </span>
            ))}
          </div>
          <p className="text-sm font-bold">{next}</p>
          {error ? <p className="text-sm font-bold text-nh-danger">{error}</p> : null}
          <div className="flex gap-2">
            {!o.member_approved_at ? (
              <button className="nh-btn-brand flex-1 !py-2 text-sm" disabled={act.isPending} onClick={() => run("approve")}>
                {t("Approve")}
              </button>
            ) : null}
            <button
              className="nh-btn-ghost flex-1 !py-2 text-sm text-nh-danger"
              disabled={act.isPending}
              onClick={() => run("cancel")}
            >
              {t("Cancel order")}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
