import { describe, expect, it } from "vitest";
import { ROLE_PERMISSION_MATRIX } from "@/constants/permissions";
import { dateRangeToIso } from "@/lib/date-range";
import { getOrderOperations, lineRefundAmount, refundableTotal } from "@/lib/order-actions";
import type { Order, OrderItem } from "@/types/domain";

const item = (overrides: Partial<OrderItem> = {}): OrderItem => ({
  id: "item-1",
  productId: "product-1",
  productName: "Hoodie",
  sku: "SKU",
  quantity: 2,
  unitPrice: 50,
  totalPrice: 100,
  taxRate: 18,
  discountTotal: 10,
  ...overrides,
});

const order = (overrides: Partial<Order> = {}) =>
  ({
    id: "order-1",
    status: "pending",
    paymentStatus: "pending",
    paymentProvider: null,
    refundRequest: null,
    items: [item()],
    subtotal: 100,
    discountTotal: 10,
    total: 106.2,
    ...overrides,
  }) as Order;

const manager = ROLE_PERMISSION_MATRIX.Manager;
const worker = ROLE_PERMISSION_MATRIX.Worker;

describe("order operations", () => {
  it("offers payment, editing and shipping for a new offline order", () => {
    expect(getOrderOperations(worker, order())).toMatchObject({
      canMarkPaid: true,
      canEdit: true,
      canShip: true,
      canApproveOrder: false,
      canRefundPart: false,
    });
    expect(Object.values(getOrderOperations(ROLE_PERMISSION_MATRIX.Intern, order()))).not.toContain(true);
  });

  it("holds an order over the approval threshold until a manager approves it", () => {
    const held = order({ awaitingApproval: true });
    expect(getOrderOperations(worker, held)).toMatchObject({ canShip: false, canApproveOrder: false });
    expect(getOrderOperations(manager, held).canApproveOrder).toBe(true);
  });

  it("does not edit or hand-mark card orders, and ships them only once paid", () => {
    const card = order({ paymentProvider: "stripe" });
    expect(getOrderOperations(manager, card)).toMatchObject({ canMarkPaid: false, canEdit: false, canShip: false });
    expect(getOrderOperations(manager, { ...card, paymentStatus: "paid" }).canShip).toBe(true);
  });

  it("stops shipping and refunding when nothing is left", () => {
    const done = order({ paymentStatus: "partially_refunded", refundedTotal: 106.2, items: [item({ shippedQuantity: 2 })] });
    expect(getOrderOperations(manager, done)).toMatchObject({ canShip: false, canRefundPart: false });
    expect(refundableTotal(order({ refundedTotal: 6.1 }))).toBe(100.1);
  });
});

describe("refund amounts", () => {
  it("refunds the line's price minus its discount plus tax, per unit", () => {
    expect(lineRefundAmount(item(), 1, order())).toBe(53.1);
  });

  it("spreads the discount by price for orders without stored line discounts", () => {
    const old = order({ items: [item({ discountTotal: 0 })] });
    expect(lineRefundAmount(old.items[0], 2, old)).toBe(106.2);
  });
});

describe("date ranges", () => {
  it("includes the whole last day", () => {
    const { from, to } = dateRangeToIso({ from: "2026-03-01", to: "2026-03-01" });
    expect(new Date(to ?? "").getTime() - new Date(from ?? "").getTime()).toBe(86_400_000);
    expect(dateRangeToIso({ from: "", to: "" })).toEqual({ from: undefined, to: undefined });
  });
});
