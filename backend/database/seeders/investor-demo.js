#!/usr/bin/env node
/**
 * Seeder: data demo untuk portal investor (/dashboard/investor).
 *
 * Portal investor tidak punya tabel angka sendiri. Ia membaca penjualan paket
 * gym, order POS, kunjungan member, kelas, sesi PT dan jurnal akuntansi. Seeder
 * ini mengisi sumber-sumber itu untuk 12 bulan terakhir sampai hari ini, dengan
 * tren naik, supaya Ringkasan, Laporan Kinerja dan Progres terisi.
 *
 * Yang diisi (perusahaan SULU):
 *   - pos.pos_customers       member demo (notes = 'investor-demo')
 *   - gym.credit_purchases    penjualan paket (note = 'investor-demo'), sedikit refund
 *   - gym.credit_lots, gym.credit_ledger, gym.member_passes,
 *     gym.pass_revenue_releases   untuk pendapatan yang belum diakui
 *   - pos.pos_orders          order selesai (order_number 'IDM-...')
 *   - gym.access_logs         kunjungan member demo
 *   - gym.class_sessions      kelas sebelum jadwal yang sudah ada (notes = 'investor-demo')
 *   - gym.bookings            booking member demo, juga untuk kelas lama yang belum punya booking
 *   - gym.pt_appointments     sesi PT selesai (notes = 'investor-demo') + pesertanya
 *   - accounting.journal_entries   tiga jurnal per bulan (source_module = 'investor_demo')
 *   - investor.updates        lima update progres yang sudah terbit
 *   - satu akun ber-role investor (dibuat hanya bila belum ada)
 *
 * Sifat: aditif dan idempoten. Id deterministik (UUIDv5) dan angka tiap hari
 * berasal dari RNG ber-seed, jadi menjalankan ulang hanya menambah hari baru.
 *
 * Usage:
 *   pnpm run db:seed:investor-demo              isi data
 *   node seeders/investor-demo.js --dry-run     jalankan lalu ROLLBACK
 *   node seeders/investor-demo.js --remove      hapus semua baris demo (akun investor tetap)
 */

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { Client } = require("pg");
const { loadEnv } = require("./lib/bcdcoffee-demo");
const { sslForUrl, assertLocalTarget } = require("../scripts/pg-utils");
const { seedPassword } = require("./lib/seed-password");

const TAG = "investor-demo";
const JOURNAL_SOURCE = "investor_demo";
const ORDER_PREFIX = "IDM-";
const PHONE_PREFIX = "62899000";
const COMPANY_CODE = process.env.SEED_COMPANY_CODE || "SULU";
const INVESTOR_EMAIL = process.env.INVESTOR_DEMO_EMAIL || "investor@nuhabit.test";
const INVESTOR_NAME = process.env.INVESTOR_DEMO_NAME || "Investor Demo";

const DRY_RUN = process.argv.includes("--dry-run");
const REMOVE = process.argv.includes("--remove");

const WIB_MS = 7 * 3_600_000;
const DAY_MS = 86_400_000;
const MEMBERS = 240;
const FOUNDING_MEMBERS = 50;
const BRANCH_WEIGHTS = [0.4, 0.25, 0.2, 0.15];

// ── Id dan RNG deterministik ────────────────────────────────────────────────
const NS_URL = Buffer.from("6ba7b8119dad11d180b400c04fd430c8", "hex");

function demoId(key) {
  const h = crypto.createHash("sha1").update(Buffer.concat([NS_URL, Buffer.from(`${TAG}:${key}`, "utf8")])).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const hex = h.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** RNG mulberry32 dengan seed dari teks: angka hari X sama di setiap run. */
function rngFor(key) {
  let a = crypto.createHash("sha1").update(`${TAG}:${key}`).digest().readUInt32LE(0);
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weighted(r, items, weightOf) {
  const total = items.reduce((s, it) => s + weightOf(it), 0);
  let x = r() * total;
  for (const it of items) {
    x -= weightOf(it);
    if (x <= 0) return it;
  }
  return items[items.length - 1];
}

/** n anggota berbeda dari arr, urutan acak ber-seed. */
function sample(r, arr, n) {
  const a = arr.slice();
  const out = [];
  for (let i = 0; i < n && a.length; i++) {
    out.push(a.splice(Math.floor(r() * a.length), 1)[0]);
  }
  return out;
}

// ── Waktu (hari dihitung di WIB) ────────────────────────────────────────────
const NOW = new Date();

function timeline() {
  const local = new Date(NOW.getTime() + WIB_MS);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const todayStart = Date.UTC(y, m, local.getUTCDate()) - WIB_MS;
  const start = Date.UTC(y, m - 11, 1) - WIB_MS;
  const days = Math.round((todayStart - start) / DAY_MS) + 1;
  return { start, days };
}

const T = timeline();
const dayStart = (i) => T.start + i * DAY_MS;
const at = (i, hour, minute = 0) => new Date(dayStart(i) + hour * 3_600_000 + minute * 60_000);
const dayKey = (i) => new Date(dayStart(i) + WIB_MS).toISOString().slice(0, 10);
const dayIndexOf = (date) => Math.floor((date.getTime() - T.start) / DAY_MS);
const weekdayOf = (i) => new Date(dayStart(i) + WIB_MS).getUTCDay();
const isWeekend = (i) => [0, 6].includes(weekdayOf(i));
/** Skala usaha: 0.45 di awal rentang, 1.0 hari ini. */
const growth = (i) => 0.45 + 0.55 * (Math.max(0, Math.min(T.days - 1, i)) / Math.max(1, T.days - 1));
const past = (date) => date.getTime() <= NOW.getTime();

// ── Insert massal ───────────────────────────────────────────────────────────
async function insertMany(c, table, cols, rows, conflict = "ON CONFLICT DO NOTHING") {
  const perChunk = Math.max(1, Math.floor(30_000 / cols.length));
  let inserted = 0;
  for (let from = 0; from < rows.length; from += perChunk) {
    const chunk = rows.slice(from, from + perChunk);
    const values = [];
    const tuples = chunk.map((row, i) => {
      values.push(...cols.map((col) => (row[col] === undefined ? null : row[col])));
      return `(${cols.map((_, j) => `$${i * cols.length + j + 1}`).join(",")})`;
    });
    const res = await c.query(`INSERT INTO ${table} (${cols.join(",")}) VALUES ${tuples.join(",")} ${conflict}`, values);
    inserted += res.rowCount;
  }
  return inserted;
}

// ── Member demo ─────────────────────────────────────────────────────────────
const FIRST_NAMES = [
  "Adit", "Bayu", "Citra", "Dewi", "Eka", "Fajar", "Gita", "Hendra", "Indah", "Joko", "Kirana", "Lukman",
  "Maya", "Nanda", "Oki", "Putri", "Rama", "Sari", "Tegar", "Utami", "Vina", "Wahyu", "Yoga", "Zahra",
  "Arif", "Bunga", "Dimas", "Elsa", "Farhan", "Galih",
];
const LAST_NAMES = [
  "Pratama", "Wijaya", "Lestari", "Santoso", "Kusuma", "Nugraha", "Permana", "Rahmawati", "Setiawan",
  "Anggraini", "Hidayat", "Maharani", "Saputra", "Wulandari", "Firmansyah", "Handayani",
];
const CITIES = ["Bandung", "Bandung", "Cimahi", "Jakarta", "Badung"];

function buildMembers(branches) {
  const r = rngFor("members");
  const members = [];
  for (let k = 0; k < MEMBERS; k++) {
    const founding = k < FOUNDING_MEMBERS;
    const createdIdx = founding
      ? -1 - Math.floor(r() * 60)
      : Math.floor(Math.pow((k - FOUNDING_MEMBERS) / (MEMBERS - FOUNDING_MEMBERS), 0.85) * (T.days - 1));
    const churns = r() < 0.3;
    members.push({
      id: demoId(`member:${k}`),
      phone: `${PHONE_PREFIX}${String(k + 1).padStart(5, "0")}`,
      name: `${FIRST_NAMES[k % FIRST_NAMES.length]} ${LAST_NAMES[(k * 7 + Math.floor(k / FIRST_NAMES.length)) % LAST_NAMES.length]}`,
      gender: r() < 0.5 ? "male" : "female",
      city: CITIES[Math.floor(r() * CITIES.length)],
      createdIdx,
      createdAt: at(createdIdx, 8 + Math.floor(r() * 12), Math.floor(r() * 60)),
      churnIdx: churns ? createdIdx + 45 + Math.floor(r() * 120) : Infinity,
      branch: weighted(r, branches, (b) => b.weight),
    });
  }
  return members;
}

/** Member yang sudah terdaftar dan belum berhenti pada hari i. */
const activeOn = (members, i) => members.filter((m) => m.createdIdx <= i && m.churnIdx > i);

// ── Rujukan dari database ───────────────────────────────────────────────────
const PACKAGE_WEIGHTS = {
  "Trial Class": 12, "Starter 5": 18, "10 Visit Pack": 20, "20 Visit Pack": 10, "Race Prep Block": 5,
  "PT 1 Sesi": 8, "PT 10 Sesi": 6, "1-Week Holiday Pass": 4, "4-Week Pass": 10, "8-Week Pass": 5, "6-Month Pass": 2,
};

async function loadRefs(c) {
  const company = (await c.query(
    `SELECT id, name FROM configuration.companies WHERE code = $1 AND is_active = true`, [COMPANY_CODE])).rows[0];
  if (!company) throw new Error(`Perusahaan ${COMPANY_CODE} tidak ditemukan`);
  const branches = (await c.query(
    `SELECT id, name FROM configuration.branches WHERE company_id = $1 AND is_active = true ORDER BY created_at, name`,
    [company.id])).rows.map((b, i) => ({ ...b, weight: BRANCH_WEIGHTS[i] ?? 0.1 }));
  if (!branches.length) throw new Error(`Perusahaan ${COMPANY_CODE} belum punya cabang aktif`);
  const admin = (await c.query(
    `SELECT id, full_name FROM configuration.users WHERE role = 'super_admin' AND status = 'active' ORDER BY created_at LIMIT 1`)).rows[0];
  if (!admin) throw new Error("Belum ada super admin aktif");
  const cashier = (await c.query(
    `SELECT cashier_id FROM pos.pos_orders GROUP BY 1 ORDER BY count(*) DESC LIMIT 1`)).rows[0]?.cashier_id ?? admin.id;
  const packages = (await c.query(
    `SELECT id, name, kind, credits, price_idr::float8 AS price, validity_days FROM gym.credit_packages WHERE status = 'active'`)).rows
    .map((p) => ({ ...p, weight: PACKAGE_WEIGHTS[p.name] ?? 0 }))
    .filter((p) => p.weight > 0);
  const classTypes = (await c.query(
    `SELECT id, name, default_duration_min AS duration, default_capacity AS capacity, default_credit_cost AS cost, is_personal
       FROM gym.class_types WHERE status = 'active' ORDER BY name`)).rows;
  const coaches = (await c.query(`SELECT id FROM gym.coaches WHERE status = 'active' ORDER BY name`)).rows;
  return { company, branches, admin, cashier, packages, classTypes, coaches };
}

// ── Penjualan paket gym ─────────────────────────────────────────────────────
const CHANNELS = [["member", "qris"], ["member", "qris"], ["kasir", "debit"], ["kasir", "transfer"], ["portal", "qris"]];

async function seedPurchases(c, refs, members) {
  if (!refs.packages.length) return { purchases: 0 };
  const purchases = [], lots = [], ledger = [], passes = [], releases = [];
  for (let i = 0; i < T.days; i++) {
    const r = rngFor(`purchases:${dayKey(i)}`);
    const pool = activeOn(members, i);
    const count = Math.round(growth(i) * 3.4 * (0.6 + 0.8 * r()));
    for (let n = 0; n < count && pool.length; n++) {
      const member = pool[Math.floor(r() * pool.length)];
      const pkg = weighted(r, refs.packages, (p) => p.weight);
      const paidAt = at(i, 7 + Math.floor(r() * 14), Math.floor(r() * 60));
      const discount = r() < 0.15 ? Math.round(pkg.price * 0.1) : 0;
      const [channel, method] = CHANNELS[Math.floor(r() * CHANNELS.length)];
      const refundAt = new Date(paidAt.getTime() + 2 * DAY_MS);
      const refunded = r() < 0.015 && past(refundAt);
      if (!past(paidAt)) continue;
      const id = demoId(`purchase:${dayKey(i)}:${n}`);
      const total = pkg.price - discount;
      purchases.push({
        id, customer_id: member.id, package_id: pkg.id, credits: pkg.credits, price_idr: pkg.price,
        discount_idr: discount, total_idr: total, channel, payment_method: method,
        status: refunded ? "refunded" : "paid", branch_id: member.branch.id, note: TAG, paid_at: paidAt,
        refunded_at: refunded ? refundAt : null, refunded_idr: refunded ? total : null,
        created_by: refs.admin.id, created_at: paidAt, updated_at: refunded ? refundAt : paidAt,
      });
      if (refunded) continue;
      const endsAt = new Date(paidAt.getTime() + pkg.validity_days * DAY_MS);
      if (pkg.kind === "pass") {
        const passId = demoId(`pass:${id}`);
        const active = !past(endsAt);
        passes.push({
          id: passId, customer_id: member.id, package_id: pkg.id, purchase_id: id, starts_at: paidAt,
          ends_at: endsAt, status: active ? "active" : "expired", created_at: paidAt, updated_at: paidAt,
        });
        // Pendapatan pass diakui per hari; yang belum diakui muncul sebagai kewajiban.
        const perDay = Math.round((total / pkg.validity_days) * 100) / 100;
        for (let d = i; active && d < T.days - 1 && perDay > 0; d++) {
          releases.push({
            id: demoId(`release:${passId}:${dayKey(d)}`), pass_id: passId, release_date: dayKey(d),
            amount_idr: perDay, batch_id: demoId(`release-batch:${dayKey(d)}`),
          });
        }
      } else if (pkg.credits > 0 && !past(endsAt)) {
        const lotId = demoId(`lot:${id}`);
        lots.push({
          id: lotId, customer_id: member.id, package_id: pkg.id, purchase_id: id, credits: pkg.credits,
          expires_at: endsAt, created_at: paidAt, value_sen: Math.round(total * 100), company_id: refs.company.id,
        });
        ledger.push({
          id: demoId(`ledger:topup:${id}`), customer_id: member.id, type: "top_up", amount: pkg.credits, lot_id: lotId,
          source_type: "purchase", source_id: id, note: TAG, idempotency_key: `${TAG}:topup:${id}`, created_at: paidAt,
        });
        const elapsed = (NOW.getTime() - paidAt.getTime()) / (pkg.validity_days * DAY_MS);
        const used = Math.floor(pkg.credits * Math.min(0.9, elapsed * 1.1));
        if (used > 0) {
          ledger.push({
            id: demoId(`ledger:use:${id}`), customer_id: member.id, type: "class_deduction", amount: -used, lot_id: lotId,
            source_type: null, source_id: null, note: TAG, idempotency_key: `${TAG}:use:${id}`, created_at: NOW,
          });
        }
      }
    }
  }
  const out = {};
  out.purchases = await insertMany(c, "gym.credit_purchases",
    ["id", "customer_id", "package_id", "credits", "price_idr", "discount_idr", "total_idr", "channel", "payment_method",
      "status", "branch_id", "note", "paid_at", "refunded_at", "refunded_idr", "created_by", "created_at", "updated_at"], purchases);
  out.lots = await insertMany(c, "gym.credit_lots",
    ["id", "customer_id", "package_id", "purchase_id", "credits", "expires_at", "created_at", "value_sen", "company_id"], lots);
  await insertMany(c, "gym.credit_ledger",
    ["id", "customer_id", "type", "amount", "lot_id", "source_type", "source_id", "note", "idempotency_key", "created_at"], ledger);
  out.passes = await insertMany(c, "gym.member_passes",
    ["id", "customer_id", "package_id", "purchase_id", "starts_at", "ends_at", "status", "created_at", "updated_at"], passes);
  await insertMany(c, "gym.pass_revenue_releases", ["id", "pass_id", "release_date", "amount_idr", "batch_id"], releases);
  return out;
}

// ── Order POS ───────────────────────────────────────────────────────────────
const POS_BASE = [5, 4, 3, 3];
const POS_METHODS = ["qris", "qris", "cash", "credit_card"];

async function seedPosOrders(c, refs) {
  const orders = [];
  for (let i = 0; i < T.days; i++) {
    const yymmdd = dayKey(i).slice(2).replace(/-/g, "");
    refs.branches.forEach((branch, b) => {
      const r = rngFor(`pos:${dayKey(i)}:${branch.id}`);
      const count = Math.round(growth(i) * (POS_BASE[b] ?? 2) * (isWeekend(i) ? 1.3 : 1) * (0.6 + 0.8 * r()));
      for (let n = 0; n < count; n++) {
        const orderedAt = at(i, 7 + Math.floor(r() * 14), Math.floor(r() * 60));
        const total = Math.round((45_000 + r() * r() * 420_000) / 1000) * 1000;
        const method = POS_METHODS[Math.floor(r() * POS_METHODS.length)];
        if (!past(orderedAt)) continue;
        orders.push({
          id: demoId(`pos:${dayKey(i)}:${branch.id}:${n}`),
          order_number: `${ORDER_PREFIX}${yymmdd}-${b + 1}${String(n + 1).padStart(2, "0")}`,
          order_type: r() < 0.7 ? "dine_in" : "takeaway", status: "completed", payment_status: "paid",
          payment_method: method, cashier_id: refs.cashier, subtotal: total, total_amount: total, amount_paid: total,
          ordered_at: orderedAt, completed_at: new Date(orderedAt.getTime() + 25 * 60_000),
          created_at: orderedAt, updated_at: orderedAt, company_id: refs.company.id, branch_id: branch.id,
        });
      }
    });
  }
  return insertMany(c, "pos.pos_orders",
    ["id", "order_number", "order_type", "status", "payment_status", "payment_method", "cashier_id", "subtotal",
      "total_amount", "amount_paid", "ordered_at", "completed_at", "created_at", "updated_at", "company_id", "branch_id"], orders);
}

// ── Kunjungan (member aktif, retensi, churn) ────────────────────────────────
async function seedVisits(c, members) {
  const visits = [];
  for (let i = 0; i < T.days; i++) {
    const r = rngFor(`visits:${dayKey(i)}`);
    const chance = isWeekend(i) ? 0.2 : 0.16;
    for (const m of activeOn(members, i)) {
      const roll = r(), hour = 6 + Math.floor(r() * 15), minute = Math.floor(r() * 60);
      const when = at(i, hour, minute);
      if (roll >= chance || !past(when)) continue;
      visits.push({
        id: demoId(`visit:${dayKey(i)}:${m.id}`), customer_id: m.id, branch_id: m.branch.id, decision: "allowed",
        entry_kind: "open_gym", source: "gate", created_at: when,
      });
    }
  }
  return insertMany(c, "gym.access_logs",
    ["id", "customer_id", "branch_id", "decision", "entry_kind", "source", "created_at"], visits);
}

// ── Kelas dan booking ───────────────────────────────────────────────────────
const CLASS_SLOTS = [[6, 30], [9, 0], [17, 30], [19, 0]];

async function seedClasses(c, refs, members) {
  const types = refs.classTypes.filter((t) => !t.is_personal);
  const out = { sessions: 0, bookings: 0 };
  if (!types.length) return out;

  // Jadwal yang sudah ada tidak ditimpa: kelas demo hanya mengisi hari-hari sebelumnya.
  const first = (await c.query(
    `SELECT min(starts_at) AS first FROM gym.class_sessions WHERE notes IS DISTINCT FROM $1`, [TAG])).rows[0].first;
  const until = first ? Math.min(T.days, dayIndexOf(first)) : T.days;
  const branch = refs.branches[0];
  const sessions = [];
  for (let i = 0; i < until; i++) {
    CLASS_SLOTS.slice(0, isWeekend(i) ? 3 : 4).forEach(([hour, minute], slot) => {
      const type = types[(i * CLASS_SLOTS.length + slot) % types.length];
      const startsAt = at(i, hour, minute);
      if (!past(startsAt)) return;
      sessions.push({
        id: demoId(`session:${dayKey(i)}:${slot}`), class_type_id: type.id,
        coach_id: refs.coaches.length ? refs.coaches[(i + slot) % refs.coaches.length].id : null,
        branch_id: branch.id, starts_at: startsAt, ends_at: new Date(startsAt.getTime() + type.duration * 60_000),
        capacity: type.capacity, credit_cost: type.cost, booking_opens_at: new Date(startsAt.getTime() - 7 * DAY_MS),
        booking_closes_at: new Date(startsAt.getTime() - 3_600_000), status: "completed", notes: TAG,
        created_by: refs.admin.id, created_at: new Date(startsAt.getTime() - 8 * DAY_MS), updated_at: startsAt,
      });
    });
  }
  out.sessions = await insertMany(c, "gym.class_sessions",
    ["id", "class_type_id", "coach_id", "branch_id", "starts_at", "ends_at", "capacity", "credit_cost",
      "booking_opens_at", "booking_closes_at", "status", "notes", "created_by", "created_at", "updated_at"], sessions);

  // Kelas yang sudah lewat tanpa booking dari member lain: kelas demo dan
  // jadwal lama yang bookingnya belum pernah diisi.
  const open = (await c.query(
    `SELECT s.id, s.starts_at, s.capacity FROM gym.class_sessions s
      WHERE s.starts_at < $1 AND s.status NOT IN ('draft', 'cancelled')
        AND NOT EXISTS (SELECT 1 FROM gym.bookings b JOIN pos.pos_customers m ON m.id = b.customer_id
                         WHERE b.session_id = s.id AND m.notes IS DISTINCT FROM $2)`, [NOW, TAG])).rows;
  const bookings = [];
  for (const s of open) {
    const i = dayIndexOf(s.starts_at);
    const r = rngFor(`bookings:${s.id}`);
    const fill = Math.min(0.95, 0.3 + 0.5 * growth(i) + (r() - 0.5) * 0.2);
    for (const m of sample(r, activeOn(members, i), Math.round(s.capacity * fill))) {
      const roll = r();
      const status = roll < 0.86 ? "completed" : roll < 0.93 ? "no_show" : "cancelled";
      const bookedAt = new Date(s.starts_at.getTime() - DAY_MS);
      bookings.push({
        id: demoId(`booking:${s.id}:${m.id}`), session_id: s.id, customer_id: m.id, status, source: "member",
        late_cancel: status === "cancelled" && r() < 0.5,
        checked_in_at: status === "completed" ? new Date(s.starts_at.getTime() - 10 * 60_000) : null,
        cancelled_at: status === "cancelled" ? new Date(s.starts_at.getTime() - 2 * 3_600_000) : null,
        created_at: bookedAt, updated_at: s.starts_at,
      });
    }
  }
  out.bookings = await insertMany(c, "gym.bookings",
    ["id", "session_id", "customer_id", "status", "source", "late_cancel", "checked_in_at", "cancelled_at",
      "created_at", "updated_at"], bookings);
  return out;
}

// ── Sesi personal training ──────────────────────────────────────────────────
async function seedPt(c, refs, members) {
  const type = refs.classTypes.find((t) => t.is_personal && t.capacity === 1) ?? refs.classTypes.find((t) => t.is_personal);
  if (!type || !refs.coaches.length) return 0;
  const appointments = [], participants = [];
  for (let i = 0; i < T.days; i++) {
    const r = rngFor(`pt:${dayKey(i)}`);
    const pool = activeOn(members, i);
    const count = Math.min(12, Math.round(growth(i) * 2.8 * (0.5 + r())));
    for (let n = 0; n < count && pool.length; n++) {
      const member = pool[Math.floor(r() * pool.length)];
      const startsAt = at(i, 7 + ((n * 3 + i) % 13));
      const endsAt = new Date(startsAt.getTime() + 3_600_000);
      if (!past(endsAt)) continue;
      const id = demoId(`pt:${dayKey(i)}:${n}`);
      appointments.push({
        id, coach_id: refs.coaches[(i + n) % refs.coaches.length].id, class_type_id: type.id,
        branch_id: member.branch.id, starts_at: startsAt, ends_at: endsAt, capacity: 1, credit_cost: type.cost,
        status: "completed", source: "staff", notes: TAG, created_by: refs.admin.id,
        confirmed_at: new Date(startsAt.getTime() - DAY_MS), completed_at: endsAt,
        created_at: new Date(startsAt.getTime() - 2 * DAY_MS), updated_at: endsAt,
      });
      participants.push({
        id: demoId(`pt-participant:${id}`), appointment_id: id, customer_id: member.id, status: "completed",
        credits_charged: type.cost, checked_in_at: startsAt, created_at: new Date(startsAt.getTime() - 2 * DAY_MS), updated_at: endsAt,
      });
    }
  }
  const n = await insertMany(c, "gym.pt_appointments",
    ["id", "coach_id", "class_type_id", "branch_id", "starts_at", "ends_at", "capacity", "credit_cost", "status",
      "source", "notes", "created_by", "confirmed_at", "completed_at", "created_at", "updated_at"], appointments);
  await insertMany(c, "gym.pt_participants",
    ["id", "appointment_id", "customer_id", "status", "credits_charged", "checked_in_at", "created_at", "updated_at"], participants);
  return n;
}

// ── Jurnal bulanan (laba rugi) ──────────────────────────────────────────────
const ACCOUNTS = {
  bank: "1102001", inventory: "1301001", gymRevenue: "4102001", foodRevenue: "4101001", bevRevenue: "4101002",
  foodCogs: "5101001", bevCogs: "5201001", salaries: "6101002", rent: "6401001", marketing: "6301003",
  software: "6401006", bankCharges: "6401011",
};

async function seedJournals(c, refs) {
  const codes = Object.values(ACCOUNTS);
  const found = (await c.query(
    `SELECT code, id FROM accounting.chart_of_accounts
      WHERE code = ANY($1) AND is_postable AND is_active AND deleted_at IS NULL AND (company_id IS NULL OR company_id = $2)`,
    [codes, refs.company.id])).rows;
  const account = Object.fromEntries(found.map((a) => [a.code, a.id]));
  const missing = codes.filter((code) => !account[code]);
  if (missing.length) {
    console.warn(`Jurnal dilewati: akun ${missing.join(", ")} tidak ada di chart of accounts.`);
    return 0;
  }

  // Pendapatan jurnal mengikuti penjualan operasional bulan itu.
  const from = new Date(T.start), to = new Date(dayStart(T.days));
  const revenue = (await c.query(
    `SELECT month, sum(gym)::float8 AS gym, sum(pos)::float8 AS pos FROM (
       SELECT to_char(paid_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS month, total_idr AS gym, 0 AS pos
         FROM gym.credit_purchases
        WHERE status = 'paid' AND paid_at >= $1 AND paid_at < $2
          AND branch_id IN (SELECT id FROM configuration.branches WHERE company_id = $3)
       UNION ALL
       SELECT to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM'), 0, total_amount
         FROM pos.pos_orders
        WHERE status <> 'cancelled' AND voided_at IS NULL AND created_at >= $1 AND created_at < $2 AND company_id = $3
     ) x GROUP BY 1 ORDER BY 1`, [from, to, refs.company.id])).rows;

  const today = dayKey(T.days - 1);
  let posted = 0;
  for (const m of revenue) {
    const [year, month] = m.month.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const current = today.startsWith(m.month);
    const entryDate = current && today < `${m.month}-25` ? today : `${m.month}-25`;
    const share = current ? Number(today.slice(8)) / daysInMonth : 1;
    const period = (await c.query(
      `SELECT id FROM accounting.fiscal_periods WHERE start_date <= $1::date AND end_date >= $1::date ORDER BY start_date DESC LIMIT 1`,
      [entryDate])).rows[0];
    if (!period) continue;

    const food = Math.round(m.pos * 0.6), bev = Math.round(m.pos) - food, gym = Math.round(m.gym);
    const total = food + bev + gym;
    const foodCogs = Math.round(food * 0.33), bevCogs = Math.round(bev * 0.28);
    const opex = [
      [ACCOUNTS.salaries, Math.round(48_000_000 * share + total * 0.12)],
      [ACCOUNTS.rent, Math.round(28_000_000 * share)],
      [ACCOUNTS.marketing, Math.round(3_000_000 * share + total * 0.05)],
      [ACCOUNTS.software, Math.round(3_500_000 * share)],
      [ACCOUNTS.bankCharges, Math.round(total * 0.012)],
    ];
    const entries = [
      ["1", "Pendapatan gym dan F&B", [
        ["DEBIT", ACCOUNTS.bank, total], ["CREDIT", ACCOUNTS.gymRevenue, gym],
        ["CREDIT", ACCOUNTS.foodRevenue, food], ["CREDIT", ACCOUNTS.bevRevenue, bev]]],
      ["2", "Harga pokok penjualan F&B", [
        ["DEBIT", ACCOUNTS.foodCogs, foodCogs], ["DEBIT", ACCOUNTS.bevCogs, bevCogs],
        ["CREDIT", ACCOUNTS.inventory, foodCogs + bevCogs]]],
      ["3", "Beban operasional", [
        ...opex.map(([code, amount]) => ["DEBIT", code, amount]),
        ["CREDIT", ACCOUNTS.bank, opex.reduce((s, [, amount]) => s + amount, 0)]]],
    ];
    for (const [no, label, lines] of entries) {
      const id = demoId(`journal:${m.month}:${no}`);
      await c.query(
        `INSERT INTO accounting.journal_entries
           (id, company_id, entry_no, entry_date, description, fiscal_period_id, status, posted_at, posted_by,
            created_by, entry_type, source_module)
         VALUES ($1, $2, $3, $4, $5, $6, 'POSTED', now(), $7, $7, 'MANUAL', $8)
         ON CONFLICT (id) DO UPDATE SET entry_date = EXCLUDED.entry_date, fiscal_period_id = EXCLUDED.fiscal_period_id,
           updated_at = now()`,
        [id, refs.company.id, `INVDEMO-${m.month.replace("-", "")}-${no}`, entryDate, `${label} ${m.month} (demo investor)`,
          period.id, refs.admin.id, JOURNAL_SOURCE]);
      // Bulan berjalan dihitung ulang di setiap run, jadi baris jurnalnya diganti.
      await c.query(`DELETE FROM accounting.journal_entry_lines WHERE entry_id = $1`, [id]);
      await insertMany(c, "accounting.journal_entry_lines", ["entry_id", "account_id", "entry_side", "amount", "sort_order"],
        lines.filter(([, , amount]) => amount > 0).map(([side, code, amount], i) => ({
          entry_id: id, account_id: account[code], entry_side: side, amount, sort_order: i + 1,
        })), "");
      posted++;
    }
  }
  return posted;
}

// ── Update progres ──────────────────────────────────────────────────────────
const UPDATES = [
  [75, "Cabang Canggu resmi beroperasi",
    "Cabang Canggu sudah buka penuh sejak awal bulan. Jadwal kelas berjalan tujuh hari seminggu dan shake bar melayani member sejak hari pertama.\n\nFokus tiga bulan ke depan: mengisi kelas pagi, yang saat ini paling longgar, dan menambah satu coach tetap."],
  [48, "Ringkasan kuartal: pendapatan dan member",
    "Pendapatan gabungan paket gym dan F&B naik setiap bulan sepanjang kuartal. Penjualan pass bulanan tumbuh lebih cepat dari paket kredit, sehingga pendapatan berulang makin besar porsinya.\n\nAngka per bulan ada di halaman Laporan Kinerja."],
  [30, "Personal training: tambah dua coach",
    "Permintaan sesi personal training melebihi slot yang tersedia di Bandung dan Dago. Dua coach baru mulai bertugas bulan ini, sehingga slot sore dan akhir pekan bertambah.\n\nPaket PT 10 Sesi tetap menjadi paket PT yang paling banyak dibeli."],
  [12, "Perbaikan retensi member",
    "Program pengingat untuk member yang tidak datang dua minggu sudah berjalan sebulan. Member yang kembali berlatih setelah diingatkan bertambah.\n\nLangkah berikutnya: penawaran perpanjangan otomatis untuk pass yang akan habis."],
  [3, "Rencana awal tahun",
    "Tiga prioritas awal tahun depan:\n\n1. Renovasi area strength di Bandung, selesai dalam enam minggu tanpa menutup cabang.\n2. Menu baru shake bar di semua cabang.\n3. Kelas persiapan lomba untuk musim race berikutnya.\n\nAnggaran renovasi sudah masuk proyeksi arus kas."],
];

async function seedUpdates(c, refs) {
  const rows = UPDATES.map(([daysAgo, title, body], i) => {
    const when = at(Math.max(0, T.days - 1 - daysAgo), 10);
    return {
      id: demoId(`update:${i}`), title, body, status: "published", published_at: when, created_by: refs.admin.id,
      created_by_name: refs.admin.full_name, created_at: when, updated_at: when,
    };
  });
  return insertMany(c, "investor.updates",
    ["id", "title", "body", "status", "published_at", "created_by", "created_by_name", "created_at", "updated_at"], rows);
}

// ── Akun investor ───────────────────────────────────────────────────────────
async function seedInvestorUser(c) {
  const role = (await c.query(`SELECT id FROM iam.roles WHERE code = 'investor' AND is_active = true`)).rows[0];
  if (!role) {
    console.warn("Akun investor dilewati: role investor belum ada (jalankan migrasi investor_portal).");
    return "dilewati";
  }
  let userId = (await c.query(`SELECT id FROM auth.users WHERE lower(email) = lower($1)`, [INVESTOR_EMAIL])).rows[0]?.id;
  const created = !userId;
  if (created) {
    // Password hanya dibuat saat akun baru, supaya run berikutnya tidak menggantinya.
    const hash = await bcrypt.hash(seedPassword("INVESTOR_DEMO_PASSWORD"), 10);
    userId = (await c.query(
      `INSERT INTO auth.users (email, password_hash, email_verified_at, raw_user_meta_data, raw_app_meta_data)
       VALUES ($1, $2, now(), $3::jsonb, $4::jsonb) RETURNING id`,
      [INVESTOR_EMAIL, hash, JSON.stringify({ role: "investor", full_name: INVESTOR_NAME }), JSON.stringify({ role: "investor" })])).rows[0].id;
    await c.query(
      `INSERT INTO configuration.users (id, full_name, role, email, status) VALUES ($1, $2, 'investor', $3, 'active')
       ON CONFLICT (id) DO NOTHING`, [userId, INVESTOR_NAME, INVESTOR_EMAIL]);
    await c.query(
      `INSERT INTO iam.user_roles (user_id, role_id, is_primary) VALUES ($1, $2, true) ON CONFLICT DO NOTHING`,
      [userId, role.id]);
  }
  return `${INVESTOR_EMAIL} (${created ? "baru" : "sudah ada, tidak diubah"})`;
}

// ── Hapus data demo ─────────────────────────────────────────────────────────
async function removeAll(c) {
  const demoMembers = `(SELECT id FROM pos.pos_customers WHERE notes = '${TAG}' AND phone LIKE '${PHONE_PREFIX}%')`;
  const steps = [
    ["kunjungan", `DELETE FROM gym.access_logs WHERE customer_id IN ${demoMembers}`],
    ["sesi PT", `DELETE FROM gym.pt_appointments WHERE notes = '${TAG}'`],
    ["booking", `DELETE FROM gym.bookings WHERE customer_id IN ${demoMembers}`],
    ["kelas", `DELETE FROM gym.class_sessions WHERE notes = '${TAG}'`],
    ["pengakuan pass", `DELETE FROM gym.pass_revenue_releases WHERE pass_id IN (SELECT id FROM gym.member_passes WHERE customer_id IN ${demoMembers})`],
    ["pass", `DELETE FROM gym.member_passes WHERE customer_id IN ${demoMembers}`],
    ["ledger kredit", `DELETE FROM gym.credit_ledger WHERE customer_id IN ${demoMembers}`],
    ["lot kredit", `DELETE FROM gym.credit_lots WHERE customer_id IN ${demoMembers}`],
    ["penjualan paket", `DELETE FROM gym.credit_purchases WHERE note = '${TAG}' AND customer_id IN ${demoMembers}`],
    ["order POS", `DELETE FROM pos.pos_orders WHERE order_number LIKE '${ORDER_PREFIX}%'`],
    ["jurnal", `DELETE FROM accounting.journal_entries WHERE source_module = '${JOURNAL_SOURCE}'`],
    ["update progres", `DELETE FROM investor.updates WHERE id = ANY($1)`, [UPDATES.map((_, i) => demoId(`update:${i}`))]],
    ["member", `DELETE FROM pos.pos_customers WHERE notes = '${TAG}' AND phone LIKE '${PHONE_PREFIX}%'`],
  ];
  const summary = {};
  for (const [label, sql, params] of steps) summary[label] = (await c.query(sql, params ?? [])).rowCount;
  return summary;
}

// ── Ringkasan per bulan ─────────────────────────────────────────────────────
/** Cetak angka yang akan dibaca portal investor, supaya hasil seeder bisa diperiksa. */
async function printMonths(c, refs) {
  const { rows } = await c.query(
    `WITH months AS (
       SELECT generate_series(date_trunc('month', $1::timestamptz AT TIME ZONE 'Asia/Jakarta'),
                              date_trunc('month', $2::timestamptz AT TIME ZONE 'Asia/Jakarta'), interval '1 month') AS m
     )
     SELECT to_char(m, 'YYYY-MM') AS bulan,
       (SELECT COALESCE(sum(total_idr), 0) FROM gym.credit_purchases
         WHERE status = 'paid' AND date_trunc('month', paid_at AT TIME ZONE 'Asia/Jakarta') = m)::bigint AS gym,
       (SELECT COALESCE(sum(total_amount), 0) FROM pos.pos_orders
         WHERE status <> 'cancelled' AND voided_at IS NULL
           AND date_trunc('month', created_at AT TIME ZONE 'Asia/Jakarta') = m)::bigint AS pos,
       (SELECT count(*) FROM pos.pos_customers
         WHERE date_trunc('month', created_at AT TIME ZONE 'Asia/Jakarta') = m)::int AS member_baru,
       (SELECT count(DISTINCT customer_id) FROM gym.access_logs
         WHERE decision = 'allowed' AND date_trunc('month', created_at AT TIME ZONE 'Asia/Jakarta') = m)::int AS member_aktif,
       (SELECT count(*) FROM gym.pt_appointments
         WHERE status = 'completed' AND date_trunc('month', starts_at AT TIME ZONE 'Asia/Jakarta') = m)::int AS pt,
       (SELECT COALESCE(sum(CASE WHEN t.code IN ('REVENUE', 'OTHER_INCOME') THEN (CASE l.entry_side WHEN 'CREDIT' THEN l.amount ELSE -l.amount END)
                                 WHEN t.code IN ('COGS', 'EXPENSE', 'OTHER_EXPENSE') THEN (CASE l.entry_side WHEN 'DEBIT' THEN -l.amount ELSE l.amount END)
                                 ELSE 0 END), 0)
          FROM accounting.journal_entries e
          JOIN accounting.journal_entry_lines l ON l.entry_id = e.id
          JOIN accounting.chart_of_accounts a ON a.id = l.account_id
          JOIN accounting.account_types t ON t.id = a.account_type_id
         WHERE e.status = 'POSTED' AND e.deleted_at IS NULL AND e.company_id = $3
           AND date_trunc('month', e.entry_date) = m)::bigint AS laba_bersih
     FROM months ORDER BY 1`, [new Date(T.start), NOW, refs.company.id]);
  console.log("\nPer bulan (semua data, termasuk yang sudah ada sebelumnya):");
  console.table(rows);
}

// ── Main ────────────────────────────────────────────────────────────────────
async function seedAll(c) {
  const refs = await loadRefs(c);
  console.log(`Perusahaan ${refs.company.name}, cabang ${refs.branches.map((b) => b.name).join(", ")}`);
  console.log(`Rentang ${dayKey(0)} sampai ${dayKey(T.days - 1)} (${T.days} hari)`);
  const members = buildMembers(refs.branches);
  const summary = {};
  summary.member = await insertMany(c, "pos.pos_customers",
    ["id", "phone", "name", "gender", "city", "notes", "member_type", "created_at", "updated_at"],
    members.map((m) => ({
      id: m.id, phone: m.phone, name: m.name, gender: m.gender, city: m.city, notes: TAG, member_type: "registered",
      created_at: m.createdAt, updated_at: m.createdAt,
    })));
  const sales = await seedPurchases(c, refs, members);
  summary["penjualan paket"] = sales.purchases;
  summary["lot kredit"] = sales.lots ?? 0;
  summary.pass = sales.passes ?? 0;
  summary["order POS"] = await seedPosOrders(c, refs);
  summary.kunjungan = await seedVisits(c, members);
  const classes = await seedClasses(c, refs, members);
  summary.kelas = classes.sessions;
  summary.booking = classes.bookings;
  summary["sesi PT"] = await seedPt(c, refs, members);
  summary.jurnal = await seedJournals(c, refs);
  summary["update progres"] = await seedUpdates(c, refs);
  summary["akun investor"] = await seedInvestorUser(c);
  await printMonths(c, refs);
  return summary;
}

async function main() {
  loadEnv();
  const url = process.env.MIGRATE_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) {
    console.error("ERROR: Set MIGRATE_DATABASE_URL / DATABASE_URL di .env / .env.local");
    process.exit(1);
  }
  try {
    assertLocalTarget(url, "MIGRATE_DATABASE_URL");
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  const c = new Client({ connectionString: url, ssl: sslForUrl(url) });
  await c.connect();
  try {
    await c.query("BEGIN");
    const summary = REMOVE ? await removeAll(c) : await seedAll(c);
    console.log(`\n${REMOVE ? "Dihapus" : "Ditambahkan"}:`);
    for (const [label, value] of Object.entries(summary)) console.log(`  ${label.padEnd(16)} ${value}`);
    if (DRY_RUN) {
      await c.query("ROLLBACK");
      console.log("\nDry run: semua perubahan dibatalkan (ROLLBACK).");
    } else {
      await c.query("COMMIT");
      console.log("\nSelesai.");
    }
  } catch (err) {
    await c.query("ROLLBACK").catch(() => {});
    console.error("Gagal:", err.message);
    process.exitCode = 1;
  } finally {
    await c.end();
  }
}

main();
