"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, PackageCheck, ReceiptText, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { linesAreValid, ProductLinesEditor, type ProductLine } from "@/components/shared/product-lines";
import { RouteGuard } from "@/components/shared/route-guard";
import { SectionPanel } from "@/components/shared/section-panel";
import { useCan } from "@/features/auth/hooks/use-current-permissions";
import { useCustomerDetail, useCustomers } from "@/features/customers/hooks/use-customers";
import {
  addressToValues,
  OrderAddressFields,
  valuesToAddress,
} from "@/features/orders/components/order-address-fields";
import { useCheckoutOptions, useOrderMutations, useQuote, useShippingOptions } from "@/features/orders/hooks/use-orders";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { useI18n } from "@/i18n/i18n-provider";
import { createOrderSchema, type CreateOrderValues, type OrderAddressValues } from "@/schemas/order";
import type { QuoteRequest } from "@/services/store-service";
import { useToastStore } from "@/stores/toast-store";
import type { Customer, EntityId } from "@/types/domain";

/** Finds an existing customer by name or email. */
function CustomerPicker({ onPick }: { onPick: (customer: Customer) => void }) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const customersQuery = useCustomers({ page: 1, pageSize: 6, search: useDebouncedValue(search.trim()) });

  return (
    <div className="space-y-2">
      <Input
        type="search"
        placeholder="Search customers by name or email..."
        aria-label="Search customers by name or email..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
          }
        }}
      />
      {customersQuery.isError ? <ErrorState error={customersQuery.error} /> : null}
      {search.trim() && customersQuery.data ? (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {customersQuery.data.data.map((customer) => (
            <li key={customer.id}>
              <button
                type="button"
                className="w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => onPick(customer)}
              >
                <span className="block font-medium">{customer.name}</span>
                <span className="block text-xs text-muted-foreground">{customer.email}</span>
              </button>
            </li>
          ))}
          {customersQuery.data.data.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">{t("No customers found.")}</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

function SavedAddresses({ customerId, onPick }: { customerId: EntityId; onPick: (address: OrderAddressValues) => void }) {
  const { t } = useI18n();
  const detailQuery = useCustomerDetail(customerId);
  const addresses = detailQuery.data?.addresses ?? [];
  if (!addresses.length) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">{t("Saved addresses")}:</span>
      {addresses.map((address) => (
        <Button key={address.id} type="button" variant="outline" size="sm" onClick={() => onPick(addressToValues(address))}>
          {[address.label, address.line1, address.city].filter(Boolean).join(", ")}
        </Button>
      ))}
    </div>
  );
}

/** Orders taken by phone or at the counter, priced like the shop and paid offline. */
export function CreateOrderPage() {
  return (
    <RouteGuard module="orders" action="create">
      <PageHeader
        title="Create order"
        description="For orders by phone or at the counter. Prices, discounts and stock work as in the shop."
      />
      <CreateOrderForm />
    </RouteGuard>
  );
}

function CreateOrderForm() {
  const { t } = useI18n();
  const router = useRouter();
  const pushToast = useToastStore((state) => state.pushToast);
  const formatCurrency = useCurrencyFormatter();
  const canSearchCustomers = useCan("users", "view");
  const { createOrder } = useOrderMutations();
  const optionsQuery = useCheckoutOptions();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [lines, setLines] = useState<ProductLine[]>([]);
  const [linesError, setLinesError] = useState(false);
  const form = useForm<CreateOrderValues>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      customerMode: canSearchCustomers ? "customer" : "contact",
      customerId: "",
      name: "",
      email: "",
      phone: "",
      shippingAddress: addressToValues(),
      shippingMethodId: "",
      paymentMethodId: "",
      couponCode: "",
      note: "",
    },
  });
  const errors = form.formState.errors;
  const customerMode = useWatch({ control: form.control, name: "customerMode" });
  const [country, city, shippingMethodId, couponCode] = useWatch({
    control: form.control,
    name: ["shippingAddress.country", "shippingAddress.city", "shippingMethodId", "couponCode"],
  });
  const validLines = linesAreValid(lines);

  useUnsavedChanges((form.formState.isDirty || lines.length > 0) && !createOrder.isPending && !createOrder.isSuccess);

  const items = lines.map((line) => ({
    productId: line.productId,
    variantId: line.variantId ?? undefined,
    quantity: line.quantity,
  }));
  // Debounced as text: the shop's price endpoints allow 60 requests a minute.
  const requestText = useDebouncedValue(
    validLines ? JSON.stringify({ items, country: country || undefined, city: city.trim() || undefined }) : null,
  );
  const couponText = useDebouncedValue(couponCode.trim());
  const shippingRequest = requestText ? (JSON.parse(requestText) as QuoteRequest) : null;
  const shippingQuery = useShippingOptions(shippingRequest);
  const quoteQuery = useQuote(
    shippingRequest
      ? { ...shippingRequest, shippingMethodId: shippingMethodId || undefined, couponCode: couponText || undefined }
      : null,
  );
  const quote = validLines ? quoteQuery.data : undefined;
  const unavailable = quote?.items.filter((item) => !item.available) ?? [];

  const pickCustomer = (picked: Customer | null) => {
    setCustomer(picked);
    form.setValue("customerId", picked?.id ?? "", { shouldDirty: true, shouldValidate: form.formState.isSubmitted });
    if (picked && !form.getValues("shippingAddress.name")) {
      form.setValue("shippingAddress.name", picked.name);
      form.setValue("shippingAddress.phone", picked.phone ?? "");
    }
  };

  const submit = form.handleSubmit(
    (values) => {
      if (!validLines) {
        setLinesError(true);
        return;
      }
      const existing = values.customerMode === "customer";
      createOrder.mutate(
        {
          ...(existing
            ? { customerId: values.customerId }
            : { name: values.name, email: values.email || undefined, phone: values.phone || undefined }),
          items,
          shippingAddress: valuesToAddress(values.shippingAddress),
          shippingMethodId: values.shippingMethodId,
          paymentMethodId: values.paymentMethodId,
          couponCode: values.couponCode || undefined,
          note: values.note || undefined,
        },
        {
          onSuccess: (order) => {
            pushToast({ tone: "success", title: "Order created", description: order.orderNumber });
            router.push(`/orders?order=${encodeURIComponent(order.id)}`);
          },
        },
      );
    },
    () => setLinesError(!validLines),
  );

  return (
    <form
      className="grid items-start gap-6 px-4 pb-8 pt-4 sm:px-8 xl:grid-cols-[minmax(0,1fr)_340px]"
      onSubmit={submit}
      noValidate
    >
      <div className="space-y-6">
        <SectionPanel title="Customer" icon={UserRound} tone="sky">
          <div className="space-y-4 p-4">
            {canSearchCustomers ? (
              <FormField label="Customer" htmlFor="customer-mode">
                <Select id="customer-mode" {...form.register("customerMode")}>
                  <option value="customer">Existing customer</option>
                  <option value="contact">Someone without an account</option>
                </Select>
              </FormField>
            ) : null}
            {customerMode === "customer" ? (
              <div className="space-y-2">
                {customer ? (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm">
                    <div>
                      <p className="font-medium">{customer.name}</p>
                      <p className="text-xs text-muted-foreground">{customer.email}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t("Choose another customer")}
                      onClick={() => pickCustomer(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <CustomerPicker onPick={pickCustomer} />
                )}
                {errors.customerId?.message ? (
                  <p className="text-xs text-destructive">{t(errors.customerId.message)}</p>
                ) : null}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                <FormField label="Name" htmlFor="contact-name" error={errors.name?.message}>
                  <Input id="contact-name" {...form.register("name")} />
                </FormField>
                <FormField label="Email (optional)" htmlFor="contact-email" error={errors.email?.message}>
                  <Input id="contact-email" type="email" {...form.register("email")} />
                </FormField>
                <FormField label="Phone (optional)" htmlFor="contact-phone" error={errors.phone?.message}>
                  <Input id="contact-phone" type="tel" {...form.register("phone")} />
                </FormField>
              </div>
            )}
          </div>
        </SectionPanel>

        <SectionPanel title="Items" icon={PackageCheck} tone="teal">
          <div className="space-y-3 p-4">
            <ProductLinesEditor lines={lines} onChange={setLines} disabled={createOrder.isPending} />
            {linesError && !validLines ? (
              <p className="text-xs text-destructive">{t("Add at least one product with a quantity from 1 to 99.")}</p>
            ) : null}
            {unavailable.map((item) => (
              <p key={`${item.productId}:${item.variantId ?? ""}`} className="text-sm text-destructive" role="alert">
                {[item.name, item.unavailableReason].filter(Boolean).join(": ")}
              </p>
            ))}
          </div>
        </SectionPanel>

        <SectionPanel title="Delivery" icon={MapPin} tone="amber">
          <div className="space-y-4 p-4">
            {customerMode === "customer" && customer ? (
              <SavedAddresses
                customerId={customer.id}
                onPick={(address) =>
                  form.setValue("shippingAddress", address, { shouldDirty: true, shouldValidate: true })
                }
              />
            ) : null}
            <OrderAddressFields
              // The address fields are a part of this form's values.
              register={form.register as unknown as UseFormRegister<{ shippingAddress: OrderAddressValues }>}
              errors={errors.shippingAddress as FieldErrors<OrderAddressValues> | undefined}
              currentCountry={country}
            />
            <FormField label="Delivery method" htmlFor="shipping-method" error={errors.shippingMethodId?.message}>
              <Select id="shipping-method" disabled={!shippingQuery.data || !validLines} {...form.register("shippingMethodId")}>
                <option value="">{validLines ? "Select a delivery method." : "Add products first"}</option>
                {shippingQuery.data?.map((method) => (
                  <option key={method.id} value={method.id} disabled={!method.available}>
                    {method.available
                      ? `${method.name} (${formatCurrency(method.price)})`
                      : `${method.name} (${t("not delivered there")})`}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
        </SectionPanel>
      </div>

      <SectionPanel title="Payment and total" icon={ReceiptText} tone="indigo" className="xl:sticky xl:top-20">
        <div className="space-y-4 p-4">
          {optionsQuery.isError ? <ErrorState error={optionsQuery.error} /> : null}
          <FormField label="Payment method" htmlFor="payment-method" error={errors.paymentMethodId?.message}>
            <Select id="payment-method" {...form.register("paymentMethodId")}>
              <option value="">Select a payment method.</option>
              {optionsQuery.data?.paymentMethods
                .filter((method) => !method.online)
                .map((method) => (
                  <option key={method.id} value={method.id}>
                    {method.name}
                  </option>
                ))}
            </Select>
          </FormField>
          <FormField label="Coupon code (optional)" htmlFor="coupon-code" error={errors.couponCode?.message ?? quote?.summary.couponError}>
            <Input id="coupon-code" autoComplete="off" {...form.register("couponCode")} />
          </FormField>
          <FormField label="Note (optional)" htmlFor="order-note" error={errors.note?.message}>
            <Textarea id="order-note" {...form.register("note")} />
          </FormField>
          {quoteQuery.isError ? <ErrorState error={quoteQuery.error} /> : null}
          {quote ? (
            <dl className="space-y-1.5 border-t border-border pt-4 text-sm" aria-busy={quoteQuery.isFetching}>
              {(
                [
                  ["Subtotal", quote.summary.subtotal],
                  ["Discount", -quote.summary.discountTotal],
                  ["Tax", quote.summary.taxTotal],
                  ["Shipping", quote.summary.shippingTotal],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t(label)}</dt>
                  <dd className="tabular-nums">{formatCurrency(value)}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-3 text-base font-semibold">
                <dt>{t("Total")}</dt>
                <dd className="tabular-nums">{formatCurrency(quote.summary.total)}</dd>
              </div>
              {quote.summary.shippingError ? (
                <p className="text-destructive" role="alert">
                  {quote.summary.shippingError}
                </p>
              ) : null}
            </dl>
          ) : null}
          <Button
            type="submit"
            className="w-full"
            disabled={createOrder.isPending || createOrder.isSuccess || unavailable.length > 0}
          >
            {createOrder.isPending ? "Saving..." : "Create order"}
          </Button>
        </div>
      </SectionPanel>
    </form>
  );
}
