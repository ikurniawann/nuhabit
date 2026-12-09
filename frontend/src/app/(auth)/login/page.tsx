"use client";

export const dynamic = 'force-dynamic';

import { Suspense, useState, useSyncExternalStore } from "react";
import { signIn } from "@/lib/auth/client";
import { fetchCurrentUser } from "@/hooks/use-auth";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { brandName, brandOsName } from "@/lib/branding";
import { OS_PATH } from "@/lib/desktop/deep-link";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";

/** Jam login per menit; null di server supaya hidrasi tidak bentrok dengan jam/locale klien. */
function subscribeClock(onTick: () => void) {
  const interval = window.setInterval(onTick, 1000);
  return () => window.clearInterval(interval);
}
const currentMinute = () => Math.floor(Date.now() / 60_000);
const noClock = () => null;

const MY_CLASSES_PATH = "/dashboard/gym/my-classes";

/**
 * Field gelap untuk kanvas ink. Aturan input global di globals.css memaksa latar
 * putih dan fokus abu tua dengan !important, jadi warna di sini ikut pakai `!`.
 * Autofill Chrome ditimpa supaya tidak jadi kotak terang.
 */
const DARK_FIELD =
  "h-12 border-white/12! bg-white/[0.05]! text-on-ink placeholder:text-on-ink-muted/60 hover:border-white/25! focus-visible:border-accent! focus-visible:shadow-[0_0_0_3px_rgb(224_134_5/0.25)]! autofill:shadow-[inset_0_0_0_100px_#1c1c1c]! autofill:[-webkit-text-fill-color:#fff]";

/** Akun coach tanpa menu dashboard lain (selain Area Karyawan); false bila gagal dibaca. */
async function coachOnly(): Promise<boolean> {
  try {
    const res = await fetch("/api/gym/my-classes/landing", { cache: "no-store" });
    if (!res.ok) return false;
    const json = (await res.json()) as { success?: boolean; data?: { coach_only?: boolean } };
    return json.success === true && json.data?.coach_only === true;
  } catch {
    return false;
  }
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const requestedRedirect = redirectParam?.startsWith("/dashboard") ? redirectParam : null;
  const requestedModule = searchParams.get("module");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const minute = useSyncExternalStore(subscribeClock, currentMinute, noClock);
  const now = minute === null ? null : new Date(minute * 60_000);
  const formattedTime = now
    ? now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(".", ":")
    : "--:--";
  const formattedDate = now
    ? now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })
    : "\u00a0";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { error } = await signIn(email, password);
      if (error) {
        setError(error);
        return;
      }
      const profile = await fetchCurrentUser();

      // Hanya super_admin yang mendarat di desktop NüHabit OS. Semua role lain
      // langsung ke Area Karyawan (/dashboard/me = beranda); redirect yang
      // diminta dihormati hanya bila masih di dalam area /dashboard/me.
      const role = profile?.role;
      let target = requestedRedirect || OS_PATH;
      if (role !== "super_admin") {
        // Deep link staf yang diizinkan (akses tetap dijaga layout dashboard):
        // Area Karyawan, layar pesanan self-order dari link WA "Buatkan Pesanan",
        // dan Kelas Saya (portal coach, termasuk ?tab=leave).
        // Coach yang hanya punya menu kerja coach mendarat di Kelas Saya.
        const home = (await coachOnly()) ? MY_CLASSES_PATH : "/dashboard/me";
        target =
          requestedRedirect?.startsWith("/dashboard/me") ||
          requestedRedirect?.startsWith("/dashboard/pos/self-orders") ||
          requestedRedirect?.startsWith(MY_CLASSES_PATH)
            ? requestedRedirect
            : home;
      }
      setTransitioning(true);
      window.setTimeout(() => router.replace(target), 450);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-dvh bg-ink p-3 text-on-ink [color-scheme:dark] lg:p-4">
      <div
        className="mx-auto grid min-h-[calc(100dvh-1.5rem)] max-w-7xl grid-cols-1 gap-4 transition-opacity duration-500 lg:min-h-[calc(100dvh-2rem)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
        style={{ opacity: transitioning ? 0 : 1 }}
      >
        {/* Hero: foto landing, gradasi gelap supaya teks terbaca, lalu kalimat merek. */}
        <section className="relative isolate flex min-h-60 flex-col justify-between overflow-hidden rounded-hero p-6 shadow-float ring-1 ring-white/5 lg:p-10">
          <Image
            priority
            src="/site/home/hero.webp"
            alt=""
            fill
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="nh-hero-photo -z-20 object-cover object-[42%_center]"
          />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/40 to-ink/30"
          />

          <div className="flex items-start justify-between gap-4">
            <Image priority
              src="/brand/wordmark-nuhabit-white.png" width={1200} height={157}
              alt={brandName()}
              draggable={false}
              className="h-auto w-40 select-none lg:w-52"
            />
            <div className="text-right" suppressHydrationWarning>
              <p className="font-display text-2xl leading-none font-semibold tabular-nums">{formattedTime}</p>
              <p className="mt-1 text-xs text-on-ink-muted capitalize">{formattedDate}</p>
            </div>
          </div>

          <div className="nh-hero-title mt-10 lg:mt-24">
            <p className="font-display text-4xl leading-[1.05] font-light tracking-tight lg:text-6xl">
              They say old habits die hard.
            </p>
            <p className="mt-2 font-display text-4xl leading-[1.05] font-semibold tracking-tight text-accent lg:text-6xl">
              Get a New one.
            </p>
            <p className="mt-6 text-sm text-on-ink-muted">{brandOsName()} · operasional bisnis dalam satu akun</p>
          </div>
        </section>

        {/* Form di kanvas gelap: field panel, fokus oranye, tombol oranye dengan teks hitam. */}
        <section className="flex items-center justify-center px-2 py-8 sm:px-6">
          <div className="w-full max-w-md">
            <h1 className="motion-rise-in font-display text-4xl font-semibold tracking-tight lg:text-5xl">
              Masuk<span className="text-accent">.</span>
            </h1>
            <p className="motion-rise-in mt-2 text-sm text-on-ink-muted [animation-delay:80ms]">
              {requestedModule
                ? `Verifikasi akun untuk membuka ${requestedModule.toUpperCase()}.`
                : "Verifikasi akun untuk masuk ke desktop."}
            </p>

            <form onSubmit={handleLogin} className="motion-rise-in mt-8 space-y-5 [animation-delay:160ms]">
              <label className="block">
                <span className="mb-2 block text-sm font-medium">Email</span>
                <span className="relative block">
                  <Mail className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-on-ink-muted" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={cn(DARK_FIELD, "pl-11")}
                    placeholder="nama@perusahaan.com"
                    autoComplete="email"
                    autoFocus
                    required
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium">Kata sandi</span>
                <span className="relative block">
                  <Lock className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-on-ink-muted" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                    onBlur={() => setCapsLock(false)}
                    className={cn(DARK_FIELD, "pr-12 pl-11")}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    className="absolute top-1/2 right-2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-on-ink-muted transition-colors hover:bg-white/10 hover:text-on-ink focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </span>
                {capsLock && (
                  <span role="status" className="mt-2 block text-xs text-accent">
                    Caps Lock aktif.
                  </span>
                )}
              </label>

              {error && (
                <p role="alert" className="motion-pop-in rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  {error}
                </p>
              )}

              <Button type="submit" size="lg" disabled={loading} className="h-12 w-full text-base font-semibold">
                {loading && <Loader2 className="animate-spin" />}
                {loading ? "Memverifikasi…" : "Masuk"}
              </Button>
            </form>

            <div className="motion-rise-in mt-8 flex items-center justify-between gap-4 border-t border-white/10 pt-6 text-sm [animation-delay:240ms]">
              <p className="text-xs text-on-ink-muted">Satu akun, satu sesi aktif.</p>
              <Link
                href="/"
                className="group inline-flex items-center gap-1.5 font-semibold text-on-ink transition-colors hover:text-accent focus-visible:text-accent focus-visible:outline-none"
              >
                <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
                Kembali ke Home
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
