"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { CopyButton } from "@/components/shared/copy-button";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { MetricChip } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCurrentPermissions } from "@/features/auth/hooks/use-current-permissions";
import { useGiftCard, useGiftCardMutations, useGiftCards } from "@/features/gift-cards/hooks/use-gift-cards";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { useI18n } from "@/i18n/i18n-provider";
import { toDateInput } from "@/lib/date-range";
import { canAccess } from "@/lib/permissions";
import { formatDate, formatDateTime } from "@/lib/utils";
import { giftCardFormSchema, type GiftCardFormValues } from "@/schemas/gift-card";
import type { CreateGiftCardInput, GiftCardListRequest, GiftCardSortField } from "@/services/gift-cards-service";
import { useToastStore } from "@/stores/toast-store";
import type { CreatedGiftCard, EntityId, GiftCard } from "@/types/domain";

/** The card works through the whole chosen day. */
const endOfDay = (date: string) => `${date}T23:59:59.999Z`;
const isExpired = (card: GiftCard) => Boolean(card.expiresAt && new Date(card.expiresAt) < new Date());
const cardStatus = (card: GiftCard) => (!card.active ? "inactive" : isExpired(card) ? "expired" : "active");

function GiftCardForm({
  pending,
  onSubmit,
  onCancel,
}: {
  pending: boolean;
  onSubmit: (input: CreateGiftCardInput) => void;
  onCancel: () => void;
}) {
  const form = useForm<GiftCardFormValues>({
    resolver: zodResolver(giftCardFormSchema),
    defaultValues: { amount: 50, recipientName: "", recipientEmail: "", message: "", expiresAt: "" },
  });
  const errors = form.formState.errors;

  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit((values) =>
        onSubmit({
          amount: values.amount,
          recipientName: values.recipientName || undefined,
          recipientEmail: values.recipientEmail || undefined,
          message: values.message || undefined,
          expiresAt: values.expiresAt ? endOfDay(values.expiresAt) : undefined,
        }),
      )}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Amount" htmlFor="gift-amount" error={errors.amount?.message}>
          <Input id="gift-amount" type="number" min={1} step="0.01" {...form.register("amount", { valueAsNumber: true })} />
        </FormField>
        <FormField label="Expires on (optional)" htmlFor="gift-expires" error={errors.expiresAt?.message}>
          <Input id="gift-expires" type="date" min={toDateInput(new Date())} {...form.register("expiresAt")} />
        </FormField>
        <FormField label="Recipient name (optional)" htmlFor="gift-name" error={errors.recipientName?.message}>
          <Input id="gift-name" {...form.register("recipientName")} />
        </FormField>
        <FormField label="Recipient email (optional)" htmlFor="gift-email" error={errors.recipientEmail?.message}>
          <Input id="gift-email" type="email" {...form.register("recipientEmail")} />
        </FormField>
      </div>
      <FormField label="Message (optional)" htmlFor="gift-message" error={errors.message?.message}>
        <Textarea id="gift-message" {...form.register("message")} />
      </FormField>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Create gift card"}
        </Button>
      </div>
    </form>
  );
}

function GiftCardDetailDialog({ cardId, onClose }: { cardId: EntityId; onClose: () => void }) {
  const { t } = useI18n();
  const cardQuery = useGiftCard(cardId);
  const { update } = useGiftCardMutations();
  const permissions = useCurrentPermissions();
  const canUpdate = canAccess(permissions, "coupons", "update");
  const formatCurrency = useCurrencyFormatter();
  const pushToast = useToastStore((state) => state.pushToast);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [expiry, setExpiry] = useState<string | null>(null);
  const card = cardQuery.data;
  const savedExpiry = card?.expiresAt?.slice(0, 10) ?? "";

  return (
    <>
      <Dialog open title={card ? `•••• ${card.last4}` : "Gift card"} onClose={onClose} className="max-w-xl">
        {cardQuery.isError ? <ErrorState error={cardQuery.error} /> : null}
        {cardQuery.isLoading ? <Skeleton className="h-56 w-full" /> : null}
        {card ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <MetricChip label="Balance" value={formatCurrency(card.balance)} tone="teal" />
              <MetricChip label="Initial amount" value={formatCurrency(card.initialBalance)} tone="sky" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                {card.recipientName ? <p className="font-medium">{card.recipientName}</p> : null}
                {card.recipientEmail ? <p className="text-muted-foreground">{card.recipientEmail}</p> : null}
                <p className="text-muted-foreground">
                  {t("Created")} {formatDateTime(card.createdAt)}
                </p>
              </div>
              <StatusBadge value={cardStatus(card)} />
            </div>
            {card.message ? <p className="whitespace-pre-line rounded-lg bg-muted/40 p-3 text-sm">{card.message}</p> : null}
            <div>
              <p className="mb-2 text-sm font-medium">{t("History")}</p>
              <ul className="divide-y divide-border rounded-lg border border-border text-sm">
                {card.transactions.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span>
                      {entry.orderId ? (
                        <Link
                          href={`/orders?order=${encodeURIComponent(entry.orderId)}`}
                          className="font-medium text-primary hover:underline"
                        >
                          {entry.note || t("Order")}
                        </Link>
                      ) : (
                        entry.note || t("Gift card")
                      )}
                      <span className="block text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
                    </span>
                    <span className="font-medium tabular-nums">{formatCurrency(entry.amount)}</span>
                  </li>
                ))}
                {card.transactions.length === 0 ? (
                  <li className="px-3 py-2 text-muted-foreground">{t("Not used yet.")}</li>
                ) : null}
              </ul>
            </div>
            {canUpdate ? (
              <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
                <div className="flex items-end gap-2">
                  <FormField label="Expires on (optional)" htmlFor="card-expiry">
                    <Input
                      id="card-expiry"
                      type="date"
                      value={expiry ?? savedExpiry}
                      onChange={(event) => setExpiry(event.target.value)}
                    />
                  </FormField>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={update.isPending || expiry === null || expiry === savedExpiry}
                    onClick={() =>
                      update.mutate(
                        { id: card.id, input: { expiresAt: expiry ? endOfDay(expiry) : null } },
                        {
                          onSuccess: () => {
                            setExpiry(null);
                            pushToast({ tone: "success", title: "Gift card updated" });
                          },
                        },
                      )
                    }
                  >
                    Save
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className={
                    card.active ? "border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft" : undefined
                  }
                  disabled={update.isPending}
                  onClick={() => setConfirmOpen(true)}
                >
                  {card.active ? "Deactivate" : "Activate"}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
      {card ? (
        <ConfirmDialog
          open={confirmOpen}
          title={card.active ? "Deactivate gift card" : "Activate gift card"}
          description={
            card.active
              ? "Customers can no longer pay with this card until you activate it again."
              : "Customers can pay with this card again."
          }
          confirmLabel={card.active ? "Deactivate" : "Activate"}
          destructive={card.active}
          pending={update.isPending}
          onClose={() => setConfirmOpen(false)}
          onConfirm={() =>
            update.mutate(
              { id: card.id, input: { active: !card.active } },
              {
                onSuccess: () => {
                  setConfirmOpen(false);
                  pushToast({ tone: "success", title: "Gift card updated" });
                },
              },
            )
          }
        />
      ) : null}
    </>
  );
}

export function GiftCardsPage() {
  const { t } = useI18n();
  const formatCurrency = useCurrencyFormatter();
  const [request, setRequest] = useState<GiftCardListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    active: "all",
    sort: { field: "createdAt", direction: "desc" },
  });
  const [formOpen, setFormOpen] = useState(false);
  const [created, setCreated] = useState<CreatedGiftCard | null>(null);
  const [selectedId, setSelectedId] = useState<EntityId | null>(null);
  const cardsQuery = useGiftCards(request);
  const { create } = useGiftCardMutations();

  const columns = useMemo<readonly DataTableColumn<GiftCard, GiftCardSortField>[]>(
    () => [
      { id: "code", header: "Gift card", cell: (card) => <span className="font-medium">•••• {card.last4}</span> },
      {
        id: "recipient",
        header: "Recipient",
        cell: (card) => (
          <div>
            <p>{card.recipientName ?? "–"}</p>
            <p className="text-xs text-muted-foreground">{card.recipientEmail}</p>
          </div>
        ),
      },
      {
        id: "balance",
        header: "Balance",
        cell: (card) => (
          <span className="tabular-nums">
            {formatCurrency(card.balance)} / {formatCurrency(card.initialBalance)}
          </span>
        ),
      },
      { id: "status", header: "Status", cell: (card) => <StatusBadge value={cardStatus(card)} /> },
      { id: "expires", header: "Expires", cell: (card) => (card.expiresAt ? formatDate(card.expiresAt) : "–") },
      { id: "created", header: "Created", sortable: "createdAt", cell: (card) => formatDate(card.createdAt) },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (card) => (
          <Button type="button" variant="outline" size="sm" onClick={() => setSelectedId(card.id)}>
            <Eye className="h-4 w-4" />
            Details
          </Button>
        ),
      },
    ],
    [formatCurrency],
  );

  return (
    <RouteGuard module="coupons" action="view">
      <PageHeader
        title="Gift cards"
        description="Cards customers pay with at checkout, with their balance and history."
        actions={
          <PermissionGate module="coupons" action="create">
            <Button type="button" onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4" />
              New gift card
            </Button>
          </PermissionGate>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="surface-panel grid gap-3 rounded-2xl p-4 sm:grid-cols-[minmax(0,1fr)_minmax(180px,auto)]">
          <Input
            placeholder="Search last 4 characters or recipient..."
            aria-label="Search last 4 characters or recipient..."
            value={request.search ?? ""}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            aria-label="Status"
            value={request.active}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                active: event.target.value as GiftCardListRequest["active"],
                page: 1,
              }))
            }
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>
        {cardsQuery.isError ? <ErrorState error={cardsQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={cardsQuery.data?.data ?? []}
            columns={columns}
            getRowId={(card) => card.id}
            isLoading={cardsQuery.isLoading}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
          />
          {cardsQuery.data ? (
            <Pagination
              meta={cardsQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      <Dialog
        open={formOpen}
        title="New gift card"
        description="With an email address, the card is also emailed to the recipient."
        onClose={() => setFormOpen(false)}
        className="max-w-xl"
      >
        {formOpen ? (
          <GiftCardForm
            pending={create.isPending}
            onCancel={() => setFormOpen(false)}
            onSubmit={(input) =>
              create.mutate(input, {
                onSuccess: (card) => {
                  setFormOpen(false);
                  setCreated(card);
                },
              })
            }
          />
        ) : null}
      </Dialog>
      <Dialog
        open={Boolean(created)}
        title="Gift card created"
        description="Copy the code now. It is shown only this once and cannot be looked up later."
        onClose={() => setCreated(null)}
        className="max-w-md"
      >
        {created ? (
          <div className="space-y-4">
            <p className="select-all break-all rounded-lg border border-border bg-muted/40 p-4 text-center font-mono text-lg font-semibold">
              {created.code}
            </p>
            <p className="text-sm text-muted-foreground">
              {formatCurrency(created.initialBalance)}
              {created.recipientEmail
                ? ` · ${t(created.emailed ? "Emailed to the recipient." : "The email could not be sent. Give the code to the recipient yourself.")}`
                : null}
            </p>
            <div className="flex justify-end gap-2">
              <CopyButton value={created.code} label="Copy code" />
              <Button type="button" onClick={() => setCreated(null)}>
                Done
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
      {selectedId ? <GiftCardDetailDialog cardId={selectedId} onClose={() => setSelectedId(null)} /> : null}
    </RouteGuard>
  );
}
