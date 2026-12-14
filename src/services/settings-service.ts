import { asBulkActionResult, requestJson } from "@/services/api-client";
import type { BulkActionResult } from "@/types/api";
import type {
  AppSettings,
  AuditLog,
  Coupon,
  PaymentMethod,
  Review,
  ShippingMethod,
  TaxRule,
  NotificationItem,
} from "@/types/domain";

export type UpsertTaxRuleInput = Omit<TaxRule, "id" | "createdAt" | "updatedAt">;
export type UpsertShippingMethodInput = Omit<ShippingMethod, "id" | "createdAt" | "updatedAt">;
export type UpsertPaymentMethodInput = Omit<PaymentMethod, "id" | "createdAt" | "updatedAt">;

export type SettingsOverview = {
  coupons: Coupon[];
  taxRules: TaxRule[];
  shippingMethods: ShippingMethod[];
  paymentMethods: PaymentMethod[];
  reviews: Review[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  settings: AppSettings;
};

export const defaultSettings: AppSettings = {
  storeName: "",
  storeDescription: "",
  supportEmail: "",
  defaultCurrency: "USD",
  defaultWarehouseId: "",
  orderApprovalThreshold: 0,
  lowStockDigestEnabled: false,
};

function normalizeSettingsOverview(overview: Partial<SettingsOverview>): SettingsOverview {
  return {
    coupons: Array.isArray(overview.coupons) ? overview.coupons : [],
    taxRules: Array.isArray(overview.taxRules) ? overview.taxRules : [],
    shippingMethods: Array.isArray(overview.shippingMethods) ? overview.shippingMethods : [],
    paymentMethods: Array.isArray(overview.paymentMethods) ? overview.paymentMethods : [],
    reviews: Array.isArray(overview.reviews) ? overview.reviews : [],
    notifications: Array.isArray(overview.notifications) ? overview.notifications : [],
    auditLogs: Array.isArray(overview.auditLogs) ? overview.auditLogs : [],
    settings: {
      ...defaultSettings,
      ...(overview.settings ?? {}),
    },
  };
}

export const settingsService = {
  async overview(): Promise<SettingsOverview> {
    const overview = await requestJson<Partial<SettingsOverview>>({
      path: "/settings/overview",
    });

    return normalizeSettingsOverview(overview);
  },

  async updateSettings(input: AppSettings): Promise<AppSettings> {
    return requestJson<AppSettings, AppSettings>({
      method: "PATCH",
      path: "/settings",
      body: input,
    });
  },

  async createTaxRule(input: UpsertTaxRuleInput): Promise<TaxRule> {
    return requestJson<TaxRule, UpsertTaxRuleInput>({
      method: "POST",
      path: "/taxes",
      body: input,
    });
  },

  async updateTaxRule(taxRuleId: string, input: UpsertTaxRuleInput): Promise<TaxRule> {
    return requestJson<TaxRule, UpsertTaxRuleInput>({
      method: "PATCH",
      path: `/taxes/${encodeURIComponent(taxRuleId)}`,
      body: input,
    });
  },

  async deleteTaxRule(taxRuleId: string): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult | undefined>({
      method: "DELETE",
      path: `/taxes/${encodeURIComponent(taxRuleId)}`,
    });

    return asBulkActionResult(response, [taxRuleId]);
  },

  async createShippingMethod(input: UpsertShippingMethodInput): Promise<ShippingMethod> {
    return requestJson<ShippingMethod, UpsertShippingMethodInput>({
      method: "POST",
      path: "/shipping-methods",
      body: input,
    });
  },

  async updateShippingMethod(methodId: string, input: UpsertShippingMethodInput): Promise<ShippingMethod> {
    return requestJson<ShippingMethod, UpsertShippingMethodInput>({
      method: "PATCH",
      path: `/shipping-methods/${encodeURIComponent(methodId)}`,
      body: input,
    });
  },

  async deleteShippingMethod(methodId: string): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult | undefined>({
      method: "DELETE",
      path: `/shipping-methods/${encodeURIComponent(methodId)}`,
    });

    return asBulkActionResult(response, [methodId]);
  },

  async createPaymentMethod(input: UpsertPaymentMethodInput): Promise<PaymentMethod> {
    return requestJson<PaymentMethod, UpsertPaymentMethodInput>({
      method: "POST",
      path: "/payment-methods",
      body: input,
    });
  },

  async updatePaymentMethod(methodId: string, input: UpsertPaymentMethodInput): Promise<PaymentMethod> {
    return requestJson<PaymentMethod, UpsertPaymentMethodInput>({
      method: "PATCH",
      path: `/payment-methods/${encodeURIComponent(methodId)}`,
      body: input,
    });
  },

  async deletePaymentMethod(methodId: string): Promise<BulkActionResult> {
    const response = await requestJson<BulkActionResult | undefined>({
      method: "DELETE",
      path: `/payment-methods/${encodeURIComponent(methodId)}`,
    });

    return asBulkActionResult(response, [methodId]);
  },

  async approveReview(reviewId: string): Promise<Review> {
    return requestJson<Review, { status: Review["status"] }>({
      method: "PATCH",
      path: `/reviews/${encodeURIComponent(reviewId)}/status`,
      body: { status: "approved" },
    });
  },
};
