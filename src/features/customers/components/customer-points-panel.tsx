"use client";

import { Award } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { PermissionGate } from "@/components/shared/permission-gate";
import { SectionPanel } from "@/components/shared/section-panel";
import { useCustomerMutations, useCustomerPoints } from "@/features/customers/hooks/use-customers";
import { useI18n } from "@/i18n/i18n-provider";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";
import { useToastStore } from "@/stores/toast-store";
import type { EntityId } from "@/types/domain";

const typeLabels: Record<string, string> = {
  earn: "Earned with an order",
  redeem: "Spent on an order",
  return: "Given back",
  reverse: "Taken back",
  referral: "Referral bonus",
  adjust: "Changed by staff",
};

export function CustomerPointsPanel({ customerId }: { customerId: EntityId }) {
  const { t } = useI18n();
  const pointsQuery = useCustomerPoints(customerId);
  const { adjustPoints } = useCustomerMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const [points, setPoints] = useState("");
  const [note, setNote] = useState("");
  const change = Number(points);
  const valid = /^-?\d{1,6}$/.test(points) && change !== 0 && note.trim() !== "";

  return (
    <SectionPanel title="Loyalty points" icon={Award} tone="teal">
      <div className="space-y-4 p-4 text-sm">
        {pointsQuery.isError ? <ErrorState error={pointsQuery.error} /> : null}
        {pointsQuery.data ? (
          <>
            <p>
              {t("Balance")}: <strong className="text-lg">{formatNumber(pointsQuery.data.points)}</strong>
            </p>
            <ul className="max-h-56 divide-y divide-border overflow-y-auto rounded-lg border border-border">
              {pointsQuery.data.history.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span>
                    {t(typeLabels[entry.type ?? ""] ?? "Loyalty points")}
                    {entry.note ? <span className="text-muted-foreground"> · {entry.note}</span> : null}
                    <span className="block text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
                  </span>
                  <span className={cn("font-medium tabular-nums", entry.points < 0 ? "text-danger" : "text-success")}>
                    {entry.points > 0 ? "+" : ""}
                    {formatNumber(entry.points)}
                  </span>
                </li>
              ))}
              {pointsQuery.data.history.length === 0 ? (
                <li className="px-3 py-2 text-muted-foreground">{t("No points yet.")}</li>
              ) : null}
            </ul>
            <PermissionGate module="users" action="update">
              <form
                className="grid items-end gap-3 sm:grid-cols-[140px_minmax(0,1fr)_auto]"
                onSubmit={(event) => {
                  event.preventDefault();
                  adjustPoints.mutate(
                    { customerId, points: change, note: note.trim() },
                    {
                      onSuccess: () => {
                        setPoints("");
                        setNote("");
                        pushToast({ tone: "success", title: "Points updated" });
                      },
                    },
                  );
                }}
              >
                <FormField label="Add or remove (-)" htmlFor="points-change">
                  <Input
                    id="points-change"
                    type="number"
                    step={1}
                    value={points}
                    onChange={(event) => setPoints(event.target.value)}
                  />
                </FormField>
                <FormField label="Reason" htmlFor="points-note">
                  <Input id="points-note" maxLength={200} value={note} onChange={(event) => setNote(event.target.value)} />
                </FormField>
                <Button type="submit" disabled={!valid || adjustPoints.isPending}>
                  {adjustPoints.isPending ? "Saving..." : "Change points"}
                </Button>
              </form>
            </PermissionGate>
          </>
        ) : null}
      </div>
    </SectionPanel>
  );
}
