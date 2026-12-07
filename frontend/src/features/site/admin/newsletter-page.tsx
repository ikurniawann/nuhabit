"use client";

import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, MailCheck, MailX, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableNote } from "@/features/crm/engagement/components/shared";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { Subscriber, SubscriberStatus } from "../types";
import { siteAdminApi } from "./api";

const SELECT = "h-10 rounded-full border border-border bg-card px-4 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-forest/40";

const STATUS_LABEL: Record<SubscriberStatus, string> = { subscribed: "Berlangganan", unsubscribed: "Berhenti" };

/** Where the sign-up came from: the UTM source, else the page path. */
export function subscriberOrigin(s: Pick<Subscriber, "source" | "utm_source" | "utm_medium" | "utm_campaign">): string {
  if (s.utm_source) return [s.utm_source, s.utm_medium, s.utm_campaign].filter(Boolean).join(" / ");
  if (!s.source) return "-";
  try {
    return new URL(s.source).pathname;
  } catch {
    return s.source;
  }
}

/** Situs → Newsletter: who signed up in the footer form, with search, CSV export and unsubscribe. */
export function NewsletterPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<SubscriberStatus | "">("");
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<Subscriber | null>(null);
  const q = useDebouncedValue(search, 300);
  const query = { q, status, page };

  const list = useQuery({
    queryKey: ["site", "newsletter", query],
    queryFn: () => siteAdminApi.subscribers(query),
    placeholderData: keepPreviousData,
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["site", "newsletter"] });

  const toggle = useMutation({
    mutationFn: (s: Subscriber) => siteAdminApi.setSubscriberStatus(s.id, s.status === "subscribed" ? "unsubscribed" : "subscribed"),
    onSuccess: (s) => {
      toast.success(s.status === "subscribed" ? "Berlangganan lagi" : "Berhenti berlangganan", { description: s.email });
      refresh();
    },
    onError: (error) => toast.error("Status gagal diubah", { description: error.message }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => siteAdminApi.deleteSubscriber(id),
    onSuccess: () => {
      toast.success("Data pelanggan dihapus");
      setDeleting(null);
      refresh();
    },
    onError: (error) => toast.error("Gagal menghapus", { description: error.message }),
  });

  const data = list.data;
  const rows = data?.items ?? [];
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div className="space-y-4">
      <PageHeader
        kicker="Situs"
        title="Newsletter"
        description="Email yang mendaftar lewat form di footer situs. Belum ada email yang dikirim dari sini: unduh CSV untuk dipakai di layanan pengirim email."
        actions={
          <Button asChild variant="outline">
            <a href={siteAdminApi.subscriberExportUrl({ q, status })} download>
              <Download /> Unduh CSV
            </a>
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        <StatCard label="Berlangganan" value={formatNumber(data?.counts.subscribed ?? 0)} icon={<MailCheck />} tone="ink" />
        <StatCard label="Berhenti berlangganan" value={formatNumber(data?.counts.unsubscribed ?? 0)} icon={<MailX />} />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Cari email</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari email"
            className="pl-10"
          />
        </label>
        <label>
          <span className="sr-only">Status</span>
          <select
            className={SELECT}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as SubscriberStatus | "");
              setPage(1);
            }}
          >
            <option value="">Semua status</option>
            <option value="subscribed">Berlangganan</option>
            <option value="unsubscribed">Berhenti</option>
          </select>
        </label>
      </div>

      <Card className="py-0">
        {list.isLoading ? (
          <TableNote>Memuat pelanggan…</TableNote>
        ) : list.error ? (
          <TableNote tone="danger">{list.error.message}</TableNote>
        ) : rows.length === 0 ? (
          <TableNote>{q || status ? "Tidak ada email yang cocok." : "Belum ada yang berlangganan."}</TableNote>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead className="hidden md:table-cell">Sumber</TableHead>
                <TableHead className="hidden sm:table-cell">Mendaftar</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="max-w-[18rem] truncate font-medium">{s.email}</TableCell>
                  <TableCell className="hidden max-w-[16rem] truncate text-muted-foreground md:table-cell">{subscriberOrigin(s)}</TableCell>
                  <TableCell className="hidden sm:table-cell">{formatDateTime(s.consent_at)}</TableCell>
                  <TableCell>
                    <Badge variant={s.status === "subscribed" ? "success" : "muted"}>{STATUS_LABEL[s.status]}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" disabled={toggle.isPending} onClick={() => toggle.mutate(s)}>
                        {s.status === "subscribed" ? "Hentikan" : "Aktifkan lagi"}
                      </Button>
                      <Button variant="ghost" size="sm" className="text-danger" onClick={() => setDeleting(s)}>
                        Hapus
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {data && data.total > data.limit ? (
        <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>
            Halaman {page} dari {pages} · {formatNumber(data.total)} email
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Sebelumnya
            </Button>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              Berikutnya
            </Button>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus data pelanggan?"
        description={
          deleting
            ? `${deleting.email} dan catatan persetujuannya dihapus permanen. Pakai ini untuk permintaan hapus data; untuk berhenti berlangganan biasa, pilih Hentikan.`
            : undefined
        }
        confirmLabel="Hapus"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </div>
  );
}
