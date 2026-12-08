"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { HONEYPOT_FIELD, readPageAttribution } from "@/lib/crm/public-forms";
import { pushDataLayer } from "@/features/site-forms/track";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The site's own subscriber list (Situs → Newsletter), not the CRM. */
export const NEWSLETTER_ENDPOINT = "/api/public/site/newsletter";

/** Body of a sign-up: the email, the bot-check fields and the page's UTM and landing page. */
export function newsletterPayload(email: string, startedAt: number, honeypot = "", attribution: Record<string, string> = {}) {
  return { ...attribution, email: email.trim(), [HONEYPOT_FIELD]: honeypot, form_started_at: startedAt };
}

export type SignupStatus = "subscribed" | "resubscribed" | "already_subscribed";

/** What the visitor reads after the API accepted the email. */
export function signupMessage(status: SignupStatus | undefined, success: string): string {
  return status === "already_subscribed" ? "You're already on the list. Thanks for staying with us." : success;
}

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; message: string } | { kind: "error"; message: string };

export function NewsletterForm({ placeholder, submit: submitLabel, success }: { placeholder: string; submit: string; success: string }) {
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [startedAt] = useState(() => Date.now());
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setStatus({ kind: "error", message: "Enter a valid email address." });
      return;
    }
    setStatus({ kind: "sending" });
    try {
      const res = await fetch(NEWSLETTER_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newsletterPayload(email, startedAt, honeypot, readPageAttribution())),
      });
      const body = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string; data?: { status?: SignupStatus } };
      if (!res.ok || !body.success) {
        setStatus({ kind: "error", message: body.error || "Could not subscribe. Try again in a moment." });
        return;
      }
      if (body.data?.status !== "already_subscribed") pushDataLayer("newsletter_subscribe", { form: "site_newsletter" });
      setEmail("");
      setStatus({ kind: "sent", message: signupMessage(body.data?.status, success) });
    } catch {
      setStatus({ kind: "error", message: "Could not subscribe. Check your connection and try again." });
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mx-auto w-full max-w-[754px]">
      <div className="flex flex-col gap-3 sm:h-[46px] sm:flex-row sm:items-center sm:gap-2 sm:rounded-full sm:bg-nh-paper sm:p-[3px]">
        <label htmlFor="newsletter-email" className="sr-only">Email address</label>
        <div className="h-12 rounded-full bg-nh-paper focus-within:ring-2 focus-within:ring-nh-orange sm:h-10 sm:min-w-0 sm:flex-1 sm:bg-transparent">
          <input
            id="newsletter-email"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status.kind === "error") setStatus({ kind: "idle" });
            }}
            placeholder={placeholder}
            aria-invalid={status.kind === "error" || undefined}
            aria-describedby="newsletter-status"
            className="nh-landing-input h-full w-full min-w-0 rounded-full border-0 px-[26px] font-display text-base text-[#26241f] placeholder:text-[#26241f]/40"
          />
        </div>
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={`newsletter-${HONEYPOT_FIELD}`}>Leave this empty</label>
          <input id={`newsletter-${HONEYPOT_FIELD}`} name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        </div>
        <button
          type="submit"
          disabled={status.kind === "sending"}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 sm:h-10 rounded-full bg-nh-orange px-10 font-display text-sm font-extrabold text-black uppercase transition-colors hover:bg-[#f09a1c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nh-paper disabled:opacity-70"
        >
          {status.kind === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {submitLabel}
        </button>
      </div>
      <p id="newsletter-status" role="status" aria-live="polite" className={status.kind === "error" ? "mt-3 text-center text-sm text-[#ffb35c]" : "mt-3 text-center text-sm text-nh-paper"}>
        {status.kind === "sent" || status.kind === "error" ? status.message : ""}
      </p>
    </form>
  );
}
