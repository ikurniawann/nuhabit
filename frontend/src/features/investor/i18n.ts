/** Teks dan format portal investor dalam dua bahasa: Indonesia (bawaan) dan Inggris. */
import { formatDate, formatDateLong, formatNumber, formatRupiah, formatRupiahCompact } from "@/lib/format";
import { STREAM_LABELS, type Stream } from "./api";

export const LANGS = ["id", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "id";

export const LANG_NAMES: Record<Lang, string> = { id: "Bahasa Indonesia", en: "English" };

const id = {
  kicker: "Investor",
  language: "Bahasa",
  loading: "Memuat...",
  loadFailed: "Gagal memuat data.",
  branch: "Cabang",
  allBranches: "Semua cabang",
  noBranch: "Tanpa cabang",
  zoneAll: "Semua cabang: hari dihitung dalam WIB (Asia/Jakarta).",
  zoneBranch: (abbr: string, name: string) => `Hari dihitung dalam ${abbr} (${name}), zona cabang ini.`,
  months: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
  streams: STREAM_LABELS as Record<Stream, string>,
  overview: {
    title: "Ringkasan Investor",
    description: (date: string) => `Posisi ${date}; angka dibandingkan dengan periode sebelumnya yang sama panjang.`,
    loading: "Memuat ringkasan...",
    revenueSection: "Pendapatan",
    membersSection: "Member dan kelas",
    revenueToday: "Pendapatan hari ini",
    monthToDate: "Bulan berjalan",
    yearToDate: "Tahun berjalan",
    yesterday: "kemarin",
    lastMonth: "bulan lalu",
    lastYear: "tahun lalu",
    activeMembers: "Member aktif 30 hari",
    previousPeriod: (n: string) => `Periode sebelumnya ${n}`,
    newMembers: "Member baru bulan ini",
    churn: "Churn 30 hari",
    churnHint: (n: string) => `${n} member tidak kembali`,
    classCheckins: "Check-in kelas 30 hari",
    classHint: (sessions: string, noShow: string) => `${sessions} sesi; tidak hadir ${noShow}%`,
    avgFill: "Isi kelas rata-rata",
    avgFillHint: "Kursi terisi per sesi, 30 hari",
    ptSessions: "Sesi PT bulan ini",
    arkCoin: "ARK Coin beredar",
    arkCoinHint: "Saldo dompet member, seluruh cabang",
    deferred: "Pendapatan ditangguhkan",
    deferredHint: (credits: string, passes: string) => `Kredit ${credits}, pass ${passes}`,
    monthByStream: "Bulan berjalan per stream",
    tabStream: "Per stream",
    tabBranch: "Per cabang",
    digestTitle: "Kirim ringkasan harian",
    digestDescription: "Email setiap pagi pukul 07.00 WIB berisi pendapatan kemarin, bulan berjalan, member dan kelas.",
  },
  charts: {
    dailyByStream: "Pendapatan harian per stream",
    dailyByStreamSummary: (total: string) =>
      `Grafik batang 90 hari, total ${total}, dibagi paket kredit, pass, personal training dan toko.`,
    dailyByBranch: "Pendapatan harian per cabang",
    dailyByBranchSummary: (branches: string) => `Grafik batang 90 hari per cabang: ${branches}.`,
    noData: "belum ada data",
    pnl: "Pendapatan dan beban per bulan",
    pnlSummary: (months: number) =>
      `Grafik ${months} bulan: pendapatan, HPP plus beban operasional, dan laba operasional dari buku.`,
    revenue: "Pendapatan",
    costs: "HPP + beban",
    operatingIncome: "Laba operasional",
    memberGrowth: "Pertumbuhan member",
    memberGrowthSummary: (months: number, active: string, fresh: string) =>
      `Grafik garis ${months} bulan; bulan terakhir ${active} member aktif dan ${fresh} member baru.`,
    activeMembers: "Member aktif",
    newMembers: "Member baru",
  },
  performance: {
    title: "Laporan Kinerja",
    description: (from: string, to: string) =>
      `Per bulan, ${from} s.d. ${to}. Angka buku mengikuti jurnal yang sudah diposting.`,
    loading: "Memuat laporan...",
    range: "Rentang",
    lastMonths: (n: number) => `${n} bulan terakhir`,
    tableTitle: "Kinerja per bulan",
    tableDescription:
      "Pendapatan dari penjualan paket, pass, PT dan toko; margin dan beban dari buku; retensi adalah member bulan lalu yang kembali bulan ini.",
    empty: "Tidak ada data di rentang ini.",
    csvName: "kinerja",
    columns: {
      month: "Bulan",
      revenue: "Pendapatan",
      bookRevenue: "Pendapatan (buku)",
      cogs: "HPP",
      grossMargin: "Margin kotor",
      expenses: "Beban operasional",
      operatingIncome: "Laba operasional",
      newMembers: "Member baru",
      activeMembers: "Member aktif",
      retention: "Retensi",
      classSessions: "Sesi kelas",
      checkins: "Check-in",
      classFill: "Isi kelas",
      ptSessions: "Sesi PT",
    },
  },
  progress: {
    title: "Progres",
    description: "Catatan kemajuan dan tonggak dari direksi untuk investor.",
    empty: "Belum ada update yang diterbitkan.",
    listLabel: "Update untuk investor",
    attachments: "Lampiran",
  },
  documents: {
    title: "Dokumen",
    description: "Berkas yang dilampirkan direksi pada update untuk investor.",
    empty: "Belum ada dokumen.",
    tableLabel: "Dokumen investor",
    file: "Berkas",
    update: "Update",
    published: "Terbit",
    size: "Ukuran",
    download: "Unduh",
    downloadNamed: (name: string) => `Unduh ${name}`,
  },
};

export type Text = typeof id;

const en: Text = {
  kicker: "Investor",
  language: "Language",
  loading: "Loading...",
  loadFailed: "Could not load the data.",
  branch: "Branch",
  allBranches: "All branches",
  noBranch: "No branch",
  zoneAll: "All branches: days are counted in WIB (Asia/Jakarta).",
  zoneBranch: (abbr, name) => `Days are counted in ${abbr} (${name}), this branch's time zone.`,
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  streams: { packages: "Credit packages", passes: "Passes", pt: "Personal training", pos: "Shop / POS" },
  overview: {
    title: "Investor Overview",
    description: (date) => `As of ${date}; each figure is compared with the previous period of the same length.`,
    loading: "Loading overview...",
    revenueSection: "Revenue",
    membersSection: "Members and classes",
    revenueToday: "Revenue today",
    monthToDate: "Month to date",
    yearToDate: "Year to date",
    yesterday: "yesterday",
    lastMonth: "last month",
    lastYear: "last year",
    activeMembers: "Active members, 30 days",
    previousPeriod: (n) => `Previous period ${n}`,
    newMembers: "New members this month",
    churn: "Churn, 30 days",
    churnHint: (n) => `${n} members did not return`,
    classCheckins: "Class check-ins, 30 days",
    classHint: (sessions, noShow) => `${sessions} sessions; no-show ${noShow}%`,
    avgFill: "Average class fill",
    avgFillHint: "Seats filled per session, 30 days",
    ptSessions: "PT sessions this month",
    arkCoin: "ARK Coin outstanding",
    arkCoinHint: "Member wallet balances, all branches",
    deferred: "Deferred revenue",
    deferredHint: (credits, passes) => `Credits ${credits}, passes ${passes}`,
    monthByStream: "Month to date by stream",
    tabStream: "By stream",
    tabBranch: "By branch",
    digestTitle: "Send a daily summary",
    digestDescription: "An email every morning at 07:00 WIB with yesterday's revenue, month to date, members and classes.",
  },
  charts: {
    dailyByStream: "Daily revenue by stream",
    dailyByStreamSummary: (total) =>
      `Bar chart of 90 days, total ${total}, split into credit packages, passes, personal training and shop.`,
    dailyByBranch: "Daily revenue by branch",
    dailyByBranchSummary: (branches) => `Bar chart of 90 days by branch: ${branches}.`,
    noData: "no data yet",
    pnl: "Revenue and costs by month",
    pnlSummary: (months) =>
      `Chart of ${months} months: revenue, cost of sales plus operating expenses, and operating income from the books.`,
    revenue: "Revenue",
    costs: "Cost of sales + expenses",
    operatingIncome: "Operating income",
    memberGrowth: "Member growth",
    memberGrowthSummary: (months, active, fresh) =>
      `Line chart of ${months} months; the latest month has ${active} active members and ${fresh} new members.`,
    activeMembers: "Active members",
    newMembers: "New members",
  },
  performance: {
    title: "Performance Report",
    description: (from, to) => `By month, ${from} to ${to}. Book figures follow the posted journals.`,
    loading: "Loading report...",
    range: "Range",
    lastMonths: (n) => `Last ${n} months`,
    tableTitle: "Performance by month",
    tableDescription:
      "Revenue comes from package, pass, PT and shop sales; margin and expenses come from the books; retention is last month's members who came back this month.",
    empty: "No data in this range.",
    csvName: "performance",
    columns: {
      month: "Month",
      revenue: "Revenue",
      bookRevenue: "Revenue (books)",
      cogs: "Cost of sales",
      grossMargin: "Gross margin",
      expenses: "Operating expenses",
      operatingIncome: "Operating income",
      newMembers: "New members",
      activeMembers: "Active members",
      retention: "Retention",
      classSessions: "Class sessions",
      checkins: "Check-ins",
      classFill: "Class fill",
      ptSessions: "PT sessions",
    },
  },
  progress: {
    title: "Progress",
    description: "Progress notes and milestones from the directors for investors.",
    empty: "No updates have been published yet.",
    listLabel: "Updates for investors",
    attachments: "Attachments",
  },
  documents: {
    title: "Documents",
    description: "Files the directors attached to their updates for investors.",
    empty: "No documents yet.",
    tableLabel: "Investor documents",
    file: "File",
    update: "Update",
    published: "Published",
    size: "Size",
    download: "Download",
    downloadNamed: (name) => `Download ${name}`,
  },
};

export const TEXT: Record<Lang, Text> = { id, en };

/** Locale angka per bahasa: "1.234,5" untuk Indonesia, "1,234.5" untuk Inggris. */
export const NUMBER_LOCALE: Record<Lang, string> = { id: "id-ID", en: "en-US" };

type DateLike = Date | string | number | null | undefined;

/** Tanggal versi Inggris; "YYYY-MM-DD" dijangkarkan ke tengah hari WIB seperti lib/format. */
function englishDate(value: DateLike, options: Intl.DateTimeFormatOptions): string {
  if (value === null || value === undefined || value === "") return "-";
  const d =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00+07:00`) : new Date(value);
  return Number.isNaN(d.getTime()) ? "-" : d.toLocaleString("en-GB", { timeZone: "Asia/Jakarta", ...options });
}

function englishMoney(value: number, compact: boolean): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  const scaled = (divisor: number, suffix: string, digits: number) =>
    `${sign}Rp${(abs / divisor).toLocaleString("en-US", { maximumFractionDigits: digits })}${suffix}`;
  if (compact && abs >= 1_000_000_000) return scaled(1_000_000_000, "B", 2);
  if (compact && abs >= 1_000_000) return scaled(1_000_000, "M", 2);
  if (compact && abs >= 1_000) return scaled(1_000, "K", 0);
  return scaled(1, "", 0);
}

export interface Formatters {
  number: (value: number, digits?: number) => string;
  /** "Rp1.250.000" / "Rp1,250,000" */
  money: (value: number) => string;
  /** "Rp1,25 jt" / "Rp1.25M" */
  moneyCompact: (value: number) => string;
  /** "4 Okt 2026" / "4 Oct 2026" */
  date: (value: DateLike) => string;
  /** "Sabtu, 4 Oktober 2026" / "Saturday, 4 October 2026" */
  dateLong: (value: DateLike) => string;
}

const FORMATTERS: Record<Lang, Formatters> = {
  id: {
    number: formatNumber,
    money: formatRupiah,
    moneyCompact: formatRupiahCompact,
    date: (value) => formatDate(value),
    dateLong: (value) => formatDateLong(value),
  },
  en: {
    number: (value, digits = 0) => value.toLocaleString("en-US", { maximumFractionDigits: digits }),
    money: (value) => englishMoney(value, false),
    moneyCompact: (value) => englishMoney(value, true),
    date: (value) => englishDate(value, { day: "numeric", month: "short", year: "numeric" }),
    dateLong: (value) => englishDate(value, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  },
};

export const formatters = (lang: Lang): Formatters => FORMATTERS[lang];
