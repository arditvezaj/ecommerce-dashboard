import { requestJson } from "@/services/api-client";
import type { EntityId } from "@/types/domain";

/** The public shop endpoints phone orders use, so staff see exactly what the shop would charge. */
export type StoreCheckoutOptions = {
  currency: string;
  paymentMethods: Array<{
    id: EntityId;
    name: string;
    provider: string | null;
    /** Paid by card in the customer's app; not possible for orders taken by staff. */
    online: boolean;
  }>;
};

export type QuoteRequest = {
  items: Array<{ productId: EntityId; variantId?: EntityId; quantity: number }>;
  shippingMethodId?: EntityId;
  couponCode?: string;
  country?: string;
  city?: string;
};

export type Quote = {
  items: Array<{
    productId: EntityId;
    variantId: EntityId | null;
    name: string;
    variantName: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    available: boolean;
    unavailableReason: string | null;
  }>;
  summary: {
    subtotal: number;
    discountTotal: number;
    taxTotal: number;
    shippingTotal: number;
    total: number;
    couponError?: string;
    shippingError?: string;
  };
};

export type ShippingOption = {
  id: EntityId;
  name: string;
  description: string | null;
  estimatedDays: string | null;
  available: boolean;
  price: number;
};

export const storeService = {
  async checkoutOptions(): Promise<StoreCheckoutOptions> {
    return requestJson<StoreCheckoutOptions>({ path: "/store/config", auth: false });
  },

  async quote(input: QuoteRequest): Promise<Quote> {
    return requestJson<Quote, QuoteRequest>({
      method: "POST",
      path: "/store/cart/quote",
      body: input,
      auth: false,
    });
  },

  async shippingOptions(input: QuoteRequest): Promise<ShippingOption[]> {
    return requestJson<ShippingOption[], QuoteRequest>({
      method: "POST",
      path: "/store/cart/shipping-options",
      body: input,
      auth: false,
    });
  },
};
