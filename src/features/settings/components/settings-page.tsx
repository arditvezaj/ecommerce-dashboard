"use client";

import {
  Bell,
  Check,
  Monitor,
  Moon,
  Languages,
  ScrollText,
  Settings2,
  Star,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate } from "@/components/shared/permission-gate";
import { MetricChip, SectionPanel, VisualRow } from "@/components/shared/section-panel";
import { RouteGuard } from "@/components/shared/route-guard";
import { StatusBadge } from "@/components/shared/status-badge";
import { ListPreview } from "@/features/settings/components/list-preview";
import { PlatformManagementPanels } from "@/features/settings/components/platform-management-panels";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { StoreRulesForm } from "@/features/settings/components/store-rules-form";
import { useSettingsMutations, useSettingsOverview } from "@/features/settings/hooks/use-settings-overview";
import { useWarehouses } from "@/features/inventory/hooks/use-inventory";
import { useI18n } from "@/i18n/i18n-provider";
import { formatCurrency } from "@/lib/utils";
import { useToastStore } from "@/stores/toast-store";
import { useUiStore, type ThemePreference } from "@/stores/ui-store";

const themeOptions: Array<{
  label: string;
  value: ThemePreference;
  icon: typeof Sun;
  description: string;
}> = [
  { label: "Light", value: "light", icon: Sun, description: "Bright workspace" },
  { label: "Dark", value: "dark", icon: Moon, description: "Low-light mode" },
  { label: "System", value: "system", icon: Monitor, description: "Follow device" },
];

export function SettingsPage() {
  const overviewQuery = useSettingsOverview();
  const warehousesQuery = useWarehouses();
  const mutations = useSettingsMutations();
  const pushToast = useToastStore((state) => state.pushToast);
  const theme = useUiStore((state) => state.theme);
  const setTheme = useUiStore((state) => state.setTheme);
  const { locale, localeOptions, setLocale, t } = useI18n();

  return (
    <RouteGuard module="settings" action="view">
      <PageHeader
        title="Application Settings"
        description="Manage platform configuration and scalable commerce operations modules."
      />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        {overviewQuery.isError ? <ErrorState error={overviewQuery.error} /> : null}
        <SectionPanel
          title="Appearance"
          description="Choose how the admin dashboard should look on this device."
          icon={Sun}
          tone="indigo"
        >
          <div className="grid gap-3 p-4 md:grid-cols-3">
            {themeOptions.map((option) => {
              const Icon = option.icon;
              const active = theme === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTheme(option.value)}
                  className={`cursor-pointer rounded-lg border p-4 text-left transition-all hover:-translate-y-0.5 hover:bg-muted/55 ${
                    active
                      ? "border-primary bg-primary/10 shadow-[0_12px_28px_color-mix(in_srgb,var(--primary)_14%,transparent)]"
                      : "border-border/70 bg-card/70"
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="mt-3 block font-semibold">{t(option.label)}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{t(option.description)}</span>
                </button>
              );
            })}
          </div>
        </SectionPanel>
        <SectionPanel
          title="Language"
          description="Choose the dashboard language for this device."
          icon={Languages}
          tone="sky"
        >
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
            {localeOptions.map((option) => {
              const active = locale === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setLocale(option.value)}
                  className={`cursor-pointer rounded-lg border p-4 text-left transition-all hover:-translate-y-0.5 hover:bg-muted/55 ${
                    active
                      ? "border-primary bg-primary/10 shadow-[0_12px_28px_color-mix(in_srgb,var(--primary)_14%,transparent)]"
                      : "border-border/70 bg-card/70"
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-primary">
                    {option.value.toUpperCase()}
                  </span>
                  <span className="mt-3 block font-semibold">{t(option.label)}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{option.nativeLabel}</span>
                </button>
              );
            })}
          </div>
        </SectionPanel>
        {overviewQuery.isLoading ? (
          <>
            <Skeleton className="h-96 rounded-2xl" />
            <div className="grid gap-6 xl:grid-cols-2">
              <Skeleton className="h-80 rounded-2xl" />
              <Skeleton className="h-80 rounded-2xl" />
            </div>
          </>
        ) : null}
        {overviewQuery.data ? (
          <>
            <SectionPanel
              title="Store settings"
              description="Core storefront defaults used by checkout, warehouse routing, notifications, and admin approvals."
              icon={Settings2}
              tone="teal"
              action={
                <div className="hidden gap-2 md:grid md:grid-cols-3">
                  <MetricChip label="Currency" value={overviewQuery.data.settings.defaultCurrency} tone="teal" />
                  <MetricChip
                    label="Approval"
                    value={formatCurrency(overviewQuery.data.settings.orderApprovalThreshold, overviewQuery.data.settings.defaultCurrency)}
                    tone="amber"
                  />
                  <MetricChip
                    label="Digest"
                    value={t(overviewQuery.data.settings.lowStockDigestEnabled ? "On" : "Off")}
                    tone="sky"
                  />
                </div>
              }
            >
              <div className="p-4">
                <PermissionGate
                  module="settings"
                  action="update"
                  fallback={<p className="text-sm text-muted-foreground">{t("Read-only settings access.")}</p>}
                >
                  <SettingsForm
                    settings={overviewQuery.data.settings}
                    warehouses={warehousesQuery.data ?? []}
                    pending={mutations.updateSettings.isPending}
                    onSubmit={async (values) => {
                      await mutations.updateSettings.mutateAsync(values);
                      pushToast({ tone: "success", title: "Settings saved" });
                    }}
                  />
                </PermissionGate>
              </div>
            </SectionPanel>
            <PermissionGate module="settings" action="update">
              <SectionPanel
                title="Taxes, returns and loyalty"
                description="Rules the shop applies to every order."
                icon={ScrollText}
                tone="indigo"
              >
                <div className="p-4">
                  <StoreRulesForm
                    settings={overviewQuery.data.settings}
                    pending={mutations.updateSettings.isPending}
                    onSubmit={async (values) => {
                      await mutations.updateSettings.mutateAsync(values);
                      pushToast({ tone: "success", title: "Settings saved" });
                    }}
                  />
                </div>
              </SectionPanel>
            </PermissionGate>
            <PlatformManagementPanels
              coupons={overviewQuery.data.coupons}
              taxRules={overviewQuery.data.taxRules}
              shippingMethods={overviewQuery.data.shippingMethods}
              paymentMethods={overviewQuery.data.paymentMethods}
            />
            <PermissionGate module="reviews" action="view">
              <SectionPanel
                title="Reviews and ratings"
                description="Moderate incoming product feedback before it appears publicly."
                icon={Star}
                tone="amber"
              >
                <ListPreview
                  items={overviewQuery.data.reviews}
                  href="/reviews"
                  renderItem={(review) => (
                    <VisualRow
                      key={review.id}
                      icon={Star}
                      tone="amber"
                      title={review.productName}
                      description={`${review.authorName} / ${review.rating} ${t("stars")} / ${review.comment}`}
                      meta={<StatusBadge value={review.status} />}
                      action={
                        <PermissionGate module="reviews" action="approve">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={review.status === "approved" || mutations.approveReview.isPending}
                            onClick={() =>
                              mutations.approveReview.mutate(review.id, {
                                onSuccess: () => pushToast({ tone: "success", title: "Review approved" }),
                              })
                            }
                          >
                            <Check className="h-4 w-4" />
                            {t("Approve")}
                          </Button>
                        </PermissionGate>
                      }
                    />
                  )}
                />
              </SectionPanel>
            </PermissionGate>
            <PermissionGate module="notifications" action="view">
              <SectionPanel title="Notifications" description="Operational alerts and admin messages." icon={Bell} tone="sky">
                <ListPreview
                  items={overviewQuery.data.notifications}
                  href="/notifications"
                  renderItem={(notification) => (
                    <VisualRow
                      key={notification.id}
                      icon={Bell}
                      tone="sky"
                      title={notification.title}
                      description={notification.message}
                      meta={<Badge tone={notification.read ? "neutral" : "warning"}>{t(notification.read ? "read" : "unread")}</Badge>}
                    />
                  )}
                />
              </SectionPanel>
            </PermissionGate>
          </>
        ) : null}
      </div>
    </RouteGuard>
  );
}
