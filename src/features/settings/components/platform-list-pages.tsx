"use client";

import { useState } from "react";
import type { DataTableColumn } from "@/components/shared/data-table";
import { LinkButton } from "@/components/shared/link-button";
import { StatusBadge } from "@/components/shared/status-badge";
import { PlatformListPage } from "@/features/settings/components/platform-list-page";
import {
  PaymentMethodForm,
  ShippingMethodForm,
  TaxRuleForm,
} from "@/features/settings/components/platform-setting-forms";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import {
  usePaymentMethods,
  useSettingsMutations,
  useShippingMethods,
  useTaxRules,
} from "@/features/settings/hooks/use-settings-overview";
import { useI18n } from "@/i18n/i18n-provider";
import { countryName } from "@/lib/countries";
import { formatDate, formatPercent } from "@/lib/utils";
import type {
  PaymentMethodSortField,
  PlatformListRequest,
  ShippingMethodSortField,
  TaxRuleSortField,
} from "@/services/settings-service";
import type { PaymentMethod, ShippingMethod, TaxRule } from "@/types/domain";

const initialRequest = {
  page: 1,
  pageSize: 10,
  search: "",
  active: "all",
  sort: { field: "name", direction: "asc" },
} as const;

const nameColumn = {
  id: "name",
  header: "Name",
  sortable: "name" as const,
  cell: (item: { name: string }) => <span className="font-medium">{item.name}</span>,
};

const trailingColumns: DataTableColumn<{ active: boolean; updatedAt: string }, "active" | "updatedAt">[] = [
  {
    id: "status",
    header: "Status",
    sortable: "active",
    cell: (item) => <StatusBadge value={item.active ? "active" : "inactive"} />,
  },
  {
    id: "updated",
    header: "Updated",
    sortable: "updatedAt",
    cell: (item) => formatDate(item.updatedAt),
  },
];

function CountryLabel({ code }: { code: string }) {
  const { locale } = useI18n();
  return <>{countryName(code, locale)}</>;
}

const taxColumns: DataTableColumn<TaxRule, TaxRuleSortField>[] = [
  nameColumn,
  { id: "country", header: "Country", cell: (tax) => (tax.country ? <CountryLabel code={tax.country} /> : "-") },
  { id: "region", header: "Region", sortable: "region", cell: (tax) => tax.region || "-" },
  { id: "taxClass", header: "Tax class", cell: (tax) => tax.taxClass ?? "standard" },
  { id: "rate", header: "Rate", sortable: "rate", cell: (tax) => formatPercent(tax.rate) },
  ...trailingColumns,
];

const paymentColumns: DataTableColumn<PaymentMethod, PaymentMethodSortField>[] = [
  nameColumn,
  { id: "provider", header: "Provider", sortable: "provider", cell: (method) => method.provider || "-" },
  ...trailingColumns,
];

export function TaxesPage() {
  const [request, setRequest] = useState<PlatformListRequest<TaxRuleSortField>>(initialRequest);
  const query = useTaxRules(request);
  const { createTaxRule, updateTaxRule, deleteTaxRule } = useSettingsMutations();

  return (
    <PlatformListPage
      module="taxes"
      labels={{
        title: "Taxes",
        description: "Regional rules applied during checkout.",
        searchPlaceholder: "Search taxes...",
        create: "New tax",
        createTitle: "Create tax rule",
        editTitle: "Edit tax rule",
        dialogDescription: "Tax rules are applied to matching checkout regions.",
        created: "Tax rule created",
        updated: "Tax rule updated",
      }}
      columns={taxColumns}
      request={request}
      onRequestChange={setRequest}
      query={query}
      onCreate={createTaxRule.mutateAsync}
      onUpdate={(taxRuleId, input) => updateTaxRule.mutateAsync({ taxRuleId, input })}
      onDelete={(taxRuleId) => deleteTaxRule.mutateAsync(taxRuleId)}
      deleting={deleteTaxRule.isPending}
      renderForm={({ item, onSubmit, onCancel }) => (
        <TaxRuleForm taxRule={item} onSubmit={onSubmit} onCancel={onCancel} />
      )}
    />
  );
}

export function ShippingMethodsPage() {
  const [request, setRequest] = useState<PlatformListRequest<ShippingMethodSortField>>(initialRequest);
  const query = useShippingMethods(request);
  const { createShippingMethod, updateShippingMethod, deleteShippingMethod } = useSettingsMutations();
  const { t } = useI18n();
  const formatCurrency = useCurrencyFormatter();

  const columns: DataTableColumn<ShippingMethod, ShippingMethodSortField>[] = [
    nameColumn,
    {
      id: "estimatedDays",
      header: "Estimated delivery",
      sortable: "estimatedDays",
      cell: (method) => method.estimatedDays || "-",
    },
    { id: "price", header: "Price", sortable: "price", cell: (method) => formatCurrency(method.price) },
    ...trailingColumns,
  ];

  return (
    <PlatformListPage
      module="shipping"
      labels={{
        title: "Transport methods",
        description: "Fulfilment and delivery methods available to customers.",
        searchPlaceholder: "Search transport methods...",
        create: "New transport",
        createTitle: "Create transport method",
        editTitle: "Edit transport method",
        dialogDescription: "Transport methods define delivery labels, prices, and estimates.",
        created: "Transport method created",
        updated: "Transport method updated",
      }}
      actions={<LinkButton href="/settings/shipping-zones">{t("Shipping zones")}</LinkButton>}
      columns={columns}
      request={request}
      onRequestChange={setRequest}
      query={query}
      onCreate={createShippingMethod.mutateAsync}
      onUpdate={(methodId, input) => updateShippingMethod.mutateAsync({ methodId, input })}
      onDelete={(methodId) => deleteShippingMethod.mutateAsync(methodId)}
      deleting={deleteShippingMethod.isPending}
      renderForm={({ item, onSubmit, onCancel }) => (
        <ShippingMethodForm method={item} onSubmit={onSubmit} onCancel={onCancel} />
      )}
    />
  );
}

export function PaymentMethodsPage() {
  const [request, setRequest] = useState<PlatformListRequest<PaymentMethodSortField>>(initialRequest);
  const query = usePaymentMethods(request);
  const { createPaymentMethod, updatePaymentMethod, deletePaymentMethod } = useSettingsMutations();

  return (
    <PlatformListPage
      module="payments"
      labels={{
        title: "Payment methods",
        description: "Configured payment providers and status.",
        searchPlaceholder: "Search payment methods...",
        create: "New payment",
        createTitle: "Create payment method",
        editTitle: "Edit payment method",
        dialogDescription: "Payment methods define checkout payment providers.",
        created: "Payment method created",
        updated: "Payment method updated",
      }}
      columns={paymentColumns}
      request={request}
      onRequestChange={setRequest}
      query={query}
      onCreate={createPaymentMethod.mutateAsync}
      onUpdate={(methodId, input) => updatePaymentMethod.mutateAsync({ methodId, input })}
      onDelete={(methodId) => deletePaymentMethod.mutateAsync(methodId)}
      deleting={deletePaymentMethod.isPending}
      renderForm={({ item, onSubmit, onCancel }) => (
        <PaymentMethodForm method={item} onSubmit={onSubmit} onCancel={onCancel} />
      )}
    />
  );
}
