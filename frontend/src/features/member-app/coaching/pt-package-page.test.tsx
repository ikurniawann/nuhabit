import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ApiError } from "../lib/api";
import { PtPackagePage } from "./pt-package-page";

const state = vi.hoisted(() => ({ order: vi.fn(), isSuccess: false }));

vi.mock("../lib/queries-coaching", () => ({
  usePtOptions: () => ({ data: { class_types: [], coaches: [{ id: "c1", name: "Ana", specialization: "" }] }, isLoading: false }),
  usePtPackages: (coachId: string) => ({
    data: coachId ? [{ id: "p1", name: "PT 10", description: null, sessions: 10, price_idr: 4_500_000, validity_days: 90 }] : undefined,
    isLoading: false,
    isError: false,
  }),
  useOrderPtPackage: () => ({ mutateAsync: state.order, isPending: false, isSuccess: state.isSuccess }),
}));

function pick() {
  render(<PtPackagePage />);
  fireEvent.click(screen.getByRole("button", { name: /Ana/ }));
  fireEvent.click(screen.getByRole("button", { name: /PT 10/ }));
  return screen.getByRole("button", { name: "Setujui dan kirim pengajuan" }) as HTMLButtonElement;
}

describe("PtPackagePage", () => {
  afterEach(() => vi.clearAllMocks());

  it("sends the order once trainer, sessions and price are all confirmed", () => {
    state.order.mockResolvedValue({ id: "o1" });
    window.scrollTo = vi.fn();
    const submit = pick();
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(3);
    fireEvent.click(boxes[0]!);
    fireEvent.click(boxes[1]!);
    expect(submit.disabled).toBe(true);
    fireEvent.click(boxes[2]!);
    fireEvent.click(submit);
    expect(state.order).toHaveBeenCalledWith({ coach_id: "c1", package_id: "p1" });
  });

  it("shows why the server refused", async () => {
    state.order.mockRejectedValue(new ApiError(409, "Pengajuan paket yang sama masih terbuka"));
    const submit = pick();
    screen.getAllByRole("checkbox").forEach((box) => fireEvent.click(box));
    fireEvent.click(submit);
    expect((await screen.findByRole("alert")).textContent).toContain("masih terbuka");
  });
});
