"use client";

import { formatNumber, formatRupiah } from "@/lib/format";
import { idrToArkDisplay } from "@/lib/pos/loyalty-settings";
import { isCreditEntry } from "@/lib/wallet/ledger";
import { useT } from "../lib/i18n";
import { useLoyaltyMe, useTransactions } from "../lib/queries-loyalty";
import { EmptyState, Spinner, formatDayTime } from "../ui";
import { PageTitle, SectionHeader } from "./loyalty-ui";

/** Label jenis baris dompet ARK (pos_wallet_transactions.type). */
const TXN_LABELS: Record<string, string> = {
  topup: "Top-up",
  topup_bonus: "Top-up bonus",
  payment: "Payment",
  refund: "Refund",
  bonus: "Bonus",
  expiration: "Expired",
  adjustment: "Adjustment",
  reversal: "Reversal",
  topup_refund: "Top-up refund",
  withdrawal: "Balance withdrawal",
};

/** Sisa saldo ARK Coin dan riwayatnya. Top-up di aplikasi sudah dihentikan. */
export function CoinsPage() {
  const t = useT();
  const { data: me, isLoading } = useLoyaltyMe();
  const { data: txn } = useTransactions();

  if (isLoading || !me) return <Spinner label={t("Loading ARK Coin…")} />;
  const wallet = txn?.wallet ?? [];

  return (
    <div className="flex flex-col gap-5">
      <PageTitle>ARK Coin</PageTitle>

      <div className="nh-card nh-surface-ink relative overflow-hidden !border-0 !p-6 text-white">
        <div className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full bg-nh-lime/20 blur-3xl" />
        <p className="relative text-[10px] font-bold tracking-[0.22em] text-white/50 uppercase">
          {t("ARK Coin balance")}
        </p>
        <p className="nh-display relative mt-1 text-7xl leading-none tabular-nums">{formatNumber(me.coins)}</p>
        <p className="relative mt-2 text-xs font-semibold text-white/45">≈ {formatRupiah(me.coinsIdr)}</p>
        <div className="relative mt-5 flex items-center justify-between gap-3">
          <p className="truncate text-xs font-semibold text-white/45">{me.profile.name ?? "Member"}</p>
          {me.tier ? <span className="nh-chip shrink-0 bg-white/10 text-white/80">{me.tier.name}</span> : null}
        </div>
      </div>

      <p className="rounded-2xl bg-nh-lime-soft px-4 py-3 text-sm font-semibold text-nh-forest">
        {t("Use what is left at any cashier. Top-ups in the app have ended.")}
      </p>

      <section>
        <SectionHeader label={t("Coin history")} />
        {wallet.length === 0 ? (
          <EmptyState title={t("No coin activity yet")} />
        ) : (
          <div className="nh-card divide-y divide-nh-line !py-1">
            {wallet.map((row) => {
              // adjustment/reversal bisa dua arah: tanda amount yang menentukan.
              const credit = isCreditEntry(row.type, row.amountIdr);
              return (
                <div key={row.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{t(TXN_LABELS[row.type] ?? row.type)}</p>
                    <p className="text-xs text-nh-muted">{formatDayTime(row.createdAt)}</p>
                  </div>
                  <span
                    className={`nh-display text-xl font-black tabular-nums ${credit ? "text-nh-ok" : "text-nh-danger"}`}
                  >
                    {credit ? "+" : "−"}
                    {formatNumber(Math.abs(idrToArkDisplay(row.amountIdr, me.arkRate)))}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
