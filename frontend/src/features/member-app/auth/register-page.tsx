"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  deviceId,
  forgetReferralCode,
  lookupReferral,
  normalizeReferralCode,
  rememberReferralCode,
  storedReferralCode,
  type ReferralInvite,
} from "@/lib/member-portal/referral";
import { useMemberOtpConfig, type OtpChannel } from "@/lib/otp-availability";
import { WAIVER_VERSION } from "@/lib/member-app/home";
import { memberApi } from "../lib/api";
import { useT } from "../lib/i18n";
import { asset, m } from "../lib/links";
import { Spinner } from "../ui";
import "../member-app.css";

const STEPS = ["Contact", "Verify", "Personal", "Emergency", "Waiver"] as const;

/** The member profile stores male or female only (pos_customers.gender check). */
const GENDERS = ["MALE", "FEMALE"] as const;
type Gender = (typeof GENDERS)[number];

type PostResult<T> = Partial<T> & { success: boolean; error?: string; field?: string };

/** POST JSON ke API portal member; endpoint daftar menjawab tanpa `data`, jadi JSON utuh dikembalikan. */
async function post<T = object>(path: string, body: unknown): Promise<PostResult<T>> {
  try {
    const res = await fetch(`/api/member-portal${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await res.json()) as PostResult<T>;
  } catch {
    return { success: false } as PostResult<T>;
  }
}

/** Runs a write up to `attempts` times with a short backoff; the last failure is thrown. */
async function withRetry<T>(run: () => Promise<T>, attempts = 3): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (e) {
      if (attempt >= attempts) throw e;
      await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
    }
  }
}

/** useSearchParams needs a Suspense boundary for prerendering. */
export function RegisterPage() {
  const otp = useMemberOtpConfig();
  if (!otp) return <Spinner />;
  if (!otp.enabled) return <FrontDeskSignup />;
  return (
    <Suspense fallback={<Spinner />}>
      <Register channel={otp.channel} referralActive={otp.referralActive} />
    </Suspense>
  );
}

/** Without code verification there is no self-service sign-up. */
function FrontDeskSignup() {
  const t = useT();
  return (
    <div className="nh-app flex min-h-dvh items-center justify-center bg-white px-6">
      <div className="nh-card max-w-md text-center">
        <h1 className="nh-display text-2xl">{t("Sign-ups need the front desk")}</h1>
        <p className="mt-3 text-sm text-nh-muted">
          {t("WhatsApp code verification is off, so new memberships are created at the front desk. Members with a password can sign in.")}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href={m("/auth/login")} className="nh-btn-brand inline-flex">
            {t("Sign in")}
          </Link>
          <Link href="/" className="nh-btn-ghost inline-flex">
            {t("Back to home")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function Register({ channel, referralActive }: { channel: OtpChannel | null; referralActive: boolean }) {
  const t = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  // A shared link (?ref=CODE) is remembered so it survives the Google detour.
  const [referralCode, setReferralCode] = useState(() => rememberReferralCode(searchParams.get("ref")) || storedReferralCode());
  const invite = useReferralInvite(referralActive ? referralCode : "");
  // Datang dari "Masuk dengan Google": email dan nama sudah terverifikasi,
  // tiketnya ikut dikirim saat mendaftar.
  const googleTicket = searchParams.get("ticket") ?? "";
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [phone, setPhone] = useState("");
  const [devBypass, setDevBypass] = useState(false);
  const [sentTo, setSentTo] = useState<OtpChannel | null>(channel);
  const [code, setCode] = useState("");
  const [fullName, setFullName] = useState(searchParams.get("name") ?? "");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [ecName, setEcName] = useState("");
  const [ecPhone, setEcPhone] = useState("");
  const [ecRelation, setEcRelation] = useState("");
  const [waiverAccepted, setWaiverAccepted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [waConsent, setWaConsent] = useState(false);
  // The account exists once /register succeeds; a retry only resends the details.
  const [registered, setRegistered] = useState(false);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const requestOtp = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await post<{ dev_bypass?: boolean; channel?: OtpChannel }>("/register/otp", { phone, email });
      if (!res.success) {
        setError(res.error ?? t("Something went wrong."));
        return;
      }
      setDevBypass(Boolean(res.dev_bypass));
      setSentTo(res.channel ?? channel);
      next();
    } finally {
      setBusy(false);
    }
  };

  /** Waiver, emergency contact and gender go to the new account; false when one still failed after retries. */
  const saveDetails = async () => {
    const results = await Promise.allSettled([
      withRetry(() =>
        memberApi("/app/home/me", {
          method: "PATCH",
          json: {
            emergencyContact:
              ecName && ecPhone ? { name: ecName, phone: ecPhone, relation: ecRelation || "Contact" } : null,
            acceptWaiver: true,
          },
        })
      ),
      gender ? withRetry(() => memberApi("/profile", { method: "PUT", json: { gender: gender.toLowerCase() } })) : null,
    ]);
    return results.every((r) => r.status === "fulfilled");
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      if (!registered) {
        const res = await post("/register", {
          phone,
          code,
          name: fullName,
          email,
          birth_date: dateOfBirth,
          wa_consent: waConsent,
          ...(googleTicket ? { google_ticket: googleTicket } : {}),
          ...(referralActive && referralCode ? { referral_code: referralCode } : {}),
          device_id: deviceId(),
        });
        if (!res.success) {
          setError(res.error ?? t("Something went wrong."));
          if (res.field === "code") setStep(1);
          if (res.field === "google_ticket") router.replace(m("/auth/login"));
          return;
        }
        setRegistered(true);
        forgetReferralCode();
      }
      if (!(await saveDetails())) {
        setError(t("Your account is ready, but your waiver and details did not save. Try again."));
        return;
      }
      qc.clear();
      router.replace(m("/"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="nh-app">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-6 py-8">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("/brand/wordmark-nuhabit-black.png")} alt="NUHABIT" className="mb-5 h-6 w-auto" />
          <h1 className="nh-display text-3xl font-black">{t("Join the studio")}</h1>
          <div className="mt-4 flex gap-1.5">
            {STEPS.map((s, i) => (
              <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-nh-forest" : "bg-nh-line"}`} />
            ))}
          </div>
          <p className="mt-2 text-xs font-bold tracking-wider text-nh-muted uppercase">
            {t("Step {n} of {total} - {step}", { n: step + 1, total: STEPS.length, step: t(STEPS[step]) })}
          </p>
        </div>

        {step === 0 ? (
          <div className="flex flex-col gap-4">
            <div>
              <label className="nh-label" htmlFor="register-email">{t("Email")}</label>
              <input id="register-email" type="email" inputMode="email" autoComplete="email"
                className="nh-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                readOnly={Boolean(googleTicket)}
              />
              {googleTicket ? (
                <p className="mt-2 text-xs text-nh-muted">{t("Verified by Google. Add your WhatsApp number to finish.")}</p>
              ) : null}
            </div>
            <div>
              <label className="nh-label" htmlFor="register-whatsapp-number">{t("WhatsApp number")}</label>
              <input id="register-whatsapp-number" autoComplete="tel"
                className="nh-input"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
              />
            </div>
            {referralActive ? (
              <div>
                <label className="nh-label" htmlFor="register-referral-code-optional">{t("Referral code (optional)")}</label>
                <input id="register-referral-code-optional"
                  className="nh-input uppercase"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  autoCapitalize="characters"
                  placeholder="NH2K7QXA"
                />
                {invite ? (
                  <p className="mt-2 text-xs font-bold text-nh-forest">
                    {t("Invited by {name}. Buy your first package after signing up to claim your welcome reward.", {
                      name: invite.referrer_name,
                    })}
                  </p>
                ) : null}
              </div>
            ) : null}
            <button
              className="nh-btn-brand"
              disabled={busy || !email.includes("@") || phone.length < 6}
              onClick={() => void requestOtp()}
            >
              {t("Send verification code")}
            </button>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-col gap-4">
            <div>
              <label className="nh-label" htmlFor="register-verification-code">{t("Verification code")}</label>
              <input id="register-verification-code"
                className="nh-input text-center text-2xl tracking-[0.5em]"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
              />
              <p className="mt-2 text-xs text-nh-muted">
                {devBypass
                  ? t("Local dev: no code needed, continue.")
                  : sentTo === "email"
                    ? t("We sent a code to {email}.", { email })
                    : t("We sent a code to WhatsApp {phone}.", { phone })}
              </p>
            </div>
            <button className="nh-btn-brand" disabled={!devBypass && code.length < 6} onClick={next}>
              {t("Verify")}
            </button>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-col gap-4">
            <div>
              <label className="nh-label" htmlFor="register-full-name">{t("Full name")}</label>
              <input id="register-full-name" autoComplete="name" className="nh-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div>
              <label className="nh-label" htmlFor="register-date-of-birth">{t("Date of birth")}</label>
              <input id="register-date-of-birth" autoComplete="bday"
                type="date"
                className="nh-input"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>
            <div>
              <label className="nh-label">{t("Gender")}</label>
              <div className="flex gap-2">
                {GENDERS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`flex-1 rounded-xl border px-3 py-2.5 text-sm font-bold ${
                      gender === g
                        ? "border-nh-forest bg-nh-forest/10 text-nh-forest"
                        : "border-nh-line bg-nh-cream text-nh-muted"
                    }`}
                  >
                    {t(g[0] + g.slice(1).toLowerCase())}
                  </button>
                ))}
              </div>
            </div>
            <button className="nh-btn-brand" disabled={fullName.trim().length < 2} onClick={next}>
              {t("Continue")}
            </button>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="flex flex-col gap-4">
            <div>
              <label className="nh-label" htmlFor="register-contact-name">{t("Contact name")}</label>
              <input id="register-contact-name" className="nh-input" value={ecName} onChange={(e) => setEcName(e.target.value)} />
            </div>
            <div>
              <label className="nh-label" htmlFor="register-contact-phone">{t("Contact phone")}</label>
              <input id="register-contact-phone" type="tel" inputMode="tel" className="nh-input" value={ecPhone} onChange={(e) => setEcPhone(e.target.value)} />
            </div>
            <div>
              <label className="nh-label" htmlFor="register-relationship">{t("Relationship")}</label>
              <input id="register-relationship"
                className="nh-input"
                value={ecRelation}
                onChange={(e) => setEcRelation(e.target.value)}
                placeholder={t("Spouse, parent…")}
              />
            </div>
            <button className="nh-btn-brand" onClick={next}>
              {t("Continue")}
            </button>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="flex flex-col gap-4">
            <div className="nh-card max-h-48 overflow-y-auto text-sm leading-relaxed text-nh-muted">
              <p className="mb-2 font-black text-nh-ink uppercase">
                {t("Digital waiver (v{v})", { v: WAIVER_VERSION })}
              </p>
              <p>
                {t(
                  "I acknowledge that HYROX-style functional training involves inherent physical risks. I confirm I am medically fit to participate, and I release NüHabit, its staff and coaches from liability for injuries sustained during training, except in cases of gross negligence. I consent to the studio storing my membership and attendance data for operating the facility."
                )}
              </p>
            </div>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={waiverAccepted}
                onChange={(e) => setWaiverAccepted(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[var(--color-nh-forest)]"
              />
              {t("I have read and accept the digital waiver.")}
            </label>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[var(--color-nh-forest)]"
              />
              {t("I agree to the membership terms & conditions.")}
            </label>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={waConsent}
                disabled={registered}
                onChange={(e) => setWaConsent(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[var(--color-nh-forest)]"
              />
              {t("Send me promos and news on WhatsApp.")}
            </label>
            <button
              className="nh-btn-brand"
              disabled={busy || !waiverAccepted || !termsAccepted}
              onClick={() => void submit()}
            >
              {registered ? t("Try again") : t("Create my membership")}
            </button>
          </div>
        ) : null}

        {error ? <p className="text-sm font-bold text-nh-danger">{error}</p> : null}

        <div className="mt-auto flex items-center justify-between text-sm text-nh-muted">
          {step > 0 && step !== 1 ? (
            <button onClick={back} className="font-bold">
              {t("← Back")}
            </button>
          ) : (
            <span />
          )}
          <Link href={m("/auth/login")} className="font-bold text-nh-forest">
            {t("I already have an account")}
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Who invited, for a code that looks valid; null while unknown or invalid. */
function useReferralInvite(code: string): ReferralInvite | null {
  const normalized = normalizeReferralCode(code);
  const [invite, setInvite] = useState<ReferralInvite | null>(null);
  useEffect(() => {
    if (!normalized) return;
    let live = true;
    const timer = setTimeout(() => {
      void lookupReferral(normalized).then((found) => {
        if (live) setInvite(found);
      });
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [normalized]);
  return normalized && invite?.code === normalized ? invite : null;
}
