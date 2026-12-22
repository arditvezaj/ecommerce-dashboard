"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { AssigneeSelect } from "@/components/shared/assignee-select";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { PermissionGate } from "@/components/shared/permission-gate";
import { PhotoList } from "@/components/shared/photo-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCan } from "@/features/auth/hooks/use-current-permissions";
import { useSupportMutations, useSupportTicket } from "@/features/support/hooks/use-support";
import { useI18n } from "@/i18n/i18n-provider";
import { cn, formatDateTime } from "@/lib/utils";
import { useToastStore } from "@/stores/toast-store";
import type { EntityId, SupportTicketDetail, SupportTicketStatus } from "@/types/domain";

function Conversation({ ticket }: { ticket: SupportTicketDetail }) {
  const { t } = useI18n();
  const listRef = useRef<HTMLOListElement>(null);

  // Open at the newest message, and follow new ones.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [ticket.messages.length]);

  return (
    <ol
      ref={listRef}
      tabIndex={0}
      aria-label={t("Conversation")}
      className="max-h-[45vh] space-y-3 overflow-y-auto rounded-lg border border-border p-3"
    >
      {ticket.messages.map((message) => (
        <li key={message.id} className={cn("flex", message.staffId && "justify-end")}>
          <div
            className={cn(
              "max-w-[85%] space-y-2 rounded-lg px-3 py-2 text-sm",
              message.staffId ? "bg-primary/10" : "bg-muted",
            )}
          >
            <p className="text-xs text-muted-foreground">
              {message.staffId ? (message.staffName ?? t("Staff")) : ticket.customer.name} ·{" "}
              {formatDateTime(message.createdAt)}
            </p>
            <p className="whitespace-pre-line break-words">{message.body}</p>
            {message.images.length ? <PhotoList photos={message.images} /> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function SupportTicketDialog({ ticketId, onClose }: { ticketId: EntityId; onClose: () => void }) {
  const { t } = useI18n();
  const ticketQuery = useSupportTicket(ticketId);
  const { reply, update } = useSupportMutations();
  const canUpdate = useCan("support", "update");
  const pushToast = useToastStore((state) => state.pushToast);
  const [message, setMessage] = useState("");
  const ticket = ticketQuery.data;
  const text = message.trim();

  return (
    <Dialog open title={ticket?.number ?? "Support request"} description={ticket?.subject} onClose={onClose}>
      {ticketQuery.isError ? <ErrorState error={ticketQuery.error} /> : null}
      {ticketQuery.isLoading ? <Skeleton className="h-72 w-full" /> : null}
      {ticket ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 text-sm">
            <div>
              <p className="font-medium">{ticket.customer.name}</p>
              <p className="text-muted-foreground">
                {[ticket.customer.email, ticket.customer.phone].filter(Boolean).join(" · ")}
              </p>
              {ticket.order ? (
                <PermissionGate module="orders" action="view" fallback={<p>{ticket.order.number}</p>}>
                  <Link
                    href={`/orders?order=${encodeURIComponent(ticket.order.id)}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {t("Order")} {ticket.order.number}
                  </Link>
                </PermissionGate>
              ) : null}
            </div>
            <StatusBadge value={ticket.status} />
          </div>
          {canUpdate ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                aria-label="Status"
                value={ticket.status}
                disabled={update.isPending || reply.isPending}
                onChange={(event) =>
                  update.mutate(
                    { id: ticket.id, input: { status: event.target.value as SupportTicketStatus } },
                    { onSuccess: () => pushToast({ tone: "success", title: "Support request updated" }) },
                  )
                }
              >
                <option value="open">Open</option>
                <option value="waiting_customer">Waiting for the customer</option>
                <option value="closed">Closed</option>
              </Select>
              <AssigneeSelect
                assignedId={ticket.assignedToId}
                disabled={update.isPending}
                onAssign={(assignedToId) =>
                  update.mutate(
                    { id: ticket.id, input: { assignedToId } },
                    { onSuccess: () => pushToast({ tone: "success", title: "Support request updated" }) },
                  )
                }
              />
            </div>
          ) : null}
          <Conversation ticket={ticket} />
          {canUpdate ? (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                reply.mutate(
                  { id: ticket.id, message: text },
                  {
                    onSuccess: () => {
                      setMessage("");
                      pushToast({ tone: "success", title: "Reply sent" });
                    },
                  },
                );
              }}
            >
              <FormField label="Reply to the customer" htmlFor="support-reply">
                <Textarea
                  id="support-reply"
                  rows={4}
                  maxLength={5000}
                  value={message}
                  disabled={reply.isPending}
                  onChange={(event) => setMessage(event.target.value)}
                />
              </FormField>
              <div className="flex justify-end">
                <Button type="submit" disabled={!text || reply.isPending || update.isPending}>
                  {reply.isPending ? "Sending..." : "Send reply"}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
