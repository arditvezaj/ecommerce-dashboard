import type { PageRequest } from "@/types/api";

export const queryKeys = {
  auth: {
    me: (userId?: string) => ["auth", "me", userId] as const,
  },
  dashboard: {
    metrics: (range: string, roleId?: string) => ["dashboard", "metrics", range, roleId] as const,
  },
  products: {
    lists: () => ["products", "list"] as const,
    list: (request: PageRequest<string>) => ["products", "list", request] as const,
    detail: (id: string) => ["products", "detail", id] as const,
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
    detail: (id: string) => ["orders", "detail", id] as const,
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
  },
  roles: {
    all: () => ["roles"] as const,
  },
  deals: {
    lists: () => ["deals", "list"] as const,
    list: (request: PageRequest<string>) => ["deals", "list", request] as const,
  },
  reviews: {
    lists: () => ["reviews", "list"] as const,
    list: (request: PageRequest<string>) => ["reviews", "list", request] as const,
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
    overview: () => ["settings", "overview"] as const,
  },
};
