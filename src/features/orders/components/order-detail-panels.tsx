"use client";

import { CreditCard, FileDown, MessageSquareWarning, ReceiptText, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MetricChip, SectionPanel, VisualRow } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { useI18n } from "@/i18n/i18n-provider";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { Order, PaymentMethod } from "@/types/domain";
import { isAwaitingCardPayment, type OrderActions } from "@/lib/order-actions";

/** An open refund request: who asked, when and why, with the manager's answers. */
export function RefundRequestPanel({
  order,
  requesterName,
  actions,
  pending,
  onApprove,
  onDecline,
}: {
  order: Order;
  /** Resolved staff name; undefined while unknown (no users:view, or loading). */
  requesterName?: string;
  actions: OrderActions;
  pending: boolean;
  onApprove: () => void;
  onDecline: () => void;
}) {
  const { t } = useI18n();
  const request = order.refundRequest;
  if (!request) {
    return null;
  }

  const showAnswers = actions.canApproveRefundRequest || actions.canDeclineRefundRequest;

  return (
    <SectionPanel
      title="Refund request"
      description={showAnswers ? "A staff member asked for this order to be refunded." : "Waiting for a manager to answer."}
      icon={MessageSquareWarning}
      tone="amber"
    >
      <div className="grid gap-3 p-4">
        <VisualRow
          icon={UserRound}
          tone="amber"
          title={requesterName ?? t("Staff member")}
          description={`${t("Requested")} ${formatDateTime(request.requestedAt)}`}
        />
        <div className="rounded-lg bg-muted/40 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("Reason")}</p>
          <p className="mt-1 whitespace-pre-line text-sm">{request.reason || t("No reason given.")}</p>
        </div>
        {showAnswers ? (
          <div className="flex flex-wrap gap-2">
            {actions.canApproveRefundRequest ? (
              <Button type="button" variant="destructive" onClick={onApprove} disabled={pending}>
                Approve refund
              </Button>
            ) : null}
            {actions.canDeclineRefundRequest ? (
              <Button type="button" variant="outline" onClick={onDecline} disabled={pending}>
                Decline
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </SectionPanel>
  );
}

/** Payment status, amount and method, plus the issued invoice and its PDF. */
export function PaymentPanel({
  order,
  paymentMethod,
  formatCurrency,
  downloading,
  onDownloadInvoice,
}: {
  order: Order;
  /** Resolved from paymentMethodId; undefined without payments:view. */
  paymentMethod?: PaymentMethod;
  formatCurrency: (value: number) => string;
  downloading: boolean;
  onDownloadInvoice: () => void;
}) {
  const { t } = useI18n();
  const cardOrder = order.paymentProvider === "stripe";
  // Without payments:view the method can't be looked up, but a card order still says so.
  const methodLabel = paymentMethod
    ? [paymentMethod.name, paymentMethod.provider].filter(Boolean).join(" / ")
    : cardOrder
      ? t("Card (Stripe)")
      : null;

  return (
    <SectionPanel title="Payment" icon={CreditCard} tone="teal">
      <div className="grid gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">{t("Payment status")}</span>
          <StatusBadge value={order.paymentStatus} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
          <MetricChip label="Amount" value={formatCurrency(order.total)} tone="indigo" />
          {methodLabel ? <MetricChip label="Method" value={methodLabel} tone="sky" /> : null}
        </div>
        {cardOrder && order.paidAt ? (
          <p className="text-sm text-muted-foreground">
            {t("Paid by card in the app on")} {formatDateTime(order.paidAt)}
          </p>
        ) : null}
        {isAwaitingCardPayment(order) ? (
          <p className="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">
            {t("Waiting for the customer's card payment.")}
            {order.paymentDueAt
              ? ` ${t("Cancelled automatically if still unpaid at")} ${formatDateTime(order.paymentDueAt)}.`
              : null}
          </p>
        ) : null}
        {order.invoice ? (
          <>
            <VisualRow
              icon={ReceiptText}
              tone="teal"
              title={`${t("Invoice")} ${order.invoice.number}`}
              description={`${t("Issued")} ${formatDate(order.invoice.issuedAt)}`}
            />
            <Button type="button" variant="outline" onClick={onDownloadInvoice} disabled={downloading}>
              <FileDown className="h-4 w-4" />
              {downloading ? t("Downloading...") : t("Download invoice (PDF)")}
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{t("No invoice was issued for this order.")}</p>
        )}
      </div>
    </SectionPanel>
  );
}
