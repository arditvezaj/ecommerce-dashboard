"use client";

import {
  ClipboardList,
  Download,
  Eye,
  MapPin,
  Pencil,
  UserCheck,
  UserRound,
  UserX,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RouteGuard } from "@/components/shared/route-guard";
import { MetricChip, SectionPanel, VisualRow } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { CustomerForm } from "@/features/customers/components/customer-form";
import {
  useCustomerDetail,
  useCustomerMutations,
  useCustomers,
} from "@/features/customers/hooks/use-customers";
import { useI18n } from "@/i18n/i18n-provider";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { downloadCsvExport, formatDate, formatDateTime, formatNumber } from "@/lib/utils";
import { useToastStore } from "@/stores/toast-store";
import type { CustomerListRequest, CustomerSortField } from "@/services/customers-service";
import type { AccountStatus, Customer, CustomerAddress, EntityId } from "@/types/domain";

const accountStatuses: Array<AccountStatus | "all"> = ["all", "active", "suspended", "deactivated"];

function formatAddress(address: CustomerAddress) {
  return [address.line1, address.line2, address.city, address.region, address.postalCode, address.country]
    .filter(Boolean)
    .join(", ");
}

export function CustomersPage() {
  const [request, setRequest] = useState<CustomerListRequest>({
    page: 1,
    pageSize: 10,
    search: "",
    accountStatus: "all",
    sort: { field: "createdAt", direction: "desc" },
  });
  const [editingCustomer, setEditingCustomer] = useState<Customer | undefined>();
  const [detailCustomerId, setDetailCustomerId] = useState<EntityId | undefined>();
  const customersQuery = useCustomers(request);
  const detailQuery = useCustomerDetail(detailCustomerId);
  const mutations = useCustomerMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const { t } = useI18n();
  const formatCurrency = useCurrencyFormatter();

  const columns = useMemo<readonly DataTableColumn<Customer, CustomerSortField>[]>(
    () => [
      {
        id: "name",
        header: "Customer",
        sortable: "name",
        cell: (customer) => (
          <div>
            <p className="font-medium">{customer.name}</p>
            <p className="text-xs text-muted-foreground">{customer.email}</p>
          </div>
        ),
      },
      {
        id: "type",
        header: "Account",
        cell: (customer) =>
          customer.registered ? <Badge tone="info">App account</Badge> : <Badge>Guest</Badge>,
      },
      {
        id: "status",
        header: "Status",
        sortable: "accountStatus",
        cell: (customer) => <StatusBadge value={customer.accountStatus} />,
      },
      {
        id: "orders",
        header: "Orders",
        sortable: "orderCount",
        cell: (customer) => formatNumber(customer.orderCount),
      },
      {
        id: "spent",
        header: "Total spent",
        cell: (customer) => formatCurrency(customer.totalSpent),
      },
      {
        id: "lastLogin",
        header: "Last login",
        sortable: "lastLoginAt",
        cell: (customer) => (customer.lastLoginAt ? formatDateTime(customer.lastLoginAt) : "Never"),
      },
      {
        id: "joined",
        header: "Joined",
        sortable: "createdAt",
        cell: (customer) => formatDate(customer.createdAt),
      },
      {
        id: "actions",
        header: "Actions",
        className: "text-right",
        cell: (customer) => (
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDetailCustomerId(customer.id)}>
              <Eye className="h-4 w-4" />
              View
            </Button>
            <PermissionGate module="users" action="update">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditingCustomer(customer)}>
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={mutations.setAccountStatus.isPending}
                className={
                  customer.accountStatus === "active"
                    ? "border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/35 dark:text-red-200 dark:hover:bg-red-950/60"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100 dark:border-emerald-900/70 dark:bg-emerald-950/35 dark:text-emerald-200 dark:hover:bg-emerald-950/60"
                }
                onClick={() =>
                  mutations.setAccountStatus.mutate(
                    {
                      customerId: customer.id,
                      accountStatus: customer.accountStatus === "active" ? "suspended" : "active",
                    },
                    {
                      onSuccess: (updated) =>
                        pushToast({
                          tone: "success",
                          title: updated.accountStatus === "active" ? "Customer activated" : "Customer suspended",
                          description:
                            updated.accountStatus === "active"
                              ? undefined
                              : "They have been signed out of the mobile app.",
                        }),
                    },
                  )
                }
              >
                {customer.accountStatus === "active" ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                {customer.accountStatus === "active" ? "Suspend" : "Activate"}
              </Button>
            </PermissionGate>
          </div>
        ),
      },
    ],
    [formatCurrency, mutations.setAccountStatus, pushToast],
  );

  const exportCustomers = () => {
    mutations.exportCustomers.mutate(request, {
      onSuccess: (exportFile) => {
        downloadCsvExport(exportFile, "customers.csv");
        pushToast({ tone: "success", title: "Customers exported" });
      },
    });
  };

  const detail = detailQuery.data;

  return (
    <RouteGuard module="users" action="view">
      <PageHeader
        title="Customers"
        description="Shoppers from the mobile app and storefront: accounts, order history, addresses, and access."
        actions={
          <PermissionGate module="users" action="export">
            <Button
              type="button"
              variant="outline"
              onClick={exportCustomers}
              disabled={mutations.exportCustomers.isPending}
            >
              <Download className="h-4 w-4" />
              {mutations.exportCustomers.isPending ? "Exporting..." : "Export CSV"}
            </Button>
          </PermissionGate>
        }
      />
      <div className="space-y-4 p-4 sm:p-6">
        <div className="surface-panel grid gap-3 rounded-lg p-4 md:grid-cols-[minmax(220px,1fr)_220px]">
          <Input
            placeholder="Search name, email, phone..."
            value={request.search}
            onChange={(event) => setRequest((current) => ({ ...current, search: event.target.value, page: 1 }))}
          />
          <Select
            value={request.accountStatus}
            onChange={(event) =>
              setRequest((current) => ({
                ...current,
                accountStatus: event.target.value as AccountStatus | "all",
                page: 1,
              }))
            }
          >
            {accountStatuses.map((status) => (
              <option key={status} value={status}>
                {status === "all" ? "All statuses" : status}
              </option>
            ))}
          </Select>
        </div>
        {customersQuery.isError ? <ErrorState error={customersQuery.error} /> : null}
        <div className="surface-panel overflow-hidden rounded-lg">
          <DataTable
            items={customersQuery.data?.data ?? []}
            columns={columns}
            getRowId={(customer) => customer.id}
            isLoading={customersQuery.isLoading}
            sort={request.sort}
            onSortChange={(sort) => setRequest((current) => ({ ...current, sort, page: 1 }))}
          />
          {customersQuery.data ? (
            <Pagination
              meta={customersQuery.data.meta}
              onPageChange={(page) => setRequest((current) => ({ ...current, page }))}
            />
          ) : null}
        </div>
      </div>
      <Dialog open={Boolean(editingCustomer)} title="Edit customer" onClose={() => setEditingCustomer(undefined)}>
        {editingCustomer ? (
          <CustomerForm
            customer={editingCustomer}
            pending={mutations.updateCustomer.isPending}
            onCancel={() => setEditingCustomer(undefined)}
            onSubmit={async (input) => {
              await mutations.updateCustomer.mutateAsync({ customerId: editingCustomer.id, input });
              pushToast({ tone: "success", title: "Customer updated" });
              setEditingCustomer(undefined);
            }}
          />
        ) : null}
      </Dialog>
      <Dialog
        open={Boolean(detailCustomerId)}
        title="Customer details"
        onClose={() => setDetailCustomerId(undefined)}
        className="max-w-2xl"
      >
        {detailQuery.isError ? <ErrorState error={detailQuery.error} /> : null}
        {detailQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : null}
        {detail ? (
          <div className="space-y-4">
            <SectionPanel title={detail.name} description={detail.email} icon={UserRound} tone="sky">
              <div className="grid gap-3 p-4 sm:grid-cols-2">
                <MetricChip label="Status" value={t(detail.accountStatus)} tone="sky" />
                <MetricChip label="Phone" value={detail.phone || "-"} tone="sky" />
                <MetricChip label="Orders" value={formatNumber(detail.stats.orderCount)} tone="teal" />
                <MetricChip label="Total spent" value={formatCurrency(detail.stats.totalSpent)} tone="teal" />
                <MetricChip
                  label="Last order"
                  value={detail.stats.lastOrderAt ? formatDate(detail.stats.lastOrderAt) : "-"}
                  tone="indigo"
                />
                <MetricChip
                  label="Last login"
                  value={detail.lastLoginAt ? formatDateTime(detail.lastLoginAt) : t("Never")}
                  tone="indigo"
                />
              </div>
            </SectionPanel>
            <SectionPanel title="Addresses" icon={MapPin} tone="amber">
              <div className="grid gap-3 p-4">
                {detail.addresses.map((address) => (
                  <VisualRow
                    key={address.id}
                    icon={MapPin}
                    tone="amber"
                    title={`${address.label ? `${address.label} - ` : ""}${address.name}${address.isDefault ? ` (${t("Default")})` : ""}`}
                    description={formatAddress(address)}
                  />
                ))}
                {detail.addresses.length === 0 ? (
                  <p className="p-3 text-sm text-muted-foreground">{t("No saved addresses.")}</p>
                ) : null}
              </div>
            </SectionPanel>
            <SectionPanel title="Recent orders" icon={ClipboardList} tone="indigo">
              <div className="grid gap-3 p-4">
                {detail.recentOrders.map((order) => (
                  <VisualRow
                    key={order.id}
                    icon={ClipboardList}
                    tone="indigo"
                    title={`${order.orderNumber} / ${formatCurrency(order.total)}`}
                    description={`${t(order.status)} / ${t(order.paymentStatus)} / ${formatDateTime(order.createdAt)}`}
                  />
                ))}
                {detail.recentOrders.length === 0 ? (
                  <p className="p-3 text-sm text-muted-foreground">{t("No orders yet.")}</p>
                ) : null}
              </div>
            </SectionPanel>
          </div>
        ) : null}
      </Dialog>
    </RouteGuard>
  );
}
