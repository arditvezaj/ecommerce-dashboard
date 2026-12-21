import { canAccess } from "@/lib/permissions";
import type { Order } from "@/types/domain";
import type { PermissionMap } from "@/types/permissions";

/** Which order actions the current user gets, from their effective permissions and the order's state. */
export type OrderActions = {
  /** PATCH /orders/:id/status (orders:update). */
  canUpdateStatus: boolean;
  /** POST /orders/:id/cancel. */
  canCancel: boolean;
  /** POST /orders/:id/refund without an open request (orders:approve). */
  canRefund: boolean;
  /** POST /orders/:id/refund answering an open request (orders:approve). */
  canApproveRefundRequest: boolean;
  /** POST /orders/:id/refund-request/decline (orders:approve). */
  canDeclineRefundRequest: boolean;
  /** POST /orders/:id/refund-request: staff who may update orders but not refund them. */
  canRequestRefund: boolean;
};

type OrderState = Pick<Order, "status" | "refundRequest">;

const CLOSED_STATUSES: ReadonlySet<string> = new Set(["cancelled", "refunded"]);

/** Cancelled and refunded orders are final: the API rejects every further change. */
export function isClosedOrder(order: Pick<Order, "status">) {
  return CLOSED_STATUSES.has(order.status);
}

export function getOrderActions(
  permissions: PermissionMap | undefined,
  order: OrderState,
): OrderActions {
  const canUpdate = canAccess(permissions, "orders", "update");
  const canApprove = canAccess(permissions, "orders", "approve");
  const closed = isClosedOrder(order);
  const requested = Boolean(order.refundRequest);

  return {
    canUpdateStatus: canUpdate,
    // Delivered orders can no longer be cancelled (the API answers 409).
    canCancel: canApprove && !closed && order.status !== "delivered",
    canRefund: canApprove && !closed && !requested,
    canApproveRefundRequest: canApprove && !closed && requested,
    canDeclineRefundRequest: canApprove && requested,
    canRequestRefund: canUpdate && !canApprove && !closed && !requested,
  };
}

/** Managers who can answer refund requests see the open-request count. */
export function canReviewRefundRequests(permissions: PermissionMap | undefined) {
  return canAccess(permissions, "orders", "approve");
}

/** Orders placed without a customer account. */
export function isGuestOrder(order: Pick<Order, "customerId" | "customer" | "guest">) {
  return order.guest ?? (!order.customerId && !order.customer?.id);
}

/** Paid by card in the app: refunding or cancelling it sends the money back to the card through Stripe. */
export function isCardPaidOrder(order: Pick<Order, "paymentProvider" | "paymentStatus">) {
  return order.paymentProvider === "stripe" && order.paymentStatus === "paid";
}

/** A card order still waiting for its payment; the API cancels it automatically at `paymentDueAt`. */
export function isAwaitingCardPayment(order: Pick<Order, "paymentProvider" | "paymentStatus" | "status">) {
  return (
    order.paymentProvider === "stripe" &&
    (order.paymentStatus === "pending" || order.paymentStatus === "failed") &&
    !isClosedOrder(order)
  );
}

/** Timeline labels for the API's payment events (it title-cases the raw status otherwise). */
const TIMELINE_LABELS: Record<string, string> = {
  paid: "Payment received",
  payment_failed: "Payment failed",
};

export function timelineLabel(event: { status?: string; label: string }) {
  return (event.status && TIMELINE_LABELS[event.status.toLowerCase()]) || event.label;
}

/** Who to contact about the order: the linked customer, or the guest's checkout details. */
export function getOrderContact(order: Pick<Order, "customer" | "shippingAddress">) {
  const address = order.shippingAddress;
  return {
    name: order.customer?.name || address?.name || "",
    email: order.customer?.email || address?.email || "",
    phone: order.customer?.phone || address?.phone || "",
  };
}
