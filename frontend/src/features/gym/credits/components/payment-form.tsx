"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/features/crm/engagement/components/shared";
import { formatRupiah } from "@/lib/format";
import { GymApiError } from "@/features/gym/shared";
import { gymCreditsApi, METHOD_LABELS, SALE_METHODS, TILL_METHODS, type PaymentMethod, type VoucherQuote } from "../api";
import { printPurchaseReceipt } from "../print-receipt";
import { saleTotal } from "../pricing";
import { ShiftRequired, useDeskShift } from "./desk-shift";

/** Apa yang dibayar: kosongkan packageId selama paket belum dipilih. */
interface Sale {
  memberId: string;
  packageId: string;
  branchId: string | null;
  price: number;
}

/**
 * Pembayaran paket di front desk: metode, voucher, diskon manual, catatan dan
 * shift kasir. Dipakai jual paket dan pelunasan paket PT.
 */
export function usePaymentForm({ memberId, packageId, branchId, price }: Sale) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [discount, setDiscount] = useState("0");
  const [note, setNote] = useState("");
  const [code, setCode] = useState("");
  const [checked, setChecked] = useState<{ sale: string; quote: VoucherQuote } | null>(null);
  // Potongan voucher hanya berlaku untuk paket, cabang dan kode yang dicek.
  const sale = [packageId, branchId, code].join("|");
  const quote = checked?.sale === sale ? checked.quote : null;
  const complimentary = method === "complimentary";
  const { voucher, manual, total } = saleTotal(price, quote?.discount_idr ?? 0, Number(discount) || 0, complimentary);
  // Tunai, kartu, transfer dan QRIS masuk shift kasir; tunai wajib ada shift.
  const queryClient = useQueryClient();
  const shift = useDeskShift(branchId, TILL_METHODS.includes(method));
  const needsShift = method === "cash" && shift.isSuccess && !shift.data;
  const voucherUnchecked = !complimentary && code.trim() !== "" && !quote;

  const check = useMutation({
    mutationFn: () => gymCreditsApi.previewVoucher(memberId, { package_id: packageId, code: code.trim(), branch_id: branchId }),
    onSuccess: (q) => setChecked({ sale, quote: q }),
    onError: (error) => toast.error("Voucher tidak berlaku", { description: error.message }),
  });

  return {
    payment: {
      payment_method: method,
      discount_idr: manual,
      note,
      voucher_code: complimentary || !quote ? null : quote.code,
    },
    blocked: !packageId || needsShift || voucherUnchecked,
    onPaid: (title: string, description: string, purchaseId: string, hasReceipt: boolean) => {
      toast.success(title, {
        description,
        action: hasReceipt
          ? {
              label: "Cetak struk",
              onClick: () =>
                void printPurchaseReceipt(purchaseId).catch((e: Error) => toast.error("Struk gagal dicetak", { description: e.message })),
            }
          : undefined,
      });
      void queryClient.invalidateQueries({ queryKey: ["gym-credits", "shift"] });
    },
    onError: (title: string, error: Error) => {
      // Shift bisa tertutup sejak dibaca: tampilkan ajakan buka shift.
      if (error instanceof GymApiError && error.code === "SHIFT_REQUIRED") {
        void shift.refetch();
        return;
      }
      toast.error(title, { description: error.message });
    },
    fields: {
      method, setMethod, discount, setDiscount, note, setNote, code, setCode,
      quote, voucher, manual, total, complimentary, shift, needsShift, branchId,
      check, canCheck: Boolean(packageId) && code.trim() !== "" && !quote,
    },
  };
}

/** Isian usePaymentForm, di dalam grid dua kolom dialog. */
export function PaymentFields({ form, children }: { form: ReturnType<typeof usePaymentForm>; children?: ReactNode }) {
  const f = form.fields;
  return (
    <>
      <Field label="Metode bayar">
        <Select value={f.method} onValueChange={(v) => f.setMethod(v as PaymentMethod)}>
          <SelectTrigger aria-label="Metode bayar">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SALE_METHODS.map((m) => (
              <SelectItem key={m} value={m}>
                {METHOD_LABELS[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Diskon manual (Rp)" hint={f.voucher > 0 ? "Dipotong setelah voucher." : undefined}>
        <Input
          type="number"
          min={0}
          value={f.complimentary ? String(f.manual) : f.discount}
          disabled={f.complimentary}
          onChange={(e) => f.setDiscount(e.target.value)}
        />
      </Field>
      {!f.complimentary && (
        <Field
          label="Kode voucher"
          className="sm:col-span-2"
          hint={f.quote ? `${f.quote.label}: potongan ${formatRupiah(f.voucher)}` : "Opsional. Cek dulu sebelum menyimpan."}
        >
          <div className="flex gap-2">
            <Input
              value={f.code}
              onChange={(e) => f.setCode(e.target.value.toUpperCase())}
              placeholder="Contoh: GYM10"
              aria-label="Kode voucher"
              autoCapitalize="characters"
            />
            <Button type="button" variant="outline" disabled={!f.canCheck || f.check.isPending} onClick={() => f.check.mutate()}>
              {f.check.isPending ? "Mengecek…" : f.quote ? "Berlaku" : "Cek"}
            </Button>
          </div>
        </Field>
      )}
      <Field label="Catatan" className="sm:col-span-2">
        <Input value={f.note} onChange={(e) => f.setNote(e.target.value)} placeholder="No. struk EDC, nama kasir, dll." />
      </Field>
      {f.needsShift ? (
        <ShiftRequired
          branchId={f.branchId}
          className="sm:col-span-2"
          message="Belum ada shift kasir di cabang ini. Buka shift dulu untuk menerima tunai."
        />
      ) : (
        TILL_METHODS.includes(f.method) &&
        f.shift.isSuccess && (
          <p className="text-xs text-muted-foreground sm:col-span-2">
            {f.shift.data ? (
              <>
                Masuk shift kasir <span className="font-mono">{f.shift.data.shift_number}</span>.
              </>
            ) : (
              "Belum ada shift kasir: penjualan ini tidak masuk shift mana pun."
            )}
          </p>
        )
      )}
      <div className="rounded-2xl bg-surface px-4 py-3 sm:col-span-2">
        <p className="text-xs text-muted-foreground">Total dibayar</p>
        <p className="text-2xl font-bold tabular-nums">{formatRupiah(f.total)}</p>
        {f.voucher > 0 && (
          <p className="text-xs text-muted-foreground">
            Voucher {f.quote?.code} −{formatRupiah(f.voucher)}
            {f.manual > 0 ? ` · diskon manual −${formatRupiah(f.manual)}` : ""}
          </p>
        )}
        {children}
      </div>
    </>
  );
}
