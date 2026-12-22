"use client";

import { CreditCard, Pencil, Percent, Plus, TicketPercent, Trash2, Truck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { LinkButton } from "@/components/shared/link-button";
import { PermissionGate } from "@/components/shared/permission-gate";
import { SectionPanel, VisualRow } from "@/components/shared/section-panel";
import { StatusBadge } from "@/components/shared/status-badge";
import { DealForm } from "@/features/deals/components/deal-form";
import { useDealMutations } from "@/features/deals/hooks/use-deals";
import { ListPreview } from "@/features/settings/components/list-preview";
import {
  PaymentMethodForm,
  ShippingMethodForm,
  TaxRuleForm,
} from "@/features/settings/components/platform-setting-forms";
import { useSettingsMutations } from "@/features/settings/hooks/use-settings-overview";
import { useI18n } from "@/i18n/i18n-provider";
import { useCurrencyFormatter } from "@/features/settings/hooks/use-app-settings";
import { countryName } from "@/lib/countries";
import { formatPercent } from "@/lib/utils";
import type { UpsertDealInput } from "@/services/deals-service";
import type {
  UpsertPaymentMethodInput,
  UpsertShippingMethodInput,
  UpsertTaxRuleInput,
} from "@/services/settings-service";
import { useToastStore } from "@/stores/toast-store";
import type { Coupon, PaymentMethod, ShippingMethod, TaxRule } from "@/types/domain";

type DialogKind = "deal" | "tax" | "shipping" | "payment";

type DeleteTarget = {
  kind: DialogKind;
  id: string;
  label: string;
};

export function PlatformManagementPanels({
  coupons,
  taxRules,
  shippingMethods,
  paymentMethods,
}: {
  coupons: readonly Coupon[];
  taxRules: readonly TaxRule[];
  shippingMethods: readonly ShippingMethod[];
  paymentMethods: readonly PaymentMethod[];
}) {
  const [editingDeal, setEditingDeal] = useState<Coupon | undefined>();
  const [editingTaxRule, setEditingTaxRule] = useState<TaxRule | undefined>();
  const [editingShippingMethod, setEditingShippingMethod] = useState<ShippingMethod | undefined>();
  const [editingPaymentMethod, setEditingPaymentMethod] = useState<PaymentMethod | undefined>();
  const [openDialog, setOpenDialog] = useState<DialogKind | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const dealMutations = useDealMutations();
  const settingsMutations = useSettingsMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const { locale, t } = useI18n();
  const formatCurrency = useCurrencyFormatter();

  const closeDialog = () => {
    setOpenDialog(null);
    setEditingDeal(undefined);
    setEditingTaxRule(undefined);
    setEditingShippingMethod(undefined);
    setEditingPaymentMethod(undefined);
  };

  const submitDeal = async (input: UpsertDealInput) => {
    if (editingDeal) {
      await dealMutations.updateDeal.mutateAsync({ dealId: editingDeal.id, input });
      pushToast({ tone: "success", title: "Deal updated" });
    } else {
      await dealMutations.createDeal.mutateAsync(input);
      pushToast({ tone: "success", title: "Deal created" });
    }
    closeDialog();
  };

  const submitTaxRule = async (input: UpsertTaxRuleInput) => {
    if (editingTaxRule) {
      await settingsMutations.updateTaxRule.mutateAsync({ taxRuleId: editingTaxRule.id, input });
      pushToast({ tone: "success", title: "Tax rule updated" });
    } else {
      await settingsMutations.createTaxRule.mutateAsync(input);
      pushToast({ tone: "success", title: "Tax rule created" });
    }
    closeDialog();
  };

  const submitShippingMethod = async (input: UpsertShippingMethodInput) => {
    if (editingShippingMethod) {
      await settingsMutations.updateShippingMethod.mutateAsync({
        methodId: editingShippingMethod.id,
        input,
      });
      pushToast({ tone: "success", title: "Transport method updated" });
    } else {
      await settingsMutations.createShippingMethod.mutateAsync(input);
      pushToast({ tone: "success", title: "Transport method created" });
    }
    closeDialog();
  };

  const submitPaymentMethod = async (input: UpsertPaymentMethodInput) => {
    if (editingPaymentMethod) {
      await settingsMutations.updatePaymentMethod.mutateAsync({
        methodId: editingPaymentMethod.id,
        input,
      });
      pushToast({ tone: "success", title: "Payment method updated" });
    } else {
      await settingsMutations.createPaymentMethod.mutateAsync(input);
      pushToast({ tone: "success", title: "Payment method created" });
    }
    closeDialog();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    const deleteRecord = {
      deal: dealMutations.deleteDeal,
      tax: settingsMutations.deleteTaxRule,
      shipping: settingsMutations.deleteShippingMethod,
      payment: settingsMutations.deletePaymentMethod,
    }[deleteTarget.kind];

    try {
      await deleteRecord.mutateAsync(deleteTarget.id);
    } catch {
      // The mutation cache already reports the failure; keep the dialog open to retry.
      return;
    }

    pushToast({ tone: "success", title: "Record deleted" });
    setDeleteTarget(null);
  };

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-2">
        <PermissionGate module="coupons" action="view">
          <SectionPanel
            className="flex flex-col"
            title="Coupons and discounts"
            description="Live promotion codes and campaign usage."
            icon={TicketPercent}
            tone="rose"
            action={
              <PermissionGate module="coupons" action="create">
                <Button type="button" size="sm" onClick={() => setOpenDialog("deal")}>
                  <Plus className="h-4 w-4" />
                  New coupon
                </Button>
              </PermissionGate>
            }
          >
            <ListPreview
              items={coupons}
              href="/deals"
              showCount
              renderItem={(coupon) => (
                <VisualRow
                  key={coupon.id}
                  icon={TicketPercent}
                  tone="rose"
                  title={coupon.name}
                  description={`${coupon.code} / ${
                    coupon.type === "free_shipping"
                      ? t("Free delivery")
                      : `${coupon.type === "percentage" ? `${coupon.value}%` : formatCurrency(coupon.value)} ${t("off")}`
                  } / ${coupon.usageCount} ${t("uses")}`}
                  meta={<StatusBadge value={coupon.active ? "active" : "inactive"} />}
                  action={
                    <>
                      <PermissionGate module="coupons" action="update">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingDeal(coupon);
                            setOpenDialog("deal");
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </Button>
                      </PermissionGate>
                      <PermissionGate module="coupons" action="delete">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                          onClick={() => setDeleteTarget({ kind: "deal", id: coupon.id, label: coupon.code })}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </Button>
                      </PermissionGate>
                    </>
                  }
                />
              )}
            />
          </SectionPanel>
        </PermissionGate>
        <PermissionGate module="taxes" action="view">
          <SectionPanel
            className="flex flex-col"
            title="Taxes"
            description="Regional rules applied during checkout."
            icon={Percent}
            tone="amber"
            action={
              <PermissionGate module="taxes" action="create">
                <Button type="button" size="sm" onClick={() => setOpenDialog("tax")}>
                  <Plus className="h-4 w-4" />
                  New tax
                </Button>
              </PermissionGate>
            }
          >
            <ListPreview
              items={taxRules}
              href="/settings/taxes"
              showCount
              renderItem={(tax) => (
                <VisualRow
                  key={tax.id}
                  icon={Percent}
                  tone="amber"
                  title={tax.name}
                  description={[tax.country ? countryName(tax.country, locale) : tax.region, tax.taxClass, `${formatPercent(tax.rate)} ${t("rate")}`]
                    .filter(Boolean)
                    .join(" / ")}
                  meta={<StatusBadge value={tax.active ? "active" : "inactive"} />}
                  action={
                    <>
                      <PermissionGate module="taxes" action="update">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingTaxRule(tax);
                            setOpenDialog("tax");
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </Button>
                      </PermissionGate>
                      <PermissionGate module="taxes" action="delete">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                          onClick={() => setDeleteTarget({ kind: "tax", id: tax.id, label: tax.name })}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </Button>
                      </PermissionGate>
                    </>
                  }
                />
              )}
            />
          </SectionPanel>
        </PermissionGate>
        <PermissionGate module="shipping" action="view">
          <SectionPanel
            className="flex flex-col"
            title="Transport methods"
            description="Fulfilment and delivery methods available to customers."
            icon={Truck}
            tone="sky"
            action={
              <div className="flex flex-wrap gap-2">
                <LinkButton href="/settings/shipping-zones">{t("Shipping zones")}</LinkButton>
                <PermissionGate module="shipping" action="create">
                  <Button type="button" size="sm" onClick={() => setOpenDialog("shipping")}>
                    <Plus className="h-4 w-4" />
                    New transport
                  </Button>
                </PermissionGate>
              </div>
            }
          >
            <ListPreview
              items={shippingMethods}
              href="/settings/shipping"
              showCount
              renderItem={(method) => (
                <VisualRow
                  key={method.id}
                  icon={Truck}
                  tone="sky"
                  title={method.name}
                  description={method.estimatedDays}
                  meta={
                    <>
                      <span className="text-sm font-semibold">{formatCurrency(method.price)}</span>
                      <StatusBadge value={method.active ? "active" : "inactive"} />
                    </>
                  }
                  action={
                    <>
                      <PermissionGate module="shipping" action="update">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingShippingMethod(method);
                            setOpenDialog("shipping");
                          }}
                        >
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
                          onClick={() => setDeleteTarget({ kind: "shipping", id: method.id, label: method.name })}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </Button>
                      </PermissionGate>
                    </>
                  }
                />
              )}
            />
          </SectionPanel>
        </PermissionGate>
        <PermissionGate module="payments" action="view">
          <SectionPanel
            className="flex flex-col"
            title="Payment methods"
            description="Configured payment providers and status."
            icon={CreditCard}
            tone="indigo"
            action={
              <PermissionGate module="payments" action="create">
                <Button type="button" size="sm" onClick={() => setOpenDialog("payment")}>
                  <Plus className="h-4 w-4" />
                  New payment
                </Button>
              </PermissionGate>
            }
          >
            <ListPreview
              items={paymentMethods}
              href="/settings/payments"
              showCount
              renderItem={(method) => (
                <VisualRow
                  key={method.id}
                  icon={CreditCard}
                  tone="indigo"
                  title={method.name}
                  description={method.provider}
                  meta={<StatusBadge value={method.active ? "active" : "inactive"} />}
                  action={
                    <>
                      <PermissionGate module="payments" action="update">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingPaymentMethod(method);
                            setOpenDialog("payment");
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </Button>
                      </PermissionGate>
                      <PermissionGate module="payments" action="delete">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger-soft"
                          onClick={() => setDeleteTarget({ kind: "payment", id: method.id, label: method.name })}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </Button>
                      </PermissionGate>
                    </>
                  }
                />
              )}
            />
          </SectionPanel>
        </PermissionGate>
      </div>
      <Dialog
        open={openDialog === "deal"}
        title={editingDeal ? "Edit coupon" : "Create coupon"}
        description="Coupons and discount campaigns are applied during checkout."
        onClose={closeDialog}
      >
        <DealForm
          deal={editingDeal}
          pending={dealMutations.createDeal.isPending || dealMutations.updateDeal.isPending}
          onSubmit={submitDeal}
          onCancel={closeDialog}
        />
      </Dialog>
      <Dialog
        open={openDialog === "tax"}
        title={editingTaxRule ? "Edit tax rule" : "Create tax rule"}
        description="Tax rules are applied to matching checkout regions."
        onClose={closeDialog}
      >
        <TaxRuleForm
          taxRule={editingTaxRule}
          pending={settingsMutations.createTaxRule.isPending || settingsMutations.updateTaxRule.isPending}
          onSubmit={submitTaxRule}
          onCancel={closeDialog}
        />
      </Dialog>
      <Dialog
        open={openDialog === "shipping"}
        title={editingShippingMethod ? "Edit transport method" : "Create transport method"}
        description="Transport methods define delivery labels, prices, and estimates."
        onClose={closeDialog}
      >
        <ShippingMethodForm
          method={editingShippingMethod}
          pending={settingsMutations.createShippingMethod.isPending || settingsMutations.updateShippingMethod.isPending}
          onSubmit={submitShippingMethod}
          onCancel={closeDialog}
        />
      </Dialog>
      <Dialog
        open={openDialog === "payment"}
        title={editingPaymentMethod ? "Edit payment method" : "Create payment method"}
        description="Payment methods define checkout payment providers."
        onClose={closeDialog}
      >
        <PaymentMethodForm
          method={editingPaymentMethod}
          pending={settingsMutations.createPaymentMethod.isPending || settingsMutations.updatePaymentMethod.isPending}
          onSubmit={submitPaymentMethod}
          onCancel={closeDialog}
        />
      </Dialog>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete record"
        description={t("Delete {name} from the settings store.").replace(
          "{name}",
          deleteTarget?.label ?? t("this record"),
        )}
        confirmLabel="Delete"
        destructive
        pending={
          dealMutations.deleteDeal.isPending ||
          settingsMutations.deleteTaxRule.isPending ||
          settingsMutations.deleteShippingMethod.isPending ||
          settingsMutations.deletePaymentMethod.isPending
        }
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
