"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/ui/page-header";
import { Field } from "@/features/crm/engagement/components/shared";
import { ReportTable } from "@/features/gym/reports/components/report-table";
import { SELECT } from "@/features/gym/shared";
import { INVESTOR_KEYS, investorApi } from "../api";
import { csvFilename, monthColumns, monthLabel, percent } from "../format";
import { MemberGrowthChart, MonthlyPnlChart } from "./charts";
import { LanguageSwitch, useText } from "./language";
import { BranchFilter, QueryState, useBranches } from "./shared";

const SPANS = [6, 12, 24] as const;

/** Investor → Laporan Kinerja: tabel dan grafik bulanan, unduh CSV. */
export function InvestorPerformancePage() {
  const [branchId, setBranchId] = useState("");
  const [months, setMonths] = useState<number>(12);
  const branches = useBranches();
  const report = useQuery({
    queryKey: INVESTOR_KEYS.performance(branchId, months),
    queryFn: () => investorApi.performance(branchId, months),
    placeholderData: keepPreviousData,
  });
  const d = report.data;
  const { lang, t, f } = useText();
  const p = t.performance;
  const columns = useMemo(
    () => monthColumns(f.money, (ratio) => (ratio === null ? "-" : `${f.number(percent(ratio), 1)}%`), lang),
    [f, lang]
  );

  return (
    <div className="space-y-4" lang={lang}>
      <PageHeader
        kicker={t.kicker}
        title={p.title}
        description={d ? p.description(monthLabel(d.months[0]?.month ?? d.from.slice(0, 7), lang), monthLabel(d.to.slice(0, 7), lang)) : p.loading}
        actions={<LanguageSwitch />}
      />
      <BranchFilter value={branchId} onChange={setBranchId} branches={branches.data}>
        <Field label={p.range}>
          <select className={SELECT} value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {SPANS.map((n) => (
              <option key={n} value={n}>
                {p.lastMonths(n)}
              </option>
            ))}
          </select>
        </Field>
      </BranchFilter>
      <QueryState loading={report.isPending} error={report.error} />
      {d && (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <MonthlyPnlChart months={d.months} />
            <MemberGrowthChart months={d.months} />
          </div>
          <ReportTable
            title={p.tableTitle}
            description={p.tableDescription}
            empty={p.empty}
            rows={d.months}
            columns={columns}
            rowKey={(r) => r.month}
            csvName={p.csvName}
            filename={csvFilename(p.csvName, d.from, d.to)}
            period={{ from: d.from, to: d.to }}
          />
        </>
      )}
    </div>
  );
}
