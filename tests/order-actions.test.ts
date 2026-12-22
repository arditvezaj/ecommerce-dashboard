import { describe, expect, it } from "vitest";
import { ROLE_PERMISSION_MATRIX } from "@/constants/permissions";
import {
  canReviewRefundRequests,
  getOrderActions,
  getOrderContact,
  isAwaitingCardPayment,
  isCardPaidOrder,
  isGuestOrder,
  isPaidOrder,
  timelineLabel,
} from "@/lib/order-actions";
import { resolveUserPermissions } from "@/lib/permissions";
import type { Order, Role, RoleName, User } from "@/types/domain";

const timestamps = {
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function role(name: RoleName): Role {
  return {
    id: `role-${name.toLowerCase()}`,
    name,
    description: name,
    permissions: ROLE_PERMISSION_MATRIX[name],
    system: true,
    ...timestamps,
  };
}

function permissionsFor(name: RoleName, customPermissions: User["customPermissions"] = []) {
  const userRole = role(name);
  const user: User = {
    id: `user-${name.toLowerCase()}`,
    name: `${name} User`,
    email: `${name.toLowerCase()}@ag-market.com`,
    roleId: userRole.id,
    roleName: userRole.name,
    accountStatus: "active",
    customPermissions,
    activityHistory: [],
    ...timestamps,
  };
  return resolveUserPermissions(user, [userRole]);
}

const openOrder = { status: "pending", refundRequest: null } as const;
const requestedOrder = {
  status: "pending",
  refundRequest: {
    requestedAt: "2026-12-20T10:00:00.000Z",
    reason: "Damaged on arrival",
    requestedById: "user-worker",
  },
} as const;

describe("refund request actions", () => {
  it("lets managers approve or decline an open request, and refund directly otherwise", () => {
    const manager = permissionsFor("Manager");

    expect(getOrderActions(manager, requestedOrder)).toMatchObject({
      canApproveRefundRequest: true,
      canDeclineRefundRequest: true,
      canRefund: false,
      canRequestRefund: false,
    });
    expect(getOrderActions(manager, openOrder)).toMatchObject({
      canApproveRefundRequest: false,
      canDeclineRefundRequest: false,
      canRefund: true,
      canRequestRefund: false,
      canCancel: true,
    });
    expect(canReviewRefundRequests(manager)).toBe(true);
  });

  it("gives workers (orders:update without approve) Request refund instead of a direct refund", () => {
    const worker = permissionsFor("Worker");

    expect(getOrderActions(worker, openOrder)).toEqual({
      canUpdateStatus: true,
      canCancel: false,
      canRefund: false,
      canApproveRefundRequest: false,
      canDeclineRefundRequest: false,
      canRequestRefund: true,
    });
    // Already requested: they wait for a manager and cannot answer it.
    expect(getOrderActions(worker, requestedOrder)).toMatchObject({
      canRequestRefund: false,
      canApproveRefundRequest: false,
      canDeclineRefundRequest: false,
    });
    expect(canReviewRefundRequests(worker)).toBe(false);
  });

  it("gives interns no order actions at all", () => {
    const intern = permissionsFor("Intern");

    for (const order of [openOrder, requestedOrder]) {
      expect(Object.values(getOrderActions(intern, order)).every((allowed) => !allowed)).toBe(true);
    }
    expect(canReviewRefundRequests(intern)).toBe(false);
  });

  it("follows per-user overrides, not just the role", () => {
    const promotedWorker = permissionsFor("Worker", [{ module: "orders", action: "approve", effect: "allow" }]);
    expect(getOrderActions(promotedWorker, requestedOrder)).toMatchObject({
      canApproveRefundRequest: true,
      canRequestRefund: false,
    });

    const restrictedManager = permissionsFor("Manager", [{ module: "orders", action: "approve", effect: "deny" }]);
    expect(getOrderActions(restrictedManager, openOrder)).toMatchObject({
      canRefund: false,
      canRequestRefund: true,
    });
    expect(canReviewRefundRequests(restrictedManager)).toBe(false);
  });

  it("offers no refund actions on cancelled or refunded orders, but still lets managers decline a stale request", () => {
    const manager = permissionsFor("Manager");
    const worker = permissionsFor("Worker");

    for (const status of ["cancelled", "refunded"] as const) {
      expect(getOrderActions(manager, { status, refundRequest: null })).toMatchObject({
        canRefund: false,
        canCancel: false,
      });
      expect(getOrderActions(worker, { status, refundRequest: null }).canRequestRefund).toBe(false);
      expect(getOrderActions(manager, { ...requestedOrder, status })).toMatchObject({
        canApproveRefundRequest: false,
        canDeclineRefundRequest: true,
      });
    }
  });

  it("does not offer cancelling a delivered order", () => {
    expect(getOrderActions(permissionsFor("Manager"), { status: "delivered", refundRequest: null })).toMatchObject({
      canCancel: false,
      canRefund: true,
    });
  });
});

describe("guest orders", () => {
  const address: Order["shippingAddress"] = {
    name: "Teuta Hyseni",
    line1: "Rruga e Kavajës 41",
    city: "Tiranë",
    region: "Tiranë",
    postalCode: "1001",
    country: "AL",
    phone: "+355 69 123 4567",
    email: "teuta@example.com",
  };

  it("treats orders without a customer account as guest orders", () => {
    expect(isGuestOrder({ customerId: null, customer: { id: "", name: "Teuta", email: "" } })).toBe(true);
    expect(isGuestOrder({ customerId: "cust-1", customer: { id: "cust-1", name: "Liridona", email: "l@x.test" } })).toBe(false);
  });

  it("takes a guest's contact details from the checkout address", () => {
    expect(
      getOrderContact({ customer: { id: "", name: "", email: "" }, shippingAddress: address }),
    ).toEqual({ name: "Teuta Hyseni", email: "teuta@example.com", phone: "+355 69 123 4567" });
  });

  it("prefers the linked customer's details", () => {
    expect(
      getOrderContact({
        customer: { id: "cust-1", name: "Liridona", email: "l@x.test", phone: "+383 44 000 000" },
        shippingAddress: address,
      }),
    ).toEqual({ name: "Liridona", email: "l@x.test", phone: "+383 44 000 000" });
  });
});

describe("guest flag and card payments", () => {
  it("trusts the API's guest flag when it is sent", () => {
    // An order whose customer deleted their account: no customer, but not a guest checkout.
    expect(isGuestOrder({ guest: false, customerId: null, customer: { id: "", name: "Guest", email: "" } })).toBe(false);
    expect(isGuestOrder({ guest: true, customerId: null, customer: { id: "", name: "Teuta", email: "t@x.test" } })).toBe(true);
  });

  it("treats only paid Stripe orders as refunded to the card", () => {
    expect(isCardPaidOrder({ paymentProvider: "stripe", paymentStatus: "paid" })).toBe(true);
    expect(isCardPaidOrder({ paymentProvider: "stripe", paymentStatus: "pending" })).toBe(false);
    expect(isCardPaidOrder({ paymentProvider: null, paymentStatus: "paid" })).toBe(false);
  });

  it("flags open card orders still waiting for payment", () => {
    expect(isAwaitingCardPayment({ paymentProvider: "stripe", paymentStatus: "failed", status: "pending" })).toBe(true);
    expect(isAwaitingCardPayment({ paymentProvider: "stripe", paymentStatus: "pending", status: "cancelled" })).toBe(false);
    expect(isAwaitingCardPayment({ paymentProvider: null, paymentStatus: "pending", status: "pending" })).toBe(false);
  });

  it("names the API's payment timeline events", () => {
    expect(timelineLabel({ status: "PAYMENT_FAILED", label: "Payment Failed" })).toBe("Payment failed");
    expect(timelineLabel({ status: "paid", label: "Paid" })).toBe("Payment received");
    expect(timelineLabel({ status: "shipped", label: "Shipped" })).toBe("Shipped");
  });
});

describe("partially refunded orders", () => {
  const permissions = permissionsFor("Manager");
  const order = { status: "delivered", refundRequest: null, paymentStatus: "partially_refunded", total: 50 } as const;

  it("are still paid and can be refunded further", () => {
    expect(isPaidOrder(order)).toBe(true);
    expect(isCardPaidOrder({ ...order, paymentProvider: "stripe" })).toBe(true);
    expect(getOrderActions(permissions, order).canRefund).toBe(true);
  });

  it("are refunded instead of cancelled when paid offline", () => {
    const actions = getOrderActions(permissions, { ...order, status: "processing" });
    expect(actions.canCancel).toBe(false);
    expect(getOrderActions(permissions, { ...order, status: "processing", paymentProvider: "stripe" }).canCancel).toBe(true);
  });
});
