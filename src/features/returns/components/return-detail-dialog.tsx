"use client";

import { PackageCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { PhotoList } from "@/components/shared/photo-list";
import { VisualRow } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCurrentPermissions } from "@/features/auth/hooks/use-current-permissions";
import { useReturnDetail, useReturnMutations } from "@/features/returns/hooks/use-returns";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { useI18n } from "@/i18n/i18n-provider";
import { canAccess } from "@/lib/permissions";
import { RETURN_REASON_LABELS } from "@/lib/return-reasons";
import { formatDateTime } from "@/lib/utils";
import { useToastStore } from "@/stores/toast-store";
import type { EntityId, ReturnRequest } from "@/types/domain";

type Step = "approve" | "reject" | "receive" | "refund";

const stepCopy: Record<Step, { title: string; description: string; submit: string; done: string }> = {
  approve: {
    title: "Approve return",
    description: "The customer reads your note: tell them where to send the items.",
    submit: "Approve",
    done: "Return approved",
  },
  reject: {
    title: "Reject return",
    description: "The customer reads your note: tell them why.",
    submit: "Reject",
    done: "Return rejected",
  },
  receive: {
    title: "Receive items",
    description: "Confirm that the items arrived.",
    submit: "Receive",
    done: "Return received",
  },
  refund: {
    title: "Refund return",
    description:
      "Card payments go back through Stripe. For other payment methods, pay the customer back the way they paid.",
    submit: "Refund",
    done: "Return refunded",
  },
};

function StepDialog({ row, step, onClose }: { row: ReturnRequest; step: Step; onClose: () => void }) {
  const { t } = useI18n();
  const mutations = useReturnMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const [note, setNote] = useState("");
  const [restock, setRestock] = useState(true);
  const [amount, setAmount] = useState("");
  const [includeShipping, setIncludeShipping] = useState(false);
  const copy = stepCopy[step];
  const pending = mutations[step].isPending;

  const submit = () => {
    const options = {
      onSuccess: () => {
        pushToast({ tone: "success", title: copy.done });
        onClose();
      },
    };
    if (step === "approve" || step === "reject") {
      mutations[step].mutate({ returnId: row.id, note: note.trim() }, options);
    } else if (step === "receive") {
      mutations.receive.mutate({ returnId: row.id, restock }, options);
    } else {
      mutations.refund.mutate(
        { returnId: row.id, input: amount ? { amount: Number(amount) } : { includeShipping } },
        options,
      );
    }
  };

  return (
    <Dialog open title={copy.title} description={copy.description} onClose={onClose} className="max-w-md">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {step === "approve" || step === "reject" ? (
          <FormField label="Note for the customer (optional)" htmlFor="return-note">
            <Textarea id="return-note" maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} />
          </FormField>
        ) : null}
        {step === "receive" ? (
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={restock} onChange={(event) => setRestock(event.target.checked)} />
            {t("Put the items back in stock")}
          </label>
        ) : null}
        {step === "refund" ? (
          <>
            <FormField label="Amount (empty = what was paid for the items)" htmlFor="return-amount">
              <Input
                id="return-amount"
                type="number"
                min="0.01"
                step="0.01"
                max={row.order.grandTotal}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </FormField>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={includeShipping && !amount}
                disabled={Boolean(amount)}
                onChange={(event) => setIncludeShipping(event.target.checked)}
              />
              {t("Refund the delivery fee too")}
            </label>
          </>
        ) : null}
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={step === "reject" || step === "refund" ? "destructive" : "default"}
            disabled={pending}
          >
            {pending ? "Saving..." : copy.submit}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function ReturnDetailDialog({ returnId, onClose }: { returnId: EntityId; onClose: () => void }) {
  const { t } = useI18n();
  const detailQuery = useReturnDetail(returnId);
  const permissions = useCurrentPermissions();
  const formatCurrency = useCurrencyFormatter();
  const [step, setStep] = useState<Step | null>(null);
  const row = detailQuery.data;
  const canApprove = canAccess(permissions, "orders", "approve");
  const canUpdate = canAccess(permissions, "orders", "update");

  const steps: Step[] = [];
  if (row?.status === "requested" && canApprove) steps.push("approve", "reject");
  if (row?.status === "approved" && canUpdate) steps.push("receive");
  if (row?.status === "received" && canApprove) steps.push("refund");

  return (
    <>
      <Dialog open title={row?.number ?? "Return"} onClose={onClose} className="max-w-2xl">
        {detailQuery.isError ? <ErrorState error={detailQuery.error} /> : null}
        {detailQuery.isLoading ? <Skeleton className="h-56 w-full" /> : null}
        {row ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                <Link
                  href={`/orders?order=${encodeURIComponent(row.order.id)}`}
                  className="font-medium text-primary hover:underline"
                >
                  {t("Order")} {row.order.number}
                </Link>
                <p className="text-muted-foreground">
                  {row.customerName} · {row.customerEmail}
                </p>
                <p className="text-muted-foreground">
                  {t("Requested")} {formatDateTime(row.createdAt)}
                </p>
              </div>
              <StatusBadge value={row.status} />
            </div>
            <div className="grid gap-2">
              {row.items.map((item) => (
                <VisualRow
                  key={item.orderItemId}
                  icon={PackageCheck}
                  title={item.name}
                  description={`${item.sku} x ${item.quantity}`}
                />
              ))}
            </div>
            <div className="rounded-lg bg-muted/40 p-3 text-sm">
              <p className="font-medium">
                {t("Reason")}: {t(RETURN_REASON_LABELS[row.reason] ?? row.reason)}
              </p>
              {row.comment ? <p className="mt-1 whitespace-pre-line">{row.comment}</p> : null}
            </div>
            {row.photos.length ? <PhotoList photos={row.photos} /> : null}
            {row.staffNote ? (
              <div className="rounded-lg border border-border p-3 text-sm">
                <p className="font-medium">{t("Your answer to the customer")}</p>
                <p className="mt-1 whitespace-pre-line">{row.staffNote}</p>
              </div>
            ) : null}
            {row.refunds.map((refund) => (
              <div key={refund.id} className="flex items-center justify-between gap-3 text-sm">
                <span>
                  {t("Refund")}: <strong>{formatCurrency(refund.amount)}</strong>
                </span>
                <StatusBadge value={refund.status} />
              </div>
            ))}
            {steps.length ? (
              <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                {steps.map((name) => (
                  <Button
                    key={name}
                    type="button"
                    variant={name === "reject" ? "outline" : name === "refund" ? "destructive" : "default"}
                    onClick={() => setStep(name)}
                  >
                    {stepCopy[name].submit}
                  </Button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
      {row && step ? <StepDialog row={row} step={step} onClose={() => setStep(null)} /> : null}
    </>
  );
}
