"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, Plus } from "lucide-react";
import { toast } from "sonner";
import { useIamAccess } from "@/components/iam/iam-access-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DialogPresence } from "@/components/ui/dialog-presence";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableNote } from "@/features/crm/engagement/components/shared";
import { SELECT } from "@/features/gym/shared";
import { formatDate, formatNumber, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { COACHING_KEYS, coachingApi, ORDER_BADGE, type PackageOrder, type PackageOrderStatus } from "../api";
import { CancelOrderDialog, MoveOrderDialog, NewOrderDialog, PayOrderDialog } from "./package-order-dialogs";

type Dialogs = { kind: "new" } | { kind: "pay" | "cancel" | "move"; order: PackageOrder };

/** Pengajuan paket PT: persetujuan member dan trainer, pelunasan, dan pindah trainer. */
export function PackageOrdersPanel() {
  const { can } = useIamAccess();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<PackageOrderStatus | "">("");
  const [dialog, setDialog] = useState<Dialogs | null>(null);
  const orders = useQuery({ queryKey: COACHING_KEYS.packageOrders, queryFn: coachingApi.packageOrders });
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: COACHING_KEYS.packageOrders });
    setDialog(null);
  };
  const approve = useMutation({
    mutationFn: coachingApi.approveOrder,
    onSuccess: () => {
      toast.success("Paket disetujui", { description: "Member diberi tahu bahwa paketnya siap dibayar." });
      refresh();
    },
    onError: (error) => toast.error("Persetujuan gagal", { description: error.message }),
  });

  const canSell = can("gym.credits", "create");
  const canCancel = canSell || can("gym.pt", "update");
  const canMove = can("gym.credits", "update");
  const rows = (orders.data ?? []).filter((o) => !status || o.status === status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          className={cn(SELECT, "w-auto min-w-40")}
          value={status}
          onChange={(e) => setStatus(e.target.value as PackageOrderStatus | "")}
          aria-label="Status pengajuan"
        >
          <option value="">Semua status</option>
          {Object.entries(ORDER_BADGE).map(([value, b]) => (
            <option key={value} value={value}>
              {b.label}
            </option>
          ))}
        </select>
        {canSell && (
          <Button className="ml-auto" onClick={() => setDialog({ kind: "new" })}>
            <Plus /> Ajukan paket PT
          </Button>
        )}
      </div>

      <Card className="py-0">
        {orders.isLoading ? (
          <TableNote>Memuat pengajuan paket PT…</TableNote>
        ) : orders.error ? (
          <TableNote tone="danger">{orders.error.message}</TableNote>
        ) : rows.length === 0 ? (
          <TableNote>Belum ada pengajuan paket PT.</TableNote>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Paket</TableHead>
                <TableHead>Persetujuan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>
                    <p className="font-medium">{o.customer_name ?? "Tanpa nama"}</p>
                    <p className="font-mono text-xs text-muted-foreground">{o.customer_phone}</p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{o.package_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {o.coach_name} · {formatNumber(o.sessions)} sesi · {formatRupiah(o.price_idr)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Approval label="Member" done={Boolean(o.member_approved_at)} />
                    <Approval label="Trainer" done={Boolean(o.coach_approved_at)} />
                  </TableCell>
                  <TableCell>
                    <Badge variant={ORDER_BADGE[o.status].variant}>{ORDER_BADGE[o.status].label}</Badge>
                    <p className="mt-1 max-w-[14rem] text-xs whitespace-normal text-muted-foreground">
                      {o.status === "open"
                        ? `Berlaku sampai ${formatDate(o.expires_at)}`
                        : o.status === "paid"
                          ? [o.receipt_number, o.cashier_name && `kasir ${o.cashier_name}`].filter(Boolean).join(" · ")
                          : o.cancel_reason}
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-1">
                      {o.can_approve && (
                        <Button size="sm" disabled={approve.isPending} onClick={() => approve.mutate(o.id)}>
                          Setujui
                        </Button>
                      )}
                      {o.status === "open" && canSell && (
                        <Button
                          size="sm"
                          disabled={!o.member_approved_at || !o.coach_approved_at}
                          onClick={() => setDialog({ kind: "pay", order: o })}
                        >
                          Terima bayaran
                        </Button>
                      )}
                      {o.status === "open" && canCancel && (
                        <Button size="sm" variant="ghost" onClick={() => setDialog({ kind: "cancel", order: o })}>
                          Batalkan
                        </Button>
                      )}
                      {o.status === "paid" && canMove && (
                        <Button size="sm" variant="ghost" onClick={() => setDialog({ kind: "move", order: o })}>
                          Pindah trainer
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <DialogPresence value={dialog}>
        {(d) => {
          const close = () => setDialog(null);
          if (d.kind === "new") return <NewOrderDialog onClose={close} onDone={refresh} />;
          if (d.kind === "pay") return <PayOrderDialog order={d.order} onClose={close} onDone={refresh} />;
          if (d.kind === "cancel") return <CancelOrderDialog order={d.order} onClose={close} onDone={refresh} />;
          return <MoveOrderDialog order={d.order} onClose={close} onDone={refresh} />;
        }}
      </DialogPresence>
    </div>
  );
}

function Approval({ label, done }: { label: string; done: boolean }) {
  return (
    <p className={cn("flex items-center gap-1.5 text-xs", done ? "text-success" : "text-muted-foreground")}>
      {done ? <Check className="size-3.5" /> : <Clock className="size-3.5" />}
      {label} {done ? "setuju" : "belum"}
    </p>
  );
}
