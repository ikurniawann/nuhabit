"use client";

import { ArrowLeft, Check } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useErrorText } from "../lib/error-codes";
import { useT } from "../lib/i18n";
import { m } from "../lib/links";
import { buyPackage, previewVoucher, useInvalidateAll, usePackages, type VoucherQuote } from "../lib/queries-classes";
import { Spinner, formatIdr } from "../ui";

/** Payment methods the gym credit purchase API accepts. */
type PaymentChannel = "qris" | "invoice";

const CHANNELS: { id: PaymentChannel; label: string }[] = [
  { id: "qris", label: "QRIS" },
  { id: "invoice", label: "Card, VA, e-wallet" },
];

/** useSearchParams needs a Suspense boundary for prerendering. */
export function TopUpPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <TopUp />
    </Suspense>
  );
}

function TopUp() {
  const t = useT();
  const errorText = useErrorText();
  const router = useRouter();
  const searchParams = useSearchParams();
  const invalidate = useInvalidateAll();
  const { data, isLoading } = usePackages();
  const [packageId, setPackageId] = useState("");
  const [channel, setChannel] = useState<PaymentChannel>("qris");
  // Promo cards on Home deep-link here with the code prefilled.
  const [voucherCode, setVoucherCode] = useState((searchParams.get("voucher") ?? "").toUpperCase());
  const [voucherError, setVoucherError] = useState("");
  const [voucher, setVoucher] = useState<VoucherQuote | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (isLoading || !data) return <Spinner label={t("Loading packages…")} />;

  const selected = data.find((p) => p.id === packageId);

  // The quote is per package: picking another package checks the code again.
  const checkVoucher = async (forPackage: string) => {
    setVoucher(null);
    setVoucherError("");
    if (!voucherCode.trim()) return;
    setChecking(true);
    try {
      setVoucher(await previewVoucher(forPackage, voucherCode));
    } catch (e) {
      setVoucherError(errorText(e, t("Could not check the voucher.")));
    } finally {
      setChecking(false);
    }
  };

  const checkout = async () => {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      const purchase = await buyPackage(selected.id, channel, voucher?.code);
      invalidate();
      router.push(m(`/wallet/pay/${purchase.id}`));
    } catch (e) {
      setError(errorText(e, t("Checkout failed.")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <button onClick={() => router.back()} className="flex items-center gap-1 text-sm font-bold text-nh-muted">
        <ArrowLeft size={16} /> {t("Back")}
      </button>
      <h1 className="nh-display text-3xl font-black">{t("Top up")}</h1>

      <div className="flex flex-col gap-2">
        {data.map((p) => (
          <button
            key={p.id}
            disabled={!p.canBuy}
            onClick={() => {
              setPackageId(p.id);
              void checkVoucher(p.id);
            }}
            className={`nh-card flex items-center justify-between text-left disabled:opacity-60 ${
              packageId === p.id ? "!border-nh-forest" : ""
            }`}
          >
            <div>
              <p className="font-black">
                {p.name}
                {p.badge ? <span className="nh-chip ml-2 bg-nh-forest/10 text-nh-forest">{p.badge}</span> : null}
              </p>
              <p className="text-sm text-nh-muted">
                {p.kind === "pass"
                  ? `${t("Unlimited bookings")} · ${p.validityDays} ${t("days")}`
                  : `${p.credits} ${t("credits")} · ${t("valid")} ${p.validityDays} ${t("days")}`}
              </p>
              <p className="mt-0.5 text-xs font-bold text-nh-muted">
                {p.kind === "pass"
                  ? p.coversPersonal
                    ? t("Covers PT sessions too. Starts when you pay, or when your current pass ends")
                    : t("Pass starts when you pay, or when your current pass ends")
                  : p.coverageNames
                    ? `${t("Covers:")} ${p.coverageNames.join(", ")}`
                    : t("Valid for every class")}
              </p>
              {p.blockedReason ? <p className="mt-0.5 text-xs font-bold text-nh-warn">{p.blockedReason}</p> : null}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-black text-nh-forest">{formatIdr(p.priceIdr)}</span>
              {packageId === p.id ? <Check size={18} className="text-nh-forest" /> : null}
            </div>
          </button>
        ))}
      </div>

      {selected ? (
        <>
          <div>
            <label htmlFor="topup-voucher" className="nh-label">{t("Voucher code")}</label>
            <div className="flex gap-2">
              <input
                id="topup-voucher"
                className="nh-input flex-1 uppercase"
                value={voucherCode}
                onChange={(e) => {
                  setVoucherCode(e.target.value.toUpperCase());
                  setVoucher(null);
                  setVoucherError("");
                }}
                placeholder="WELCOME10"
              />
              <button
                className="nh-btn-ghost !px-4 !py-2 text-sm"
                disabled={checking || !voucherCode.trim()}
                onClick={() => void checkVoucher(selected.id)}
              >
                {t("Apply")}
              </button>
            </div>
            {voucherError ? <p className="mt-1.5 text-sm font-bold text-nh-danger">{voucherError}</p> : null}
            {voucher ? (
              <p className="mt-1.5 text-sm font-bold text-nh-ok">
                {t("{label} applied: {amount} off", { label: voucher.label, amount: formatIdr(voucher.discount_idr) })}
              </p>
            ) : null}
          </div>

          <div>
            <label className="nh-label">{t("Payment method")}</label>
            <div className="grid grid-cols-2 gap-2">
              {CHANNELS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setChannel(c.id)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${
                    channel === c.id
                      ? "border-nh-forest bg-nh-forest/10 text-nh-forest"
                      : "border-nh-line bg-nh-cream text-nh-muted"
                  }`}
                >
                  {t(c.label)}
                </button>
              ))}
            </div>
          </div>

          <div className="nh-card flex flex-col gap-1 text-sm">
            <div className="flex justify-between">
              <span className="text-nh-muted">{selected.name}</span>
              <span>{formatIdr(voucher?.price_idr ?? selected.priceIdr)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-nh-muted">{t("Valid for")}</span>
              <span>
                {selected.validityDays} {t("days")}
              </span>
            </div>
            {voucher ? (
              <div className="flex justify-between">
                <span className="text-nh-muted">{t("Voucher {code}", { code: voucher.code })}</span>
                <span>-{formatIdr(voucher.discount_idr)}</span>
              </div>
            ) : null}
            <div className="mt-1 flex justify-between border-t border-nh-line pt-2 font-black">
              <span>{t("Total")}</span>
              <span className="text-nh-forest">{formatIdr(voucher?.total_idr ?? selected.priceIdr)}</span>
            </div>
          </div>

          {error ? <p className="text-sm font-bold text-nh-danger">{error}</p> : null}
          <button className="nh-btn-brand" disabled={busy || checking} onClick={() => void checkout()}>
            {t("Checkout")}
          </button>
        </>
      ) : null}
    </div>
  );
}
