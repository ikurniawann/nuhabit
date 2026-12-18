"use client";

import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, CalendarCheck, Coins, Dumbbell, Gauge, PiggyBank, UserMinus, UserPlus, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { INVESTOR_KEYS, investorApi, STREAMS, type Compared } from "../api";
import type { Formatters, Lang } from "../i18n";
import { changeLabel, percent } from "../format";
import { BranchChart, StreamChart } from "./charts";
import { LanguageSwitch, useText } from "./language";
import { BranchFilter, QueryState, useBranches } from "./shared";

/** Petunjuk tile: nilai periode sebelumnya dan perubahannya. */
function versus(c: Compared, label: string, f: Formatters, lang: Lang, money = true): string {
  const prev = money ? f.moneyCompact(c.previous) : f.number(c.previous);
  const change = changeLabel(c.change, lang);
  return change ? `${change} vs ${label} (${prev})` : `${label}: ${prev}`;
}

/** Investor → Ringkasan: KPI hari ini, bulan dan tahun berjalan, 90 hari pendapatan per stream dan cabang. */
export function InvestorOverviewPage() {
  const [branchId, setBranchId] = useState("");
  const branches = useBranches();
  const overview = useQuery({
    queryKey: INVESTOR_KEYS.overview(branchId),
    queryFn: () => investorApi.overview(branchId),
    placeholderData: keepPreviousData,
  });
  const d = overview.data;
  const names = Object.fromEntries((branches.data ?? []).map((b) => [b.id, b.name]));
  const { lang, t, f } = useText();
  const o = t.overview;
  const rate = (ratio: number) => f.number(percent(ratio), 1);

  return (
    <div className="space-y-4" lang={lang}>
      <PageHeader
        kicker={t.kicker}
        title={o.title}
        description={d ? o.description(f.date(d.today)) : o.loading}
        actions={<LanguageSwitch />}
      />
      <BranchFilter value={branchId} onChange={setBranchId} branches={branches.data} />
      <QueryState loading={overview.isPending} error={overview.error} />
      {d && (
        <>
          <section aria-label={o.revenueSection} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard label={o.revenueToday} value={f.moneyCompact(d.revenue.today.value)} hint={versus(d.revenue.today, o.yesterday, f, lang)} icon={<Banknote />} tone="success" />
            <StatCard label={o.monthToDate} value={f.moneyCompact(d.revenue.mtd.value)} hint={versus(d.revenue.mtd, o.lastMonth, f, lang)} icon={<Banknote />} tone="success" />
            <StatCard label={o.yearToDate} value={f.moneyCompact(d.revenue.ytd.value)} hint={versus(d.revenue.ytd, o.lastYear, f, lang)} icon={<Banknote />} tone="success" />
          </section>
          <section aria-label={o.membersSection} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={o.activeMembers} value={f.number(d.members.active)} hint={o.previousPeriod(f.number(d.members.previous_active))} icon={<Users />} />
            <StatCard label={o.newMembers} value={f.number(d.members.new.value)} hint={versus(d.members.new, o.lastMonth, f, lang, false)} icon={<UserPlus />} />
            <StatCard label={o.churn} value={`${rate(d.members.churn_rate)}%`} hint={o.churnHint(f.number(d.members.churned))} icon={<UserMinus />} tone="warning" />
            <StatCard label={o.classCheckins} value={f.number(d.classes.checked_in)} hint={o.classHint(f.number(d.classes.sessions), rate(d.classes.no_show_rate))} icon={<CalendarCheck />} />
            <StatCard label={o.avgFill} value={`${rate(d.classes.avg_fill)}%`} hint={o.avgFillHint} icon={<Gauge />} />
            <StatCard label={o.ptSessions} value={f.number(d.pt_sessions.value)} hint={versus(d.pt_sessions, o.lastMonth, f, lang, false)} icon={<Dumbbell />} />
            <StatCard label={o.arkCoin} value={f.moneyCompact(d.ark_coin_outstanding)} hint={o.arkCoinHint} icon={<Coins />} tone="info" />
            <StatCard
              label={o.deferred}
              value={f.moneyCompact(d.deferred_revenue.total)}
              hint={o.deferredHint(f.moneyCompact(d.deferred_revenue.credits), f.moneyCompact(d.deferred_revenue.passes))}
              icon={<PiggyBank />}
              tone="info"
            />
          </section>

          <Card className="p-4">
            <h3 className="text-sm font-semibold">{o.monthByStream}</h3>
            <dl className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {STREAMS.map((s) => (
                <div key={s}>
                  <dt className="text-xs text-muted-foreground">{t.streams[s]}</dt>
                  <dd className="text-base font-semibold tabular-nums">{f.money(d.revenue.mtd_streams[s] ?? 0)}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Tabs defaultValue="stream" className="w-full flex-col">
            <TabsList variant="line">
              <TabsTrigger value="stream">{o.tabStream}</TabsTrigger>
              <TabsTrigger value="cabang">{o.tabBranch}</TabsTrigger>
            </TabsList>
            <TabsContent value="stream">
              <StreamChart daily={d.daily} />
            </TabsContent>
            <TabsContent value="cabang">
              <BranchChart daily={d.daily} names={names} />
            </TabsContent>
          </Tabs>

          <DigestCard />
        </>
      )}
    </div>
  );
}

/** Kirim ringkasan harian: setelan email per investor. */
function DigestCard() {
  const client = useQueryClient();
  const digest = useQuery({ queryKey: INVESTOR_KEYS.digest, queryFn: investorApi.digest });
  const toggle = useMutation({
    mutationFn: investorApi.setDigest,
    onSuccess: (data) => client.setQueryData(INVESTOR_KEYS.digest, data),
  });
  const enabled = toggle.variables ?? digest.data?.enabled ?? false;
  const { t } = useText();
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <h3 className="text-sm font-semibold" id="digest-label">
          {t.overview.digestTitle}
        </h3>
        <p className="text-xs text-muted-foreground">{t.overview.digestDescription}</p>
        {toggle.error && <p className="mt-1 text-xs text-danger">{toggle.error.message}</p>}
      </div>
      <Switch aria-labelledby="digest-label" checked={enabled} disabled={digest.isPending || toggle.isPending} onCheckedChange={(on) => toggle.mutate(on)} />
    </Card>
  );
}
