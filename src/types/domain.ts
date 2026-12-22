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
  /** What the API allows this user, role and overrides combined; absent on old sessions. */
  effectivePermissions?: PermissionMap;
  twoFactorEnabled?: boolean;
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

/** Texts per dashboard language, e.g. `{ de: { name: "…" } }`; missing ones fall back to the main text. */
export type Translations<TField extends string = string> = Partial<
  Record<string, Partial<Record<TField, string>>>
>;

export type ProductTranslationField =
  | "name"
  | "shortDescription"
  | "description"
  | "seoTitle"
  | "seoDescription";

export type ProductVariant = {
  id: EntityId;
  name: string;
  sku: string;
  size?: string;
  color?: string;
  stockQuantity: number;
  barcode?: string | null;
  /** Price of this option when it differs from the product's. */
  price?: number | null;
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
  barcode?: string | null;
  /** Used by weight-based shipping rates. */
  weightGrams?: number | null;
  /** Which tax rule applies when taxes follow the delivery country. */
  taxClass?: string;
  translations?: Translations<ProductTranslationField> | null;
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
  translations?: Translations<"name" | "description"> | null;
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
  active?: boolean;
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

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "partially_refunded";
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
  loyaltyPoints?: number;
  emailVerifiedAt?: string | null;
  marketingOptInAt?: string | null;
};

/** One change of a customer's points; negative when spent or taken away. */
export type LoyaltyEntry = {
  id: EntityId;
  points: number;
  note?: string | null;
  reason?: string | null;
  type?: string | null;
  orderId?: EntityId | null;
  createdAt: string;
};

export type CustomerPoints = {
  points: number;
  history: LoyaltyEntry[];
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
  variantId?: EntityId | null;
  /** What the line costs before its share of the discount. */
  totalPrice?: number;
  /** This line's share of the order discount. */
  discountTotal?: number;
  costPrice?: number | null;
  refundedQuantity?: number;
  shippedQuantity?: number;
};

export type ShippingAddress = {
  name: string;
  line1: string;
  line2?: string;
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

export type ShipmentStatus = "shipped" | "delivered" | "failed";

/** One parcel of an order. */
export type Shipment = {
  id: EntityId;
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  status: ShipmentStatus;
  note?: string | null;
  shippedAt: string;
  deliveredAt: string | null;
  items: Array<{ orderItemId: EntityId; quantity: number }>;
};

export type OrderRefund = {
  id: EntityId;
  status: "pending" | "succeeded" | "failed";
  /** paymentAmount + giftCardAmount. */
  amount: number;
  paymentAmount: number;
  giftCardAmount: number;
  provider: string;
  reason?: string | null;
  creditNoteNumber: string | null;
  createdAt: string;
};

export type ReturnStatus =
  | "requested"
  | "approved"
  | "rejected"
  | "received"
  | "refunded"
  | "cancelled";

export type ReturnRequest = EntityTimestamps & {
  id: EntityId;
  number: string;
  orderId: EntityId;
  status: ReturnStatus;
  /** damaged, wrong_item, not_as_described, changed_mind or other. */
  reason: string;
  comment: string | null;
  photos: string[];
  /** The store's answer, shown to the customer. */
  staffNote: string | null;
  items: Array<{
    orderItemId: EntityId;
    productId: EntityId | null;
    name: string;
    sku: string;
    quantity: number;
  }>;
  order: { id: EntityId; number: string; grandTotal: number };
  customerName: string;
  customerEmail: string;
  refunds: Array<{ id: EntityId; amount: number; status: string }>;
};

export type OrderSource = "store" | "staff";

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
  /** Sum of all refunds so far. */
  refundedTotal?: number;
  /** Part of the total paid with a gift card. */
  giftCardTotal?: number;
  loyaltyPointsUsed?: number;
  /** Part of the discount paid for with loyalty points. */
  loyaltyDiscount?: number;
  /** What the buyer pays in money: total minus gift card. */
  amountDue?: number;
  couponCode?: string | null;
  shippingMethodId?: EntityId | null;
  /** Held by the approval threshold until a manager approves it. */
  awaitingApproval?: boolean;
  assignedTo?: { id: EntityId; name: string } | null;
  /** "staff" for phone orders entered in the dashboard. */
  source?: OrderSource;
  /** Set by Stripe when the customer disputes the card payment, e.g. "needs_response". */
  disputeStatus?: string | null;
  shipments?: Shipment[];
  refunds?: OrderRefund[];
  returns?: Array<{ id: EntityId; number: string; status: ReturnStatus }>;
  shippingAddress: ShippingAddress;
  internalNotes: string;
  timeline: OrderTimelineEvent[];
};

export type Coupon = EntityTimestamps & {
  id: EntityId;
  name: string;
  code: string;
  description: string;
  type: "percentage" | "fixed" | "free_shipping";
  value: number;
  active: boolean;
  usageCount: number;
  usageLimit?: number | null;
  minimumOrderValue?: number | null;
  /** Uses per customer (or guest email). */
  perCustomerLimit?: number | null;
  firstOrderOnly?: boolean;
  /** Discount only these products and categories; both empty = everything. */
  productIds?: EntityId[];
  categoryIds?: EntityId[];
  startsAt?: string | null;
  endsAt?: string | null;
};

export type GiftCard = EntityTimestamps & {
  id: EntityId;
  /** End of the code; the whole code is only known when the card is created. */
  last4: string;
  initialBalance: number;
  balance: number;
  active: boolean;
  expiresAt: string | null;
  recipientEmail: string | null;
  recipientName: string | null;
  message?: string | null;
};

export type CreatedGiftCard = GiftCard & { code: string; emailed: boolean };

export type GiftCardDetail = GiftCard & {
  transactions: Array<{
    id: EntityId;
    amount: number;
    note: string | null;
    orderId: EntityId | null;
    createdAt: string;
  }>;
};

export type TaxRule = EntityTimestamps & {
  id: EntityId;
  name: string;
  region: string;
  country?: string | null;
  /** Matches the products' tax class. */
  taxClass?: string;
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
  images?: string[];
  /** The store's public answer. */
  reply?: string | null;
  repliedAt?: string | null;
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
  /** PRODUCT: each product's own rate. DESTINATION: the tax rules of the delivery country. */
  taxMode: "PRODUCT" | "DESTINATION";
  /** Days after delivery a return can be requested; 0 turns returns off. */
  returnWindowDays: number;
  abandonedCartEnabled: boolean;
  abandonedCartHours: number;
  loyaltyEnabled: boolean;
  loyaltyPointsPerUnit: number;
  loyaltyPointValue: number;
  referralPoints: number;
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

export type ShippingRate = {
  id: EntityId;
  shippingMethodId: EntityId;
  shippingMethodName: string;
  price: number;
  minWeightGrams: number;
  /** Up to but not including; null = no limit. */
  maxWeightGrams: number | null;
  estimatedDays: string | null;
};

export type ShippingZone = EntityTimestamps & {
  id: EntityId;
  name: string;
  /** ISO codes. */
  countries: string[];
  /** Empty = the whole country. */
  cities: string[];
  active: boolean;
  rates: ShippingRate[];
};

export type SupportTicketStatus = "open" | "waiting_customer" | "closed";

export type SupportTicket = EntityTimestamps & {
  id: EntityId;
  number: string;
  subject: string;
  status: SupportTicketStatus;
  assignedToId: EntityId | null;
  customer: { id: EntityId; name: string; email: string; phone?: string | null };
};

export type SupportTicketDetail = SupportTicket & {
  order: { id: EntityId; number: string } | null;
  messages: Array<{
    id: EntityId;
    /** Null when the customer wrote it. */
    staffId: EntityId | null;
    staffName: string | null;
    body: string;
    images: string[];
    createdAt: string;
  }>;
};

export type FaqItem = EntityTimestamps & {
  id: EntityId;
  question: string;
  answer: string;
  topic: string | null;
  displayOrder: number;
  active: boolean;
  translations: Translations<"question" | "answer" | "topic"> | null;
};

export type ContentPage = EntityTimestamps & {
  id: EntityId;
  slug: string;
  title: string;
  /** Markdown. */
  body: string;
  version: number;
  published: boolean;
  publishedAt: string | null;
  translations: Translations<"title" | "body"> | null;
};

export type Supplier = EntityTimestamps & {
  id: EntityId;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
  notes: string | null;
  active: boolean;
  _count?: { purchaseOrders: number };
};

export type PurchaseOrderStatus = "draft" | "ordered" | "partially_received" | "received" | "cancelled";

export type PurchaseOrderItem = {
  id: EntityId;
  productId: EntityId;
  variantId: EntityId | null;
  name: string;
  sku: string;
  quantity: number;
  receivedQuantity: number;
  unitCost: number;
  lineTotal: number;
};

export type PurchaseOrder = EntityTimestamps & {
  id: EntityId;
  number: string;
  status: PurchaseOrderStatus;
  supplierId: EntityId;
  supplier: { id: EntityId; name: string };
  warehouseId: EntityId;
  expectedAt: string | null;
  orderedAt?: string | null;
  receivedAt?: string | null;
  notes: string | null;
  items: PurchaseOrderItem[];
  total: number;
};

export type StockTransfer = {
  id: EntityId;
  number: string;
  fromWarehouseId: EntityId;
  toWarehouseId: EntityId;
  fromWarehouseName: string;
  toWarehouseName: string;
  note: string | null;
  items: Array<{ id: EntityId; name: string; sku: string; quantity: number }>;
  createdAt: string;
};

export type StocktakeStatus = "open" | "completed" | "cancelled";

export type Stocktake = {
  id: EntityId;
  number: string;
  status: StocktakeStatus;
  warehouseId: EntityId;
  note: string | null;
  createdAt: string;
  completedAt: string | null;
  _count?: { items: number };
};

export type StocktakeDetail = Stocktake & {
  items: Array<{
    id: EntityId;
    name: string;
    sku: string;
    expected: number;
    /** Null until someone counted it. */
    counted: number | null;
    difference: number | null;
  }>;
};
