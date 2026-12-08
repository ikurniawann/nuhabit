"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { NEWSLETTER_ENDPOINT } from "./landing/newsletter-form";
import { Container, Kicker, Section } from "./site-section";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done" } | { kind: "error"; message: string };

const BUTTON =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-nh-orange px-10 font-display text-sm font-extrabold whitespace-nowrap text-black uppercase transition-colors hover:bg-[#f09a1c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-70";

/**
 * The page behind the unsubscribe link in newsletter emails. The visitor
 * confirms with a click, so a mail scanner that opens the link does not
 * unsubscribe anyone.
 */
export function UnsubscribePage({ token }: { token: string }) {
  const [state, setState] = useState<State>(token ? { kind: "idle" } : { kind: "error", message: "This link is incomplete. Open the full link from the email." });

  const confirm = async () => {
    setState({ kind: "sending" });
    try {
      const res = await fetch(`${NEWSLETTER_ENDPOINT}/unsubscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const body = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
      if (!res.ok || !body.success) {
        setState({ kind: "error", message: body.error || "We could not unsubscribe you. Try again in a moment." });
        return;
      }
      setState({ kind: "done" });
    } catch {
      setState({ kind: "error", message: "We could not reach the server. Check your connection and try again." });
    }
  };

  return (
    <Section>
      <Container className="max-w-[720px] space-y-6 text-center">
        <Kicker>Newsletter</Kicker>
        <h1 className="font-display text-3xl leading-none font-medium text-white uppercase sm:text-[50px]">
          {state.kind === "done" ? "You're unsubscribed." : "Unsubscribe from our emails?"}
        </h1>
        <p role="status" aria-live="polite" className="font-display text-lg leading-7 text-white/85">
          {state.kind === "done"
            ? "We won't send you the NUHABIT newsletter any more. Sign up again from the footer whenever you like."
            : state.kind === "error"
              ? state.message
              : "You'll stop getting the NUHABIT newsletter. Your membership and bookings stay as they are."}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {token && state.kind !== "done" ? (
            <button type="button" onClick={confirm} disabled={state.kind === "sending"} className={BUTTON}>
              {state.kind === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              Unsubscribe
            </button>
          ) : null}
          <Link href="/" className="inline-flex h-10 items-center font-display text-sm text-white uppercase hover:text-nh-orange">
            Back to home
          </Link>
        </div>
      </Container>
    </Section>
  );
}
