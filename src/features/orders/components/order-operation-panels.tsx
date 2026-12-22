"use client";

import { ExternalLink, FileDown, Pencil, Truck, Undo2, UserCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AssigneeSelect } from "@/components/shared/assignee-select";
import { SectionPanel } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { useI18n } from "@/i18n/i18n-provider";
import type { OrderOperations } from "@/lib/order-actions";
import { formatDateTime } from "@/lib/utils";
import type { EntityId, Order, OrderRefund, Shipment } from "@/types/domain";

/** Who handles the order. */
export function AssigneePanel({
  order,
  canAssign,
  pending,
  onAssign,
}: {
  order: Order;
  canAssign: boolean;
  pending: boolean;
  onAssign: (userId: EntityId | null) => void;
}) {
  const { t } = useI18n();
  const assigned = order.assignedTo ?? null;

  return (
    <SectionPanel title="Assigned to" icon={UserCheck} tone="indigo">
      <div className="p-4">
        {canAssign ? (
          <AssigneeSelect
            assignedId={assigned?.id ?? null}
            assignedName={assigned?.name}
            disabled={pending}
            onAssign={onAssign}
          />
        ) : (
          <p className="text-sm">{assigned?.name ?? t("Nobody")}</p>
        )}
      </div>
    </SectionPanel>
  );
}

/** Parcels with their tracking, and packing slips. */
export function ParcelsPanel({
  order,
  operations,
  downloading,
  onShip,
  onEdit,
  onPackingSlip,
}: {
  order: Order;
  operations: OrderOperations;
  downloading: boolean;
  onShip: () => void;
  onEdit: (shipment: Shipment) => void;
  onPackingSlip: (shipment?: Shipment) => void;
}) {
  const { t } = useI18n();
  const shipments = order.shipments ?? [];
  const itemName = (orderItemId: EntityId) =>
    order.items.find((item) => item.id === orderItemId)?.productName ?? t("Removed item");

  return (
    <SectionPanel
      title="Parcels"
      icon={Truck}
      tone="sky"
      action={
        <>
          <Button type="button" variant="outline" size="sm" onClick={() => onPackingSlip()} disabled={downloading}>
            <FileDown className="h-4 w-4" />
            Packing slip
          </Button>
          {operations.canShip ? (
            <Button type="button" size="sm" onClick={onShip}>
              <Truck className="h-4 w-4" />
              Send a parcel
            </Button>
          ) : null}
        </>
      }
    >
      <div className="grid gap-3 p-4">
        {shipments.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No parcels yet.")}</p>
        ) : null}
        {shipments.map((shipment) => (
          <div key={shipment.id} className="rounded-lg border border-border p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">
                {[shipment.carrier, shipment.trackingNumber].filter(Boolean).join(" · ") || t("Without tracking")}
              </p>
              <StatusBadge value={shipment.status} />
            </div>
            <p className="mt-1 text-muted-foreground">
              {t("Sent")} {formatDateTime(shipment.shippedAt)}
              {shipment.deliveredAt ? ` · ${t("Delivered")} ${formatDateTime(shipment.deliveredAt)}` : null}
            </p>
            <ul className="mt-2 list-inside list-disc text-muted-foreground">
              {shipment.items.map((item) => (
                <li key={item.orderItemId}>
                  {itemName(item.orderItemId)} x {item.quantity}
                </li>
              ))}
            </ul>
            {shipment.note ? <p className="mt-2 whitespace-pre-line">{shipment.note}</p> : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {shipment.trackingUrl && /^https?:\/\//i.test(shipment.trackingUrl) ? (
                <a
                  href={shipment.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-2 rounded-md border border-border px-2.5 text-xs font-medium hover:bg-muted"
                >
                  <ExternalLink className="h-4 w-4" />
                  {t("Track")}
                </a>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={downloading}
                onClick={() => onPackingSlip(shipment)}
              >
                <FileDown className="h-4 w-4" />
                Packing slip
              </Button>
              {operations.canUpdateShipments ? (
                <Button type="button" variant="outline" size="sm" onClick={() => onEdit(shipment)}>
                  <Pencil className="h-4 w-4" />
                  Update
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </SectionPanel>
  );
}

/** Refunds with their credit notes, and the returns of the order. */
export function RefundsPanel({
  order,
  formatCurrency,
  downloading,
  onCreditNote,
}: {
  order: Order;
  formatCurrency: (value: number) => string;
  downloading: boolean;
  onCreditNote: (refund: OrderRefund) => void;
}) {
  const { t } = useI18n();
  const refunds = order.refunds ?? [];
  const returns = order.returns ?? [];
  if (!refunds.length && !returns.length) {
    return null;
  }

  return (
    <SectionPanel title="Refunds and returns" icon={Undo2} tone="amber">
      <div className="grid gap-3 p-4">
        {refunds.map((refund) => (
          <div key={refund.id} className="rounded-lg border border-border p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{formatCurrency(refund.amount)}</p>
              <StatusBadge value={refund.status} />
            </div>
            <p className="mt-1 text-muted-foreground">{formatDateTime(refund.createdAt)}</p>
            {refund.giftCardAmount > 0 ? (
              <p className="text-muted-foreground">
                {t("Returned to the gift card")}: {formatCurrency(refund.giftCardAmount)}
              </p>
            ) : null}
            {refund.reason ? <p className="mt-1 whitespace-pre-line">{refund.reason}</p> : null}
            {refund.status === "succeeded" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                disabled={downloading}
                onClick={() => onCreditNote(refund)}
              >
                <FileDown className="h-4 w-4" />
                {t("Credit note")} {refund.creditNoteNumber ?? ""}
              </Button>
            ) : null}
          </div>
        ))}
        {returns.map((row) => (
          <Link
            key={row.id}
            href={`/returns?return=${encodeURIComponent(row.id)}`}
            className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm hover:bg-muted"
          >
            <span>
              {t("Return")} <span className="font-medium">{row.number}</span>
            </span>
            <StatusBadge value={row.status} />
          </Link>
        ))}
      </div>
    </SectionPanel>
  );
}

/** What was taken off the price, and what the customer pays in money. */
export function OrderAmounts({ order, formatCurrency }: { order: Order; formatCurrency: (value: number) => string }) {
  const { t } = useI18n();
  const rows: Array<[string, string]> = [];
  if (order.couponCode) {
    rows.push([t("Coupon"), order.couponCode]);
  }
  if (order.loyaltyDiscount || order.loyaltyPointsUsed) {
    rows.push([
      `${t("Loyalty points used")}: ${order.loyaltyPointsUsed ?? 0}`,
      `-${formatCurrency(order.loyaltyDiscount ?? 0)}`,
    ]);
  }
  if (order.giftCardTotal) {
    rows.push([t("Paid with gift card"), `-${formatCurrency(order.giftCardTotal)}`]);
  }
  const unpaid = order.paymentStatus === "pending" || order.paymentStatus === "failed";
  rows.push([t(unpaid ? "Amount due" : "Amount paid"), formatCurrency(order.amountDue ?? order.total)]);
  if (order.refundedTotal) {
    rows.push([t("Refunded"), `-${formatCurrency(order.refundedTotal)}`]);
  }

  return (
    <dl className="space-y-1.5 border-t border-border/70 p-4 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
