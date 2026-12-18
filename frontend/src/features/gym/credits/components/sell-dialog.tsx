"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/features/crm/engagement/components/shared";
import { formatNumber, formatRupiah } from "@/lib/format";
import { defaultBranchId, useGymBranches } from "@/features/gym/branches";
import { gymCreditsApi, type CreditPurchase, type MemberCredits } from "../api";
import { priceAt, sellablePackages } from "../pricing";
import { PaymentFields, usePaymentForm } from "./payment-form";

/**
 * Jual paket di front desk. Cabang awal = cabang staf (atau cabang sesi pada
 * alur drop-in); daftar paket dan harganya mengikuti cabang yang dipilih.
 */
export function SellDialog({
  credits,
  branchId: initialBranchId,
  onClose,
  onDone,
}: {
  credits: MemberCredits;
  branchId?: string | null;
  onClose: () => void;
  onDone: (purchase: CreditPurchase) => void;
}) {
  const packages = useQuery({ queryKey: ["gym-credits", "packages"], queryFn: gymCreditsApi.packages });
  const branches = useGymBranches();
  // null = belum dipilih staf: ikuti cabang awal begitu daftar cabang termuat.
  const [chosenBranch, setChosenBranch] = useState<string | null>(initialBranchId ?? null);
  const branchId = chosenBranch ?? defaultBranchId(branches.data);
  const [packageId, setPackageId] = useState("");
  const active = sellablePackages(packages.data?.packages ?? [], branchId);
  const pkg = active.find((p) => p.id === packageId);
  const price = pkg ? priceAt(pkg, branchId) : 0;
  const branchOptions = branches.data?.branches ?? [];
  const form = usePaymentForm({ memberId: credits.member.id, packageId: pkg?.id ?? "", branchId: branchId || null, price });

  const sell = useMutation({
    mutationFn: () =>
      gymCreditsApi.sell(credits.member.id, { package_id: packageId, branch_id: branchId || null, ...form.payment }),
    onSuccess: (purchase) => {
      form.onPaid(
        "Paket terjual",
        purchase.kind === "pass"
          ? `${purchase.package_name}: pass ${formatNumber(purchase.validity_days)} hari`
          : `${purchase.package_name}: +${formatNumber(purchase.credits)} kredit`,
        purchase.id,
        Boolean(purchase.receipt_number)
      );
      onDone(purchase);
      onClose();
    },
    onError: (error) => form.onError("Penjualan gagal", error),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogPanel size="md">
        <DialogPanelForm
          onSubmit={(e) => {
            e.preventDefault();
            sell.mutate();
          }}
        >
          <DialogPanelHeader>
            <DialogPanelTitle>Jual paket ke {credits.member.name ?? "member"}</DialogPanelTitle>
            <DialogPanelDescription>Terima pembayaran di kasir dulu. Kredit langsung masuk setelah disimpan.</DialogPanelDescription>
          </DialogPanelHeader>
          <DialogPanelBody className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {branchOptions.length > 0 && (
              <Field label="Cabang penjualan" className="sm:col-span-2" hint="Harga dan paket khusus cabang mengikuti pilihan ini.">
                <Select
                  value={branchId}
                  onValueChange={(v) => {
                    setChosenBranch(v as string);
                    setPackageId("");
                  }}
                >
                  <SelectTrigger aria-label="Cabang penjualan">
                    <SelectValue placeholder="Pilih cabang" />
                  </SelectTrigger>
                  <SelectContent>
                    {branchOptions.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
            <Field label="Paket" className="sm:col-span-2" hint="Paket PT dijual lewat Personal Training, tab Paket PT.">
              <Select
                value={packageId}
                onValueChange={(v) => setPackageId(v as string)}
              >
                <SelectTrigger aria-label="Paket">
                  <SelectValue placeholder={packages.isLoading ? "Memuat paket…" : "Pilih paket"} />
                </SelectTrigger>
                <SelectContent>
                  {active.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} · {p.kind === "pass" ? `Pass ${formatNumber(p.validity_days)} hari` : `${formatNumber(p.credits)} kredit`} ·{" "}
                      {formatRupiah(priceAt(p, branchId))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <PaymentFields form={form}>
              {pkg && price !== pkg.price_idr && (
                <p className="text-xs text-muted-foreground">Harga cabang · harga dasar {formatRupiah(pkg.price_idr)}</p>
              )}
            </PaymentFields>
          </DialogPanelBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={form.blocked || sell.isPending}>
              {sell.isPending ? "Menyimpan…" : "Simpan penjualan"}
            </Button>
          </DialogFooter>
        </DialogPanelForm>
      </DialogPanel>
    </Dialog>
  );
}
