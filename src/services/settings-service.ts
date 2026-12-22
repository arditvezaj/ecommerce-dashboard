import { asBulkActionResult, buildListQuery, requestJson } from "@/services/api-client";
import type { BulkActionResult, PageRequest, PaginatedResponse } from "@/types/api";
import type {
  AppSettings,
  AuditLog,
  Coupon,
  PaymentMethod,
  Review,
  ShippingMethod,
  ShippingRate,
  ShippingZone,
  TaxRule,
  NotificationItem,
} from "@/types/domain";

export type UpsertTaxRuleInput = Omit<TaxRule, "id" | "createdAt" | "updatedAt">;
export type UpsertShippingMethodInput = Omit<ShippingMethod, "id" | "createdAt" | "updatedAt">;
/** The rates replace all current ones. */
export type UpsertShippingZoneInput = Pick<ShippingZone, "name" | "countries" | "cities" | "active"> & {
  rates: Array<Omit<ShippingRate, "id" | "shippingMethodName">>;
};
export type UpsertPaymentMethodInput = Omit<PaymentMethod, "id" | "createdAt" | "updatedAt">;

export type TaxRuleSortField = "name" | "region" | "rate" | "active" | "updatedAt";
export type ShippingMethodSortField = "name" | "price" | "estimatedDays" | "active" | "updatedAt";
export type PaymentMethodSortField = "name" | "provider" | "active" | "updatedAt";

export type PlatformListRequest<TSort extends string> = PageRequest<TSort> & {
  active: "all" | "active" | "inactive";
};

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
  defaultCurrency: "EUR",
  defaultWarehouseId: "",
  orderApprovalThreshold: 0,
  lowStockDigestEnabled: false,
  taxMode: "PRODUCT",
  returnWindowDays: 14,
  abandonedCartEnabled: false,
  abandonedCartHours: 24,
  loyaltyEnabled: false,
  loyaltyPointsPerUnit: 1,
  loyaltyPointValue: 0.01,
  referralPoints: 0,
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

/** These endpoints filter `active` as a boolean rather than by state name. */
export function platformListQuery<TSort extends string>({ active, ...request }: PlatformListRequest<TSort>) {
  return {
    ...buildListQuery(request),
    active: active === "all" ? undefined : active === "active",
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

  async listTaxRules(request: PlatformListRequest<TaxRuleSortField>): Promise<PaginatedResponse<TaxRule>> {
    return requestJson<PaginatedResponse<TaxRule>>({
      path: "/taxes",
      query: platformListQuery(request),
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

  async listShippingMethods(request: PlatformListRequest<ShippingMethodSortField>): Promise<PaginatedResponse<ShippingMethod>> {
    return requestJson<PaginatedResponse<ShippingMethod>>({
      path: "/shipping-methods",
      query: platformListQuery(request),
    });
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

  async listShippingZones(): Promise<ShippingZone[]> {
    return requestJson<ShippingZone[]>({ path: "/shipping-zones" });
  },

  async createShippingZone(input: UpsertShippingZoneInput): Promise<ShippingZone> {
    return requestJson<ShippingZone, UpsertShippingZoneInput>({
      method: "POST",
      path: "/shipping-zones",
      body: input,
    });
  },

  async updateShippingZone(zoneId: string, input: UpsertShippingZoneInput): Promise<ShippingZone> {
    return requestJson<ShippingZone, UpsertShippingZoneInput>({
      method: "PATCH",
      path: `/shipping-zones/${encodeURIComponent(zoneId)}`,
      body: input,
    });
  },

  async deleteShippingZone(zoneId: string): Promise<void> {
    await requestJson<unknown>({ method: "DELETE", path: `/shipping-zones/${encodeURIComponent(zoneId)}` });
  },

  async listPaymentMethods(request: PlatformListRequest<PaymentMethodSortField>): Promise<PaginatedResponse<PaymentMethod>> {
    return requestJson<PaginatedResponse<PaymentMethod>>({
      path: "/payment-methods",
      query: platformListQuery(request),
    });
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
