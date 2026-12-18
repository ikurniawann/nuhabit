"use client";

import { ArrowLeft, CalendarPlus2, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "../lib/api";
import { ERROR_MESSAGES, PARQ_REQUIRED, useErrorText, WAIVER_REQUIRED } from "../lib/error-codes";
import { coverageFor } from "../lib/classes-view";
import { fill, useT } from "../lib/i18n";
import { googleCalendarEventUrl } from "../lib/google-calendar";
import { currentLocale } from "../lib/lang";
import { classTypeKey } from "../lib/images";
import { m } from "../lib/links";
import {
  confirmSpot,
  declineSpot,
  useBookMutation,
  useCancelMutation,
  useInvalidateAll,
  useSession,
  useWallet,
} from "../lib/queries-classes";
import { sessionRundown } from "./session-rundown";
import { Spinner, formatDayTime } from "../ui";

type FixLink = { href: string; label: string };

const WAIVER_FIX: FixLink = { href: "/profile/waiver", label: "Read and sign the waiver" };
const PARQ_FIX: FixLink = { href: "/profile/health", label: "Fill in the health declaration" };

/** The screen that clears a booking denial, or undefined. */
function fixLink(e: unknown): FixLink | undefined {
  if (!(e instanceof ApiError)) return undefined;
  if (e.code === WAIVER_REQUIRED) return WAIVER_FIX;
  if (e.code === PARQ_REQUIRED) return PARQ_FIX;
  return undefined;
}

/** What stands between the member and this booking, with the screen that clears it. */
function BookingBlocker({ text, fix }: { text: string; fix: FixLink }) {
  const t = useT();
  return (
    <div className="rounded-xl bg-nh-warn/15 p-3 text-sm font-bold text-nh-warn">
      {text}
      <Link href={m(fix.href)} className="mt-2 block text-nh-forest underline">
        {t(fix.label)} →
      </Link>
    </div>
  );
}

function CalendarLink({ href }: { href: string }) {
  const t = useT();
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="nh-btn-ghost inline-flex gap-2 text-nh-forest">
      <CalendarPlus2 size={18} /> {t("Add to Google Calendar")}
    </a>
  );
}

export function SessionDetailPage() {
  const t = useT();
  const errorText = useErrorText();
  const { sessionId = "" } = useParams<{ sessionId: string }>();
  const router = useRouter();
  const { data: v, isLoading, isError, refetch } = useSession(sessionId);
  const { data: wallet } = useWallet();
  const book = useBookMutation();
  const cancel = useCancelMutation();
  // fix: the booking failed for a missing waiver or PAR-Q, so the message links to that screen.
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string; fix?: FixLink } | null>(null);
  const [justBooked, setJustBooked] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const cancelDialogRef = useRef<HTMLDivElement>(null);
  const [openedAt] = useState(() => Date.now());
  const invalidate = useInvalidateAll();

  useEffect(() => {
    if (!confirmCancel) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelDialogRef.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setConfirmCancel(false); return; }
      if (event.key !== "Tab") return;
      const buttons = [...(cancelDialogRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])];
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first && last) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last && first) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); previous?.focus(); };
  }, [confirmCancel]);

  const onOffer = async (bookingId: string, accept: boolean) => {
    setConfirmBusy(true);
    setMessage(null);
    try {
      await (accept ? confirmSpot(bookingId) : declineSpot(bookingId));
      setMessage({ kind: "ok", text: accept ? t("You're in - spot confirmed!") : t("Spot declined - you left the waitlist.") });
    } catch (e) {
      setMessage({
        kind: "err",
        text: errorText(e, t("Could not confirm.")),
        fix: fixLink(e),
      });
      invalidate();
    } finally {
      invalidate();
      setConfirmBusy(false);
    }
  };

  if (isLoading) return <Spinner label={t("Loading class…")} />;
  if (isError || !v) return (
    <div className="nh-card flex flex-col gap-3 text-center">
      <p className="font-bold">{t("Could not load this class. It may no longer be available.")}</p>
      <button className="nh-btn-brand" onClick={() => void refetch()}>{t("Try again")}</button>
      <Link href={m("/classes")} className="text-sm font-bold text-nh-forest">{t("Back to classes")}</Link>
    </div>
  );

  const mine = v.myBooking;
  const bookable = ["PUBLISHED", "FULL"].includes(v.session.status);
  // Package coverage indicator: null = no package credits (no restriction).
  const covered = coverageFor(wallet, v.session.classTypeId);
  // Say so before the tap: the server would refuse the booking anyway.
  const shortOfCredits = !mine && bookable && wallet && !wallet.activePass && wallet.balance < v.session.creditCost;
  const unmet = !mine && bookable ? [...(v.waiverMissing ? [WAIVER_FIX] : []), ...(v.parqMissing ? [PARQ_FIX] : [])] : [];
  const cancelNote = !v.cancelDeadline
    ? null
    : new Date(v.cancelDeadline).getTime() > openedAt
      ? fill(t("Free cancellation until {time}."), { time: formatDayTime(v.cancelDeadline, v.session.timezone) })
      : t("The free cancellation window has passed for this class.");
  const calendarUrl = justBooked || mine?.status === "CONFIRMED"
    ? googleCalendarEventUrl({
        title: v.classTypeName,
        startsAt: v.session.startsAt,
        endsAt: v.session.endsAt,
        branchName: v.branchName,
        coachName: v.coachName,
      })
    : null;

  const onBook = async () => {
    setMessage(null);
    try {
      const res = await book.mutateAsync(v.session.id);
      if (res.decision === "CONFIRMED") {
        setJustBooked(true);
        window.scrollTo(0, 0);
        return;
      }
      setMessage({
        kind: "ok",
        text: fill(t("Class is full - you're #{n} on the waitlist."), { n: res.booking.waitlistPosition ?? "" }),
      });
    } catch (e) {
      setMessage({
        kind: "err",
        text: errorText(e, t("Booking failed.")),
        fix: fixLink(e),
      });
    }
  };

  if (justBooked) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3 pt-6 text-center">
          <CheckCircle2 size={64} className="text-nh-ok" />
          <h1 className="nh-display text-3xl font-black">{t("Booking confirmed")}</h1>
          <p className="text-nh-muted">{t("You're in! See you at the studio.")}</p>
        </div>
        <div className="nh-card flex flex-col gap-1.5 text-sm">
          {[
            [t("Class"), v.classTypeName],
            [t("Time"), formatDayTime(v.session.startsAt, v.session.timezone)],
            [t("Coach"), v.coachName || "-"],
            [t("Branch"), v.branchName || "-"],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <span className="text-nh-muted">{label}</span>
              <span className="text-right font-bold">{value}</span>
            </div>
          ))}
        </div>
        {cancelNote ? <p className="text-center text-xs text-nh-muted">{cancelNote}</p> : null}
        <Link href={m("/bookings")} className="nh-btn-brand">
          {t("My bookings")}
        </Link>
        {calendarUrl ? <CalendarLink href={calendarUrl} /> : null}
        <Link href={m("/classes")} className="text-center text-sm font-bold text-nh-forest">
          {t("Back to classes")}
        </Link>
      </div>
    );
  }

  const onCancel = async () => {
    if (!mine) return;
    setConfirmCancel(false);
    setMessage(null);
    try {
      const res = await cancel.mutateAsync(mine.id);
      setMessage({
        kind: "ok",
        text:
          res.outcome === "LATE" && res.penaltyCredits > 0
            ? fill(t("Cancelled after the deadline - {n} credit forfeited."), { n: res.penaltyCredits })
            : t("Booking cancelled."),
      });
    } catch (e) {
      setMessage({ kind: "err", text: errorText(e, t("Cancel failed.")) });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <button onClick={() => router.back()} className="flex items-center gap-1 text-sm font-bold text-nh-muted">
        <ArrowLeft size={16} /> {t("Back")}
      </button>

      <div>
        <h1 className="nh-display text-3xl font-black">{v.classTypeName}</h1>
        <p className="mt-1 text-nh-muted">{formatDayTime(v.session.startsAt, v.session.timezone)}</p>
        {v.description ? <p className="mt-3 text-sm whitespace-pre-line">{v.description}</p> : null}
      </div>

      {covered === false ? (
        <div className="rounded-xl bg-nh-warn/15 p-3 text-sm font-bold text-nh-warn">
          {t("None of your packages cover this class - top up with a package that includes it.")}
        </div>
      ) : covered === true ? (
        <p className="nh-chip self-start bg-nh-ok/10 text-nh-ok">{t("Covered by your package")}</p>
      ) : null}

      {shortOfCredits ? (
        <BookingBlocker
          text={fill(t("This class costs {cost} credits and your balance is {balance}."), { cost: v.session.creditCost, balance: wallet.balance })}
          fix={{ href: "/wallet/topup", label: "Top up credits" }}
        />
      ) : null}
      {unmet.map((fix) => (
        <BookingBlocker
          key={fix.href}
          text={t(ERROR_MESSAGES[fix === WAIVER_FIX ? WAIVER_REQUIRED : PARQ_REQUIRED])}
          fix={fix}
        />
      ))}

      <div className="nh-card grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="nh-label !mb-0.5">{t("Branch")}</p>
          <p className="font-bold">{v.branchName || "-"}</p>
        </div>
        <div>
          <p className="nh-label !mb-0.5">{t("Coach")}</p>
          <p className="font-bold">{v.coachName || "-"}</p>
        </div>
        <div>
          <p className="nh-label !mb-0.5">{t("Cost")}</p>
          <p className="font-bold text-nh-forest">
            {v.session.creditCost} {t(v.session.creditCost === 1 ? "credit" : "credits")}
          </p>
        </div>
        <div>
          <p className="nh-label !mb-0.5">{t("Capacity")}</p>
          <p className="font-bold">
            {v.confirmedCount}/{v.session.capacity} · {v.spotsLeft} {t("slots left")}
            {v.waitlistCount > 0 ? ` · ${v.waitlistCount} ${t("waiting")}` : ""}
          </p>
        </div>
      </div>

      <section className="nh-card">
        <p className="nh-label">{t("Rundown")}</p>
        <div className="flex flex-col">
          {sessionRundown(classTypeKey(v.classTypeName) ?? v.session.classTypeId, v.session.startsAt, v.session.endsAt).map(
            (item, i, arr) => (
              <div key={item.label} className="flex gap-3">
                <p className="w-16 shrink-0 pt-0.5 text-right font-mono text-xs font-bold whitespace-nowrap text-nh-muted">
                  {item.startsAt.toLocaleTimeString(currentLocale(), { hour: "2-digit", minute: "2-digit", timeZone: v.session.timezone })}
                </p>
                <div className="flex flex-col items-center">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${i === 0 ? "bg-nh-forest" : "bg-nh-ink/25"}`} />
                  {i < arr.length - 1 ? <span className="w-px flex-1 bg-nh-line" /> : null}
                </div>
                <div className="pb-4">
                  <p className="text-sm leading-tight font-extrabold">{t(item.label)}</p>
                  <p className="text-xs text-nh-muted">{fill(t("{n} min"), { n: item.minutes })}</p>
                </div>
              </div>
            )
          )}
        </div>
      </section>

      {/* A denial for a requirement the page already shows would only repeat it. */}
      {message && !(message.fix && unmet.includes(message.fix)) ? (
        <div
          className={`rounded-xl p-3 text-sm font-bold ${
            message.kind === "ok" ? "bg-nh-ok/15 text-nh-ok" : "bg-nh-danger/15 text-nh-danger"
          }`}
        >
          {message.text}
          {message.fix ? (
            <Link href={m(message.fix.href)} className="mt-2 block text-nh-forest underline">
              {t(message.fix.label)} →
            </Link>
          ) : null}
        </div>
      ) : null}

      {mine ? (
        <div className="flex flex-col gap-2">
          <div className="nh-card text-sm">
            {mine.status === "CONFIRMED" ? (
              <>
                <p className="font-bold text-nh-ok">{t("You're booked. Scan your QR at the gate to check in.")}</p>
                {cancelNote ? <p className="mt-1 text-nh-muted">{cancelNote}</p> : null}
              </>
            ) : mine.status === "CHECKED_IN" ? (
              <p className="font-bold text-nh-ok">{t("Checked in - enjoy the session!")}</p>
            ) : mine.promotionOfferedAt ? (
              <p className="font-bold text-nh-forest">
                {t("A spot opened up - confirm it before someone else takes it.")}
              </p>
            ) : (
              <p className="font-bold text-nh-warn">
                {fill(t("Waitlist position #{n}."), { n: mine.waitlistPosition ?? "" })}
              </p>
            )}
          </div>
          {calendarUrl ? <CalendarLink href={calendarUrl} /> : null}
          {mine.status === "WAITLIST" && mine.promotionOfferedAt ? (
            <>
              <button className="nh-btn-brand" disabled={confirmBusy} onClick={() => void onOffer(mine.id, true)}>
                {t("Confirm spot")}
              </button>
              <button className="nh-btn-ghost" disabled={confirmBusy} onClick={() => void onOffer(mine.id, false)}>
                {t("Decline spot")}
              </button>
            </>
          ) : null}
          {mine.status === "CONFIRMED" || (mine.status === "WAITLIST" && !mine.promotionOfferedAt) ? (
            <button className="nh-btn-ghost text-nh-danger" disabled={cancel.isPending} onClick={() => setConfirmCancel(true)}>
              {mine.status === "WAITLIST" ? t("Leave waitlist") : t("Cancel booking")}
            </button>
          ) : null}
        </div>
      ) : bookable ? (
        <div className="flex flex-col gap-2">
          <button className="nh-btn-brand" disabled={book.isPending} onClick={() => void onBook()}>
            {v.spotsLeft > 0 ? t("Book this class") : t("Join waitlist")}
          </button>
          {cancelNote ? <p className="text-center text-xs text-nh-muted">{cancelNote}</p> : null}
        </div>
      ) : (
        <div className="nh-card text-sm text-nh-muted">
          {fill(t("This class is {status}."), { status: t(v.session.status.toLowerCase()) })}
        </div>
      )}

      <Link href={m("/bookings")} className="text-center text-sm font-bold text-nh-forest">
        {t("My bookings")} →
      </Link>
      {confirmCancel ? (
        <div ref={cancelDialogRef} role="dialog" aria-modal="true" aria-labelledby="cancel-booking-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="nh-card w-full max-w-sm space-y-4">
            <h2 id="cancel-booking-title" className="nh-display text-xl">{mine?.status === "WAITLIST" ? t("Leave waitlist?") : t("Cancel this booking?")}</h2>
            <p className="text-sm text-nh-muted">{mine?.status === "WAITLIST"
                ? t("Your place in the waitlist will be released.")
                : v.cancelInfo?.late && v.cancelInfo.penaltyCredits > 0
                  ? fill(t("Cancelling now forfeits {n} credit."), { n: v.cancelInfo.penaltyCredits })
                  : v.cancelInfo?.late && v.cancelInfo.passStrike
                    ? t("Cancelling now counts as a late cancellation on your pass.")
                    : v.cancelInfo
                      ? t("This cancellation is free.")
                      : t("Late cancellation may forfeit your class credits. Check the cancellation deadline before continuing.")}</p>
            <div className="flex gap-2">
              <button className="nh-btn-ghost flex-1" onClick={() => setConfirmCancel(false)}>{t("Keep booking")}</button>
              <button className="nh-btn-brand flex-1" disabled={cancel.isPending} onClick={() => void onCancel()}>{t("Confirm cancellation")}</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
