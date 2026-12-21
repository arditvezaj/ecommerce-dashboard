import type {
  ModuleKey,
  PermissionAction,
  PermissionMap,
  PermissionOverride,
} from "@/types/permissions";

export type EntityId = string;

export type EntityTimestamps = {
  createdAt: string;
  updatedAt: string;
};

export type RoleName = "Intern" | "Worker" | "Manager" | "Administrator";

export type Role = EntityTimestamps & {
  id: EntityId;
  name: RoleName | string;
  description: string;
  permissions: PermissionMap;
  system: boolean;
};

export type AccountStatus = "active" | "suspended" | "deactivated";

export type User = EntityTimestamps & {
  id: EntityId;
  name: string;
  email: string;
  avatarUrl?: string;
  roleId: EntityId;
  roleName: RoleName | string;
  accountStatus: AccountStatus;
  lastLoginAt?: string;
  customPermissions: PermissionOverride[];
  activityHistory: UserActivity[];
};

export type UserActivity = {
  id: EntityId;
  action: string;
  module: ModuleKey;
  happenedAt: string;
};

export type ProductStatus = "draft" | "active" | "archived" | "out-of-stock";
export type AvailabilityStatus = "available" | "backorder" | "unavailable";

export type ProductVariant = {
  id: EntityId;
  name: string;
  sku: string;
  size?: string;
  color?: string;
  stockQuantity: number;
};

export type ProductImage = {
  id: EntityId;
  url: string;
  alt: string;
};

export type Product = EntityTimestamps & {
  id: EntityId;
  name: string;
  slug: string;
  sku: string;
  description: string;
  shortDescription: string;
  categoryId: EntityId;
  subcategoryId?: EntityId;
  brandId: EntityId;
  basePrice: number;
  discountPrice?: number;
  costPrice: number;
  taxRate: number;
  images: ProductImage[];
  variants: ProductVariant[];
  stockQuantity: number;
  lowStockThreshold: number;
  availability: AvailabilityStatus;
  status: ProductStatus;
  featured: boolean;
  seoTitle: string;
  seoDescription: string;
};

export type Category = EntityTimestamps & {
  id: EntityId;
  parentId?: EntityId;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  active: boolean;
  displayOrder: number;
};

export type Brand = EntityTimestamps & {
  id: EntityId;
  name: string;
  slug: string;
  description: string;
  active: boolean;
  displayOrder: number;
};

export type Warehouse = {
  id: EntityId;
  name: string;
  code: string;
};

export type InventoryItem = {
  productId: EntityId;
  productName: string;
  sku: string;
  variantId?: EntityId;
  variantName?: string;
  warehouseId: EntityId;
  warehouseName: string;
  currentStock: number;
  incomingStock: number;
  outgoingStock: number;
  lowStockThreshold: number;
  updatedAt: string;
};

export type StockAdjustmentReason =
  | "cycle-count"
  | "damage"
  | "incoming-shipment"
  | "return"
  | "manual-correction";

export type StockMovement = {
  id: EntityId;
  productId: EntityId;
  variantId?: EntityId;
  warehouseId: EntityId;
  type: "incoming" | "outgoing" | "adjustment";
  quantity: number;
  reason: StockAdjustmentReason;
  note?: string;
  actorUserId: EntityId;
  happenedAt: string;
};

export type OrderStatus = "pending" | "delivered" | "cancelled" | "refunded";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type FulfillmentStatus = "unfulfilled" | "partial" | "fulfilled";

export type CustomerSummary = {
  /** Empty for guest orders: the API fills name and email from the shipping address. */
  id: EntityId;
  name: string;
  email: string;
  phone?: string;
};

export type Customer = EntityTimestamps & {
  id: EntityId;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  accountStatus: AccountStatus;
  /** False for guest customers created from orders without an app account. */
  registered: boolean;
  lastLoginAt: string | null;
  orderCount: number;
  totalSpent: number;
};

export type CustomerAddress = {
  id: EntityId;
  label: string | null;
  name: string;
  phone: string | null;
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postalCode: string | null;
  country: string;
  isDefault: boolean;
};

export type CustomerDetail = Customer & {
  addresses: CustomerAddress[];
  recentOrders: Order[];
  stats: {
    orderCount: number;
    totalSpent: number;
    lastOrderAt: string | null;
  };
};

export type OrderItem = {
  id: EntityId;
  productId: EntityId;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
};

export type ShippingAddress = {
  name: string;
  line1: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  phone?: string;
  /** Stored on guest orders, which have no customer account. */
  email?: string;
};

/** Open request from a staff member (mobile app) for a manager to refund the order. */
export type OrderRefundRequest = {
  requestedAt: string;
  reason: string;
  /** Staff user who asked; the API returns the id only. */
  requestedById: EntityId | null;
};

/** The invoice issued with the order; GET /orders/:id/invoice downloads its PDF. */
export type OrderInvoice = {
  number: string;
  issuedAt: string;
};

export type OrderTimelineEvent = {
  id: EntityId;
  /** Raw event status from the API, e.g. "SHIPPED", "PAID", "PAYMENT_FAILED". */
  status?: string;
  label: string;
  description: string;
  happenedAt: string;
};

export type Order = EntityTimestamps & {
  id: EntityId;
  orderNumber: string;
  /** Null for guest orders (no customer account). */
  customerId: EntityId | null;
  customer: CustomerSummary;
  paymentMethodId: EntityId | null;
  /** True for guest-checkout orders not (yet) attached to a customer account. */
  guest?: boolean;
  /** "stripe" for card payments made in the app; null for offline methods (cash on delivery...). */
  paymentProvider?: string | null;
  /** When the card payment was received. */
  paidAt?: string | null;
  /** An unpaid card order is cancelled automatically at this time. */
  paymentDueAt?: string | null;
  refundRequest: OrderRefundRequest | null;
  invoice: OrderInvoice | null;
  items: OrderItem[];
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  status: OrderStatus;
  subtotal: number;
  taxTotal: number;
  shippingTotal: number;
  discountTotal: number;
  total: number;
  shippingAddress: ShippingAddress;
  internalNotes: string;
  timeline: OrderTimelineEvent[];
};

export type Coupon = EntityTimestamps & {
  id: EntityId;
  name: string;
  code: string;
  description: string;
  type: "percentage" | "fixed";
  value: number;
  active: boolean;
  usageCount: number;
  usageLimit?: number;
  minimumOrderValue?: number;
  startsAt?: string;
  endsAt?: string;
};

export type TaxRule = EntityTimestamps & {
  id: EntityId;
  name: string;
  region: string;
  country?: string | null;
  /** Percentage, e.g. 20 for 20%. */
  rate: number;
  active: boolean;
};

export type ShippingMethod = EntityTimestamps & {
  id: EntityId;
  name: string;
  price: number;
  active: boolean;
  estimatedDays: string;
};

export type PaymentMethod = EntityTimestamps & {
  id: EntityId;
  name: string;
  provider: string;
  active: boolean;
};

export type Review = EntityTimestamps & {
  id: EntityId;
  productId: EntityId;
  productName: string;
  authorName: string;
  rating: number;
  status: "pending" | "approved" | "rejected";
  comment: string;
};

export type NotificationItem = {
  id: EntityId;
  title: string;
  message: string;
  read: boolean;
  module: ModuleKey;
  createdAt: string;
};

export type AuditLog = {
  id: EntityId;
  actor: string;
  action: PermissionAction;
  module: ModuleKey;
  target: string;
  createdAt: string;
};

export type AppSettings = {
  storeName: string;
  storeDescription: string;
  storeLogoUrl?: string;
  storefrontUrl?: string;
  supportEmail: string;
  defaultCurrency: "USD" | "EUR" | "HUF";
  defaultWarehouseId: EntityId;
  orderApprovalThreshold: number;
  lowStockDigestEnabled: boolean;
};

export type DashboardMetrics = {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  lowStockProducts: number;
  pendingOrders: number;
  salesByDay: Array<{ label: string; revenue: number; orders: number }>;
  bestSellingProducts: Array<{ productId: EntityId; name: string; units: number; revenue: number }>;
  recentActivity: AuditLog[];
  roleWidgets: Array<{ title: string; value: string; description: string }>;
};
