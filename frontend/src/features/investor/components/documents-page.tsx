"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableNote } from "@/features/crm/engagement/components/shared";
import { INVESTOR_KEYS, investorApi } from "../api";
import { fileSize } from "../format";
import { LanguageSwitch, useText } from "./language";
import { QueryState } from "./shared";

/** Investor → Dokumen: lampiran dari update yang diterbitkan, terbaru di atas. */
export function InvestorDocumentsPage() {
  const docs = useQuery({ queryKey: INVESTOR_KEYS.documents, queryFn: investorApi.documents });
  const rows = docs.data ?? [];
  const { lang, t, f } = useText();
  const x = t.documents;
  return (
    <div className="space-y-4" lang={lang}>
      <PageHeader kicker={t.kicker} title={x.title} description={x.description} actions={<LanguageSwitch />} />
      <Card className="py-0">
        <QueryState loading={docs.isPending} error={docs.error} />
        {docs.data && rows.length === 0 && <TableNote>{x.empty}</TableNote>}
        {rows.length > 0 && (
          <Table aria-label={x.tableLabel}>
            <TableHeader>
              <TableRow>
                <TableHead>{x.file}</TableHead>
                <TableHead>{x.update}</TableHead>
                <TableHead>{x.published}</TableHead>
                <TableHead className="text-right">{x.size}</TableHead>
                <TableHead className="sr-only">{x.download}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell>{d.update_title}</TableCell>
                  <TableCell>{f.date(d.published_at)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fileSize(d.size_bytes, lang)}</TableCell>
                  <TableCell className="text-right">
                    <a
                      href={d.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={x.downloadNamed(d.name)}
                      className="inline-flex items-center gap-1 text-sm font-medium text-forest hover:underline"
                    >
                      <Download className="size-4" aria-hidden />
                      {x.download}
                    </a>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
