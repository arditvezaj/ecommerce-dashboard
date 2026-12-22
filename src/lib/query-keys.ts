import type { PageRequest } from "@/types/api";

export const queryKeys = {
  auth: {
    me: (userId?: string) => ["auth", "me", userId] as const,
    twoFactor: (userId?: string) => ["auth", "twoFactor", userId] as const,
  },
  dashboard: {
    all: () => ["dashboard"] as const,
    metrics: (range: string, roleId?: string) => ["dashboard", "metrics", range, roleId] as const,
  },
  products: {
    all: () => ["products"] as const,
    lists: () => ["products", "list"] as const,
    list: (request: PageRequest<string>) => ["products", "list", request] as const,
    detail: (id: string) => ["products", "detail", id] as const,
    /** Under "list", so product changes refresh it too. */
    search: (term: string) => ["products", "list", "search", term] as const,
  },
  categories: {
    all: () => ["categories"] as const,
  },
  brands: {
    all: () => ["brands"] as const,
  },
  inventory: {
    lists: () => ["inventory", "list"] as const,
    list: (request: PageRequest<string>, warehouseId?: string) =>
      ["inventory", "list", request, warehouseId] as const,
    movements: (productId?: string) => ["inventory", "movements", productId] as const,
  },
  orders: {
    lists: () => ["orders", "list"] as const,
    list: (request: PageRequest<string>) => ["orders", "list", request] as const,
    /** Under "list", so every order change that refreshes lists refreshes the count too. */
    refundRequestCount: () => ["orders", "list", "refundRequestCount"] as const,
    details: () => ["orders", "detail"] as const,
    detail: (id: string) => ["orders", "detail", id] as const,
    checkoutOptions: () => ["orders", "checkoutOptions"] as const,
    quote: (kind: "quote" | "shipping", request: unknown) => ["orders", kind, request] as const,
  },
  /** Suppliers, purchase orders, transfers and stock counts. */
  stock: {
    all: () => ["stock"] as const,
    suppliers: (request: PageRequest<string>) => ["stock", "suppliers", request] as const,
    purchaseOrders: (request: PageRequest<string>) => ["stock", "purchaseOrders", request] as const,
    purchaseOrder: (id: string) => ["stock", "purchaseOrder", id] as const,
    transfers: (request: PageRequest<string>) => ["stock", "transfers", request] as const,
    stocktakes: (request: PageRequest<string>) => ["stock", "stocktakes", request] as const,
    stocktake: (id: string) => ["stock", "stocktake", id] as const,
  },
  returns: {
    all: () => ["returns"] as const,
    list: (request: PageRequest<string>) => ["returns", "list", request] as const,
    detail: (id: string) => ["returns", "detail", id] as const,
  },
  users: {
    lists: () => ["users", "list"] as const,
    list: (request: PageRequest<string>) => ["users", "list", request] as const,
    detail: (id: string) => ["users", "detail", id] as const,
  },
  customers: {
    all: () => ["customers"] as const,
    lists: () => ["customers", "list"] as const,
    list: (request: PageRequest<string>) => ["customers", "list", request] as const,
    detail: (id: string) => ["customers", "detail", id] as const,
    points: (id: string) => ["customers", "points", id] as const,
  },
  roles: {
    all: () => ["roles"] as const,
  },
  deals: {
    lists: () => ["deals", "list"] as const,
    list: (request: PageRequest<string>) => ["deals", "list", request] as const,
  },
  giftCards: {
    all: () => ["giftCards"] as const,
    list: (request: PageRequest<string>) => ["giftCards", "list", request] as const,
    detail: (id: string) => ["giftCards", "detail", id] as const,
  },
  reviews: {
    lists: () => ["reviews", "list"] as const,
    list: (request: PageRequest<string>) => ["reviews", "list", request] as const,
  },
  support: {
    lists: () => ["support", "list"] as const,
    list: (request: PageRequest<string>) => ["support", "list", request] as const,
    detail: (id: string) => ["support", "detail", id] as const,
  },
  content: {
    faqs: () => ["content", "faqs"] as const,
    pages: () => ["content", "pages"] as const,
  },
  reports: {
    detail: (name: string, request: unknown) => ["reports", name, request] as const,
  },
  notifications: {
    lists: () => ["notifications", "list"] as const,
    list: (request: PageRequest<string>) => ["notifications", "list", request] as const,
  },
  auditLogs: {
    lists: () => ["auditLogs", "list"] as const,
    list: (request: PageRequest<string>) => ["auditLogs", "list", request] as const,
  },
  settings: {
    all: () => ["settings"] as const,
    list: (kind: string, request: PageRequest<string>) => ["settings", kind, "list", request] as const,
    shippingZones: () => ["settings", "shippingZones"] as const,
    overview: () => ["settings", "overview"] as const,
  },
};
