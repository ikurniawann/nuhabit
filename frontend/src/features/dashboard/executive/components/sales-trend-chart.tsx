"use client";

import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AXIS, tooltipStyle } from "@/features/investor/components/shared";
import { formatDate, formatNumber, formatRupiahCompact } from "@/lib/format";
import type { TrendPoint } from "../types";

const DAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const PREVIOUS = "var(--color-chart-muted)";
const CURRENT = "var(--color-forest)";

/** "Jum 18" dari "2031-03-18"; tanggal kalender, tanpa pergeseran zona. */
function dayTick(tanggal: string): string {
  const [year, month, day] = tanggal.split("-").map(Number);
  return `${DAY_SHORT[new Date(year, month - 1, day).getDay()]} ${day}`;
}

function LegendDot({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}

/**
 * Omzet harian 14 hari: 7 hari terakhir berwarna brand, 7 hari sebelumnya
 * abu, dengan garis rata-rata. Gaya sumbu dan tooltip sama dengan grafik investor.
 */
export function SalesTrendChart({ points }: { points: TrendPoint[] }) {
  const total = points.reduce((sum, p) => sum + p.omzet, 0);
  const average = points.length ? total / points.length : 0;
  const today = points[points.length - 1];
  const currentFrom = Math.max(0, points.length - 7);
  const orders = Object.fromEntries(points.map((p) => [p.tanggal, p.pesanan]));
  const summary = `Grafik batang omzet ${points.length} hari terakhir, total ${formatRupiahCompact(total)}, rata-rata ${formatRupiahCompact(average)} per hari, hari ini ${formatRupiahCompact(today?.omzet ?? 0)}.`;

  return (
    <div>
      <figure role="img" aria-label={summary} className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 16, right: 8, left: 8, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="var(--color-border)" />
            <XAxis dataKey="tanggal" tickFormatter={dayTick} tick={AXIS} tickLine={false} axisLine={false} interval={0} minTickGap={0} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => formatRupiahCompact(Number(v))} width={76} />
            <Tooltip
              {...tooltipStyle}
              labelFormatter={(tanggal) => formatDate(String(tanggal))}
              formatter={(value, _name, item) => [
                `${formatRupiahCompact(Number(value))} · ${formatNumber(orders[item.payload.tanggal] ?? 0)} pesanan`,
                "Omzet",
              ]}
            />
            {average > 0 && <ReferenceLine y={average} stroke="var(--color-muted-foreground)" strokeDasharray="4 4" />}
            <Bar dataKey="omzet" name="Omzet" radius={[4, 4, 0, 0]} maxBarSize={44}>
              {points.map((p, i) => (
                <Cell key={p.tanggal} fill={i >= currentFrom ? CURRENT : PREVIOUS} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </figure>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <LegendDot color={CURRENT}>7 hari terakhir</LegendDot>
        <LegendDot color={PREVIOUS}>7 hari sebelumnya</LegendDot>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="w-4 border-t border-dashed border-muted-foreground" />
          Rata-rata {formatRupiahCompact(average)} per hari
        </span>
      </div>
    </div>
  );
}
