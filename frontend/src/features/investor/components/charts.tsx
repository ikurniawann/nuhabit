"use client";

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import { STREAMS, type DayRevenue, type MonthRow } from "../api";
import { branchSeries, monthLabel, streamSeries } from "../format";
import { useText } from "./language";
import { AXIS, ChartCard, SERIES, tooltipStyle } from "./shared";

/** Teks grafik dalam bahasa aktif, dengan pemformat sumbu dan tooltip. */
function useChartText() {
  const { lang, t, f } = useText();
  return {
    lang,
    t,
    f,
    c: t.charts,
    shortDay: (day: string) => f.date(day).replace(/ \d{4}$/, ""),
    money: (v: unknown) => f.moneyCompact(Number(v)),
  };
}

const legend = (
  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} formatter={(value) => <span className="text-foreground">{value}</span>} />
);

/** Pendapatan harian ditumpuk per stream. */
export function StreamChart({ daily }: { daily: DayRevenue[] }) {
  const { t, f, c, shortDay, money } = useChartText();
  const data = streamSeries(daily);
  const total = data.reduce((n, d) => n + d.total, 0);
  return (
    <ChartCard title={c.dailyByStream} summary={c.dailyByStreamSummary(f.moneyCompact(total))}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barCategoryGap={1}>
        <CartesianGrid vertical={false} stroke="var(--color-border)" />
        <XAxis dataKey="day" tickFormatter={shortDay} tick={AXIS} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={money} width={76} />
        <Tooltip {...tooltipStyle} labelFormatter={(d) => f.date(String(d))} formatter={(v, name) => [money(v), name]} />
        {legend}
        {STREAMS.map((s, i) => (
          <Bar key={s} dataKey={s} name={t.streams[s]} stackId="a" fill={SERIES[i]} radius={i === STREAMS.length - 1 ? [3, 3, 0, 0] : 0} />
        ))}
      </BarChart>
    </ChartCard>
  );
}

/** Pendapatan harian ditumpuk per cabang. */
export function BranchChart({ daily, names }: { daily: DayRevenue[]; names: Record<string, string> }) {
  const { t, f, c, shortDay, money } = useChartText();
  const { keys, points } = branchSeries(daily, names, t.noBranch);
  return (
    <ChartCard title={c.dailyByBranch} summary={c.dailyByBranchSummary(keys.join(", ") || c.noData)}>
      <BarChart data={points} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barCategoryGap={1}>
        <CartesianGrid vertical={false} stroke="var(--color-border)" />
        <XAxis dataKey="day" tickFormatter={shortDay} tick={AXIS} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={money} width={76} />
        <Tooltip {...tooltipStyle} labelFormatter={(d) => f.date(String(d))} formatter={(v, name) => [money(v), name]} />
        {legend}
        {keys.map((k, i) => (
          <Bar key={k} dataKey={k} stackId="a" fill={SERIES[i % SERIES.length]} radius={i === keys.length - 1 ? [3, 3, 0, 0] : 0} />
        ))}
      </BarChart>
    </ChartCard>
  );
}

/** Pendapatan, beban operasional dan laba operasional per bulan (buku). */
export function MonthlyPnlChart({ months }: { months: MonthRow[] }) {
  const data = months.map((m) => ({
    month: m.month,
    pendapatan: m.revenue.total,
    beban: m.accounting ? m.accounting.cogs + m.accounting.expenses : 0,
    laba: m.accounting ? m.accounting.operating_income : 0,
  }));
  const { lang, c, money } = useChartText();
  const month = (m: unknown) => monthLabel(String(m), lang);
  return (
    <ChartCard title={c.pnl} summary={c.pnlSummary(months.length)}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barCategoryGap={6}>
        <CartesianGrid vertical={false} stroke="var(--color-border)" />
        <XAxis dataKey="month" tickFormatter={month} tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={money} width={76} />
        <Tooltip {...tooltipStyle} labelFormatter={month} formatter={(v, name) => [money(v), name]} />
        {legend}
        <Bar dataKey="pendapatan" name={c.revenue} fill={SERIES[0]} radius={[3, 3, 0, 0]} />
        <Bar dataKey="beban" name={c.costs} fill={SERIES[2]} radius={[3, 3, 0, 0]} />
        <Bar dataKey="laba" name={c.operatingIncome} fill={SERIES[1]} radius={[3, 3, 0, 0]} />
      </BarChart>
    </ChartCard>
  );
}

/** Member aktif dan member baru per bulan. */
export function MemberGrowthChart({ months }: { months: MonthRow[] }) {
  const data = months.map((m) => ({ month: m.month, aktif: m.members.active, baru: m.members.new }));
  const last = months[months.length - 1];
  const { lang, f, c } = useChartText();
  const month = (m: unknown) => monthLabel(String(m), lang);
  return (
    <ChartCard title={c.memberGrowth} summary={c.memberGrowthSummary(months.length, f.number(last?.members.active ?? 0), f.number(last?.members.new ?? 0))}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--color-border)" />
        <XAxis dataKey="month" tickFormatter={month} tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip {...tooltipStyle} labelFormatter={month} formatter={(v, name) => [f.number(Number(v)), name]} />
        {legend}
        <Line type="monotone" dataKey="aktif" name={c.activeMembers} stroke={SERIES[0]} strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="baru" name={c.newMembers} stroke={SERIES[2]} strokeWidth={2} dot={false} />
      </LineChart>
    </ChartCard>
  );
}
