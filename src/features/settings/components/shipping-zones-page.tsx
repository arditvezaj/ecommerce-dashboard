"use client";

import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { LinkButton } from "@/components/shared/link-button";
import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { StatusBadge } from "@/components/shared/status-badge";
import { ShippingZoneForm } from "@/features/settings/components/shipping-zone-form";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import {
  useShippingMethods,
  useShippingZoneMutations,
  useShippingZones,
} from "@/features/settings/hooks/use-settings-overview";
import { useI18n } from "@/i18n/i18n-provider";
import { countryName } from "@/lib/countries";
import { useToastStore } from "@/stores/toast-store";
import type { ShippingRate, ShippingZone } from "@/types/domain";

const weightRange = (rate: ShippingRate) => {
  if (rate.maxWeightGrams) {
    return ` (${rate.minWeightGrams}–${rate.maxWeightGrams} g)`;
  }
  return rate.minWeightGrams ? ` (${rate.minWeightGrams}+ g)` : "";
};

export function ShippingZonesPage() {
  const { locale, t } = useI18n();
  const formatCurrency = useCurrencyFormatter();
  const zonesQuery = useShippingZones();
  const methodsQuery = useShippingMethods({
    page: 1,
    pageSize: 100,
    active: "all",
    sort: { field: "name", direction: "asc" },
  });
  const { save, remove } = useShippingZoneMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const [editing, setEditing] = useState<ShippingZone | "new" | null>(null);
  const [deleting, setDeleting] = useState<ShippingZone | null>(null);

  const columns = useMemo<readonly DataTableColumn<ShippingZone, string>[]>(
    () => [
      { id: "name", header: "Name", cell: (zone) => <span className="font-medium">{zone.name}</span> },
      {
        id: "countries",
        header: "Countries",
        cell: (zone) => (
          <div>
            <p>{zone.countries.map((code) => countryName(code, locale)).join(", ")}</p>
            <p className="line-clamp-1 text-xs text-muted-foreground">{zone.cities.join(", ")}</p>
          </div>
        ),
      },
      {
        id: "rates",
        header: "Rates",
        cell: (zone) => (
          <ul className="space-y-0.5 text-sm">
            {zone.rates.map((rate) => (
              <li key={rate.id}>
                {rate.shippingMethodName}
                {weightRange(rate)}: <strong>{formatCurrency(rate.price)}</strong>
              </li>
            ))}
          </ul>
        ),
      },
      { id: "status", header: "Status", cell: (zone) => <StatusBadge value={zone.active ? "active" : "inactive"} /> },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (zone) => (
          <div className="flex justify-end gap-2">
            <PermissionGate module="shipping" action="update">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(zone)}>
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate module="shipping" action="delete">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                onClick={() => setDeleting(zone)}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </PermissionGate>
          </div>
        ),
      },
    ],
    [formatCurrency, locale],
  );

  return (
    <RouteGuard module="shipping" action="view">
      <PageHeader
        title="Shipping zones"
        description="Delivery prices by country, city and parcel weight."
        actions={
          <>
            <LinkButton href="/settings/shipping">
              <ArrowLeft className="h-4 w-4" />
              {t("Transport methods")}
            </LinkButton>
            <PermissionGate module="shipping" action="create">
              <Button type="button" onClick={() => setEditing("new")}>
                <Plus className="h-4 w-4" />
                New zone
              </Button>
            </PermissionGate>
          </>
        }
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        {zonesQuery.isError ? <ErrorState error={zonesQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-2xl">
          <DataTable
            items={zonesQuery.data ?? []}
            columns={columns}
            getRowId={(zone) => zone.id}
            isLoading={zonesQuery.isLoading}
            emptyDescription="Without zones, every transport method costs its own price everywhere."
          />
        </div>
      </div>
      <Dialog
        open={editing !== null}
        title={editing === "new" ? "New shipping zone" : "Edit shipping zone"}
        onClose={() => setEditing(null)}
        className="max-w-4xl"
      >
        {editing ? (
          <ShippingZoneForm
            zone={editing === "new" ? undefined : editing}
            methods={methodsQuery.data?.data ?? []}
            pending={save.isPending}
            onCancel={() => setEditing(null)}
            onSubmit={(input) =>
              save.mutate(
                { id: editing === "new" ? undefined : editing.id, input },
                {
                  onSuccess: () => {
                    pushToast({ tone: "success", title: "Shipping zone saved" });
                    setEditing(null);
                  },
                },
              )
            }
          />
        ) : null}
      </Dialog>
      <ConfirmDialog
        open={deleting !== null}
        title="Delete shipping zone"
        description="Its delivery prices are removed. Orders already placed do not change."
        confirmLabel="Delete"
        destructive
        pending={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              pushToast({ tone: "success", title: "Shipping zone deleted" });
              setDeleting(null);
            },
          })
        }
      />
    </RouteGuard>
  );
}
