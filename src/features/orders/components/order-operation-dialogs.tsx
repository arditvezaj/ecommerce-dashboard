"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { linesAreValid, ProductLinesEditor, type ProductLine } from "@/components/shared/product-lines";
import {
  addressToValues,
  OrderAddressFields,
  valuesToAddress,
} from "@/features/orders/components/order-address-fields";
import { useShippingOptions } from "@/features/orders/hooks/use-orders";
import { useI18n } from "@/i18n/i18n-provider";
import { isCardPaidOrder, lineRefundAmount, refundableTotal, unshippedQuantity } from "@/lib/order-actions";
import {
  approveOrderSchema,
  markPaidSchema,
  orderAddressSchema,
  shipmentUpdateSchema,
  trackingSchema,
  type ApproveOrderValues,
  type MarkPaidValues,
  type OrderAddressValues,
  type ShipmentUpdateValues,
  type TrackingValues,
} from "@/schemas/order";
import type { EditOrderInput, OrderItemQuantity, RefundInput, TrackingInput } from "@/services/orders-service";
import type { Order, OrderItem, Shipment, ShipmentStatus } from "@/types/domain";
import { z } from "zod";

type DialogProps<TInput> = {
  order: Order;
  pending: boolean;
  onSubmit: (input: TInput) => void;
  onClose: () => void;
};

function DialogActions({
  pending,
  submitLabel,
  destructive,
  disabled,
  onClose,
}: {
  pending: boolean;
  submitLabel: string;
  destructive?: boolean;
  disabled?: boolean;
  onClose: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 border-t border-border pt-4">
      <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
        Cancel
      </Button>
      <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={pending || disabled}>
        {pending ? "Saving..." : submitLabel}
      </Button>
    </div>
  );
}

/** Records cash or a bank transfer the store received. */
export function MarkPaidDialog({
  order,
  pending,
  onSubmit,
  onClose,
  formatCurrency,
}: DialogProps<{ reference?: string; note?: string }> & { formatCurrency: (value: number) => string }) {
  const { t } = useI18n();
  const form = useForm<MarkPaidValues>({
    resolver: zodResolver(markPaidSchema),
    defaultValues: { reference: "", note: "" },
  });

  return (
    <Dialog
      open
      title="Mark as paid"
      description="Only after the money has arrived: this cannot be undone, only refunded."
      onClose={onClose}
      className="max-w-md"
    >
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit((values) =>
          onSubmit({ reference: values.reference || undefined, note: values.note || undefined }),
        )}
      >
        <p className="text-sm">
          {t("Amount due")}: <strong>{formatCurrency(order.amountDue ?? order.total)}</strong>
        </p>
        <FormField
          label="Receipt or transfer reference (optional)"
          htmlFor="paid-reference"
          error={form.formState.errors.reference?.message}
        >
          <Input id="paid-reference" {...form.register("reference")} />
        </FormField>
        <FormField label="Note (optional)" htmlFor="paid-note" error={form.formState.errors.note?.message}>
          <Textarea id="paid-note" {...form.register("note")} />
        </FormField>
        <DialogActions pending={pending} submitLabel="Mark as paid" onClose={onClose} />
      </form>
    </Dialog>
  );
}

/** Releases an order held by the approval threshold. */
export function ApproveOrderDialog({ pending, onSubmit, onClose }: DialogProps<{ note?: string }>) {
  const form = useForm<ApproveOrderValues>({
    resolver: zodResolver(approveOrderSchema),
    defaultValues: { note: "" },
  });

  return (
    <Dialog
      open
      title="Approve order"
      description="The order can be processed and shipped afterwards."
      onClose={onClose}
      className="max-w-md"
    >
      <form className="space-y-4" onSubmit={form.handleSubmit((values) => onSubmit({ note: values.note || undefined }))}>
        <FormField label="Note (optional)" htmlFor="approve-note" error={form.formState.errors.note?.message}>
          <Textarea id="approve-note" {...form.register("note")} />
        </FormField>
        <DialogActions pending={pending} submitLabel="Approve order" onClose={onClose} />
      </form>
    </Dialog>
  );
}

type Quantities = Record<string, number>;

/** One quantity input per order line, from 0 to what is left of it. */
function ItemQuantities({
  items,
  available,
  quantities,
  onChange,
  disabled,
}: {
  items: readonly OrderItem[];
  available: (item: OrderItem) => number;
  quantities: Quantities;
  onChange: (quantities: Quantities) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();

  return (
    <ul className="space-y-2">
      {items
        .filter((item) => available(item) > 0)
        .map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{item.productName}</p>
              <p className="text-xs text-muted-foreground">
                {item.sku} · {t("Left")}: {available(item)}
              </p>
            </div>
            <Input
              type="number"
              min={0}
              max={available(item)}
              step={1}
              required
              className="h-9 w-20"
              aria-label={`${t("Quantity")}: ${item.productName}`}
              value={Number.isNaN(quantities[item.id]) ? "" : quantities[item.id]}
              disabled={disabled}
              onChange={(event) => onChange({ ...quantities, [item.id]: event.target.valueAsNumber })}
            />
          </li>
        ))}
    </ul>
  );
}

const chosenItems = (quantities: Quantities): OrderItemQuantity[] =>
  Object.entries(quantities)
    .filter(([, quantity]) => quantity > 0)
    .map(([orderItemId, quantity]) => ({ orderItemId, quantity }));

const trackingInput = (values: TrackingValues): TrackingInput => ({
  carrier: values.carrier || undefined,
  trackingNumber: values.trackingNumber || undefined,
  trackingUrl: values.trackingUrl || undefined,
  note: values.note || undefined,
});

function TrackingFields({ form }: { form: ReturnType<typeof useForm<TrackingValues>> }) {
  const errors = form.formState.errors;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Carrier" htmlFor="parcel-carrier" error={errors.carrier?.message}>
          <Input id="parcel-carrier" {...form.register("carrier")} />
        </FormField>
        <FormField label="Tracking number" htmlFor="parcel-number" error={errors.trackingNumber?.message}>
          <Input id="parcel-number" {...form.register("trackingNumber")} />
        </FormField>
      </div>
      <FormField label="Tracking link" htmlFor="parcel-url" error={errors.trackingUrl?.message}>
        <Input id="parcel-url" type="url" placeholder="https://" {...form.register("trackingUrl")} />
      </FormField>
      <FormField label="Note (optional)" htmlFor="parcel-note" error={errors.note?.message}>
        <Textarea id="parcel-note" {...form.register("note")} />
      </FormField>
    </>
  );
}

export function ShipmentDialog({
  order,
  pending,
  onSubmit,
  onClose,
}: DialogProps<TrackingInput & { items: OrderItemQuantity[] }>) {
  const form = useForm<TrackingValues>({
    resolver: zodResolver(trackingSchema),
    defaultValues: { carrier: "", trackingNumber: "", trackingUrl: "", note: "" },
  });
  const [quantities, setQuantities] = useState<Quantities>(() =>
    Object.fromEntries(order.items.map((item) => [item.id, unshippedQuantity(item)])),
  );
  const items = chosenItems(quantities);

  return (
    <Dialog
      open
      title="Send a parcel"
      description="The customer is told that the parcel is on its way."
      onClose={onClose}
      className="max-w-xl"
    >
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit((values) => onSubmit({ ...trackingInput(values), items }))}
      >
        <ItemQuantities
          items={order.items}
          available={unshippedQuantity}
          quantities={quantities}
          onChange={setQuantities}
          disabled={pending}
        />
        <TrackingFields form={form} />
        <DialogActions pending={pending} submitLabel="Send parcel" disabled={!items.length} onClose={onClose} />
      </form>
    </Dialog>
  );
}

export function ShipmentUpdateDialog({
  shipment,
  pending,
  onSubmit,
  onClose,
}: {
  shipment: Shipment;
  pending: boolean;
  onSubmit: (input: TrackingInput & { status?: ShipmentStatus }) => void;
  onClose: () => void;
}) {
  const form = useForm<ShipmentUpdateValues>({
    resolver: zodResolver(shipmentUpdateSchema),
    defaultValues: {
      status: shipment.status,
      carrier: shipment.carrier ?? "",
      trackingNumber: shipment.trackingNumber ?? "",
      trackingUrl: shipment.trackingUrl ?? "",
      note: shipment.note ?? "",
    },
  });

  return (
    <Dialog open title="Update parcel" onClose={onClose} className="max-w-xl">
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit(({ status, ...values }) =>
          onSubmit({
            // Emptied fields are sent as empty, so they are cleared.
            carrier: values.carrier,
            trackingNumber: values.trackingNumber,
            trackingUrl: values.trackingUrl || null,
            note: values.note,
            status: status === shipment.status ? undefined : status,
          }),
        )}
      >
        <FormField label="Status" htmlFor="parcel-status">
          <Select id="parcel-status" disabled={shipment.status === "failed"} {...form.register("status")}>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="failed">Failed: came back, can be sent again</option>
          </Select>
        </FormField>
        {/* The tracking fields are a subset of this form's values. */}
        <TrackingFields form={form as unknown as ReturnType<typeof useForm<TrackingValues>>} />
        <DialogActions pending={pending} submitLabel="Save" onClose={onClose} />
      </form>
    </Dialog>
  );
}

const refundableQuantity = (item: OrderItem) => item.quantity - (item.refundedQuantity ?? 0);

/** Refunds some items at what was paid for them, or an exact amount. */
export function PartialRefundDialog({
  order,
  pending,
  onSubmit,
  onClose,
  formatCurrency,
}: DialogProps<RefundInput> & { formatCurrency: (value: number) => string }) {
  const { t } = useI18n();
  const [mode, setMode] = useState<"items" | "amount">("items");
  const [quantities, setQuantities] = useState<Quantities>(() =>
    Object.fromEntries(order.items.map((item) => [item.id, 0])),
  );
  const [amount, setAmount] = useState("");
  const [includeShipping, setIncludeShipping] = useState(false);
  const [restock, setRestock] = useState(true);
  const [reason, setReason] = useState("");

  const left = refundableTotal(order);
  const items = chosenItems(quantities);
  const itemsAmount = items.reduce((sum, { orderItemId, quantity }) => {
    const item = order.items.find((row) => row.id === orderItemId);
    return item ? sum + lineRefundAmount(item, quantity, order) : sum;
  }, 0);
  const total =
    mode === "items" ? itemsAmount + (includeShipping ? order.shippingTotal : 0) : Number.parseFloat(amount) || 0;
  // The API evens out per-line rounding of up to 5 cents.
  const tooMuch = total - left > (mode === "items" ? 0.05 : 0.001);

  return (
    <Dialog
      open
      title="Refund a part"
      description={
        isCardPaidOrder(order)
          ? "The amount goes back to the customer's card through Stripe."
          : "No money is moved by the dashboard: pay the customer back through the payment method they used."
      }
      onClose={onClose}
      className="max-w-xl"
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(
            mode === "items"
              ? { items, includeShipping, restock, reason: reason.trim() || undefined }
              : { amount: total, reason: reason.trim() || undefined },
          );
        }}
      >
        <FormField label="Refund" htmlFor="refund-mode">
          <Select id="refund-mode" value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
            <option value="items">Items</option>
            <option value="amount">An exact amount</option>
          </Select>
        </FormField>
        {mode === "items" ? (
          <>
            <ItemQuantities
              items={order.items}
              available={refundableQuantity}
              quantities={quantities}
              onChange={setQuantities}
              disabled={pending}
            />
            {order.shippingTotal > 0 ? (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={includeShipping} onChange={(event) => setIncludeShipping(event.target.checked)} />
                {t("Refund the delivery fee too")} ({formatCurrency(order.shippingTotal)})
              </label>
            ) : null}
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={restock} onChange={(event) => setRestock(event.target.checked)} />
              {t("Put the items back in stock")}
            </label>
          </>
        ) : (
          <FormField label="Amount" htmlFor="refund-amount">
            <Input
              id="refund-amount"
              type="number"
              min="0.01"
              max={left}
              step="0.01"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </FormField>
        )}
        <FormField label="Reason (optional)" htmlFor="refund-reason">
          <Textarea
            id="refund-reason"
            maxLength={1000}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>
        <div className="rounded-lg bg-muted/50 p-3 text-sm">
          <p>
            {t("Refund amount")}: <strong>{formatCurrency(total)}</strong>
          </p>
          <p className="text-muted-foreground">
            {t("Can still be refunded")}: {formatCurrency(left)}
          </p>
          {tooMuch ? (
            <p className="mt-1 text-destructive" role="alert">
              {t("This is more than can be refunded.")}
            </p>
          ) : null}
        </div>
        <DialogActions
          pending={pending}
          submitLabel="Refund"
          destructive
          disabled={total <= 0 || tooMuch}
          onClose={onClose}
        />
      </form>
    </Dialog>
  );
}

const editSchema = z.object({ shippingAddress: orderAddressSchema });

/** Lines, address and delivery method of an order that is neither paid nor packed. */
export function EditOrderDialog({
  order,
  pending,
  onSubmit,
  onClose,
  formatCurrency,
}: DialogProps<EditOrderInput> & { formatCurrency: (value: number) => string }) {
  const { t } = useI18n();
  const form = useForm<{ shippingAddress: OrderAddressValues }>({
    resolver: zodResolver(editSchema),
    defaultValues: { shippingAddress: addressToValues(order.shippingAddress) },
  });
  const initialLines = order.items
    .filter((item) => item.productId)
    .map(
      (item): ProductLine => ({
        productId: item.productId,
        variantId: item.variantId ?? null,
        name: item.productName,
        sku: item.sku,
        quantity: item.quantity,
      }),
    );
  const [lines, setLines] = useState<ProductLine[]>(initialLines);
  const [linesChanged, setLinesChanged] = useState(false);
  const [shippingMethodId, setShippingMethodId] = useState(order.shippingMethodId ?? "");
  const valid = linesAreValid(lines);
  const shippingQuery = useShippingOptions(
    valid
      ? {
          items: lines.map((line) => ({
            productId: line.productId,
            variantId: line.variantId ?? undefined,
            quantity: line.quantity,
          })),
          country: order.shippingAddress.country || undefined,
          city: order.shippingAddress.city || undefined,
        }
      : null,
  );
  const methodChanged = shippingMethodId !== (order.shippingMethodId ?? "");
  const changed = linesChanged || methodChanged || form.formState.isDirty;

  return (
    <Dialog
      open
      title="Edit order"
      description="Prices, discount, tax and delivery are calculated again when you save."
      onClose={onClose}
      className="max-w-2xl"
    >
      <form
        className="space-y-5"
        onSubmit={form.handleSubmit((values) =>
          onSubmit({
            items: linesChanged
              ? lines.map((line) => ({
                  productId: line.productId,
                  variantId: line.variantId ?? undefined,
                  quantity: line.quantity,
                }))
              : undefined,
            shippingAddress: form.formState.isDirty ? valuesToAddress(values.shippingAddress) : undefined,
            shippingMethodId: methodChanged && shippingMethodId ? shippingMethodId : undefined,
          }),
        )}
      >
        {initialLines.length < order.items.length ? (
          <p className="rounded-lg bg-warning-soft p-3 text-sm">
            {t("Items whose product was deleted are removed from the order when you save.")}
          </p>
        ) : null}
        <ProductLinesEditor
          lines={lines}
          disabled={pending}
          searchId="edit-order-product"
          onChange={(next) => {
            setLines(next);
            setLinesChanged(true);
          }}
        />
        <OrderAddressFields
          register={form.register}
          errors={form.formState.errors.shippingAddress}
          currentCountry={order.shippingAddress.country}
        />
        <FormField label="Delivery method" htmlFor="edit-shipping-method">
          <Select
            id="edit-shipping-method"
            value={shippingMethodId}
            onChange={(event) => setShippingMethodId(event.target.value)}
          >
            <option value="">Keep the current method</option>
            {shippingQuery.data?.map((method) => (
              <option key={method.id} value={method.id} disabled={!method.available}>
                {`${method.name} (${formatCurrency(method.price)})`}
              </option>
            ))}
          </Select>
        </FormField>
        <DialogActions pending={pending} submitLabel="Save order" disabled={!valid || !changed} onClose={onClose} />
      </form>
    </Dialog>
  );
}
