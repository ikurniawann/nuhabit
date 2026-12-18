"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogFooter,
  DialogPanel,
  DialogPanelBody,
  DialogPanelDescription,
  DialogPanelForm,
  DialogPanelHeader,
  DialogPanelTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/features/crm/engagement/components/shared";
import { PaymentFields, usePaymentForm } from "@/features/gym/credits/components/payment-form";
import { SELECT } from "@/features/gym/shared";
import { formatNumber, formatRupiah } from "@/lib/format";
import { COACHING_KEYS, coachingApi, type PackageOrder, type PtMemberHit } from "../api";
import { MemberPicker } from "./member-picker";

interface DialogProps {
  onClose: () => void;
  onDone: () => void;
}
type OrderDialogProps = DialogProps & { order: PackageOrder };

function OrderForm({
  title,
  description,
  submitLabel,
  disabled,
  pending,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  description: string;
  submitLabel: string;
  disabled: boolean;
  pending: boolean;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogPanel size="md">
        <DialogPanelForm
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <DialogPanelHeader>
            <DialogPanelTitle>{title}</DialogPanelTitle>
            <DialogPanelDescription>{description}</DialogPanelDescription>
          </DialogPanelHeader>
          <DialogPanelBody className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</DialogPanelBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Tutup
            </Button>
            <Button type="submit" disabled={disabled || pending}>
              {pending ? "Menyimpan…" : submitLabel}
            </Button>
          </DialogFooter>
        </DialogPanelForm>
      </DialogPanel>
    </Dialog>
  );
}

const summary = (o: PackageOrder) =>
  `${o.package_name} dengan ${o.coach_name}, ${formatNumber(o.sessions)} sesi untuk ${o.customer_name ?? "member"}.`;

function CoachSelect({ value, exclude, onChange }: { value: string; exclude?: string; onChange: (id: string) => void }) {
  const coaches = useQuery({ queryKey: COACHING_KEYS.coaches(true), queryFn: () => coachingApi.coaches(true) });
  return (
    <select className={SELECT} value={value} onChange={(e) => onChange(e.target.value)} aria-label="Trainer">
      <option value="">{coaches.isLoading ? "Memuat trainer…" : "Pilih trainer"}</option>
      {(coaches.data ?? [])
        .filter((c) => c.id !== exclude)
        .map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
    </select>
  );
}

/** Front desk mengajukan paket untuk member; member menyetujuinya di aplikasi. */
export function NewOrderDialog({ onClose, onDone }: DialogProps) {
  const [member, setMember] = useState<PtMemberHit | null>(null);
  const [coachId, setCoachId] = useState("");
  const [packageId, setPackageId] = useState("");
  const packages = useQuery({
    queryKey: COACHING_KEYS.packages(coachId),
    queryFn: () => coachingApi.packages(coachId),
    enabled: coachId !== "",
  });
  const create = useMutation({
    mutationFn: () => coachingApi.orderPackage({ customer_id: member!.id, coach_id: coachId, package_id: packageId }),
    onSuccess: () => {
      toast.success("Pengajuan dibuat", { description: "Member dan trainer mendapat notifikasi untuk menyetujui." });
      onDone();
    },
    onError: (error) => toast.error("Pengajuan gagal", { description: error.message }),
  });
  return (
    <OrderForm
      title="Ajukan paket PT"
      description="Member menyetujui di aplikasi dan trainer di dashboard. Pembayaran diterima setelah keduanya setuju."
      submitLabel="Kirim pengajuan"
      disabled={!member || !packageId}
      pending={create.isPending}
      onSubmit={() => create.mutate()}
      onClose={onClose}
    >
      <Field label="Member" className="sm:col-span-2">
        {member ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-3 py-2 text-sm">
            <span>
              <span className="font-medium">{member.name ?? "Tanpa nama"}</span>{" "}
              <span className="font-mono text-xs text-muted-foreground">{member.phone}</span>
            </span>
            <Button type="button" size="sm" variant="ghost" onClick={() => setMember(null)}>
              Ganti
            </Button>
          </div>
        ) : (
          <MemberPicker onPick={setMember} />
        )}
      </Field>
      <Field label="Trainer" hint="Sesi paket hanya bisa dipakai dengan trainer ini.">
        <CoachSelect
          value={coachId}
          onChange={(id) => {
            setCoachId(id);
            setPackageId("");
          }}
        />
      </Field>
      <Field label="Paket PT" hint={packages.data?.length === 0 ? "Belum ada paket PT di cabang trainer ini." : undefined}>
        <select
          className={SELECT}
          value={packageId}
          disabled={!coachId}
          onChange={(e) => setPackageId(e.target.value)}
          aria-label="Paket PT"
        >
          <option value="">{packages.isFetching ? "Memuat paket…" : "Pilih paket"}</option>
          {(packages.data ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {formatNumber(p.sessions)} sesi · {formatRupiah(p.price_idr)}
            </option>
          ))}
        </select>
      </Field>
      {packages.error && <p className="text-sm text-danger sm:col-span-2">{packages.error.message}</p>}
    </OrderForm>
  );
}

export function PayOrderDialog({ order, onClose, onDone }: OrderDialogProps) {
  const form = usePaymentForm({
    memberId: order.customer_id,
    packageId: order.package_id,
    branchId: order.branch_id,
    price: order.price_idr,
  });
  const pay = useMutation({
    mutationFn: () => coachingApi.payOrder(order.id, form.payment),
    onSuccess: ({ purchase_id }) => {
      form.onPaid("Paket PT lunas", `${formatNumber(order.sessions)} sesi dengan ${order.coach_name} siap dibooking.`, purchase_id, true);
      onDone();
    },
    onError: (error) => form.onError("Pembayaran gagal dicatat", error),
  });
  return (
    <OrderForm
      title="Terima bayaran paket PT"
      description={`${summary(order)} Namamu tercatat sebagai kasir.`}
      submitLabel="Simpan pembayaran"
      disabled={form.blocked}
      pending={pay.isPending}
      onSubmit={() => pay.mutate()}
      onClose={onClose}
    >
      <PaymentFields form={form} />
    </OrderForm>
  );
}

export function CancelOrderDialog({ order, onClose, onDone }: OrderDialogProps) {
  const [reason, setReason] = useState("");
  const cancel = useMutation({
    mutationFn: () => coachingApi.cancelOrder(order.id, reason),
    onSuccess: () => {
      toast.success("Pengajuan dibatalkan");
      onDone();
    },
    onError: (error) => toast.error("Pembatalan gagal", { description: error.message }),
  });
  return (
    <OrderForm
      title="Batalkan pengajuan"
      description={summary(order)}
      submitLabel="Batalkan pengajuan"
      disabled={reason.trim().length < 3}
      pending={cancel.isPending}
      onSubmit={() => cancel.mutate()}
      onClose={onClose}
    >
      <Field label="Alasan" className="sm:col-span-2" hint="Member membaca alasan ini.">
        <Input value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
      </Field>
    </OrderForm>
  );
}

export function MoveOrderDialog({ order, onClose, onDone }: OrderDialogProps) {
  const [coachId, setCoachId] = useState("");
  const [reason, setReason] = useState("");
  const move = useMutation({
    mutationFn: () => coachingApi.moveOrder(order.id, coachId, reason),
    onSuccess: () => {
      toast.success("Paket dipindah", { description: "Member dan trainer baru mendapat notifikasi." });
      onDone();
    },
    onError: (error) => toast.error("Pindah trainer gagal", { description: error.message }),
  });
  return (
    <OrderForm
      title="Pindah trainer"
      description={`${summary(order)} Sesi yang sudah dibooking tetap dengan trainer lama dan memotong paket ini.`}
      submitLabel="Pindahkan paket"
      disabled={!coachId || reason.trim().length < 3}
      pending={move.isPending}
      onSubmit={() => move.mutate()}
      onClose={onClose}
    >
      <Field label="Trainer pengganti">
        <CoachSelect value={coachId} exclude={order.coach_id} onChange={setCoachId} />
      </Field>
      <Field label="Alasan" hint="Member membaca alasan ini.">
        <Input value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} placeholder="Contoh: trainer cuti" />
      </Field>
    </OrderForm>
  );
}
