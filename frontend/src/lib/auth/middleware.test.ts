import { describe, expect, it } from "vitest";
import { isProtectedPagePath, isPublicAuthPath } from "./middleware";

describe("isPublicAuthPath", () => {
  it("allows the payment gateway webhooks without a session", () => {
    expect(isPublicAuthPath("/api/payments/xendit/webhook")).toBe(true);
    expect(isPublicAuthPath("/api/payments/midtrans/webhook")).toBe(true);
  });

  it("allows static product photos & QRIS logos for the public self-order page (EPIC-048)", () => {
    expect(isPublicAuthPath("/products/kopi-susu.png")).toBe(true);
    expect(isPublicAuthPath("/site/sample/training-session.webp")).toBe(true);
    expect(isPublicAuthPath("/site/home/hero.webp")).toBe(true);
    expect(isPublicAuthPath("/site/about/space-hero.webp")).toBe(true);
    expect(isPublicAuthPath("/newsletter/unsubscribe")).toBe(true);
    expect(isPublicAuthPath("/qris/qris-logo.svg")).toBe(true);
    expect(isPublicAuthPath("/table-order/TBL-501-SEED")).toBe(true);
    expect(isPublicAuthPath("/api/table-order/products")).toBe(true);
  });

  it("allows the GoBiz webhook receiver (token in path) but not its settings API", () => {
    expect(isPublicAuthPath("/api/integrations/gobiz/webhook/abc123")).toBe(true);
    expect(isPublicAuthPath("/api/public/gofood-image/abc.jpg")).toBe(true);
    expect(isPublicAuthPath("/api/settings/gobiz")).toBe(false);
    expect(isPublicAuthPath("/api/pos/gofood/orders")).toBe(false);
  });

  it("does not open dashboard product pages by accident", () => {
    expect(isPublicAuthPath("/dashboard/pos/products")).toBe(false);
    expect(isPublicAuthPath("/api/pos/products")).toBe(false);
  });

  it("still protects POS APIs", () => {
    expect(isPublicAuthPath("/api/pos/qris")).toBe(false);
    expect(isPublicAuthPath("/api/pos/orders")).toBe(false);
  });
});

describe("unknown pages", () => {
  it("keeps private pages behind login while allowing other unknown pages to show 404", () => {
    expect(isProtectedPagePath("/dashboard/employees")).toBe(true);
    expect(isProtectedPagePath("/pos/kds")).toBe(true);
    expect(isProtectedPagePath("/dashboard-missing")).toBe(false);
    expect(isProtectedPagePath("/halaman-tidak-ada")).toBe(false);
  });
});
