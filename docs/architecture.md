# Architecture

## Project Structure

```text
src/
  app/                         App Router pages and route groups
  components/ui/               shadcn-style primitives
  components/shared/           shell, guards, tables, dialogs, states
  features/                    feature modules and hooks
  hooks/                       cross-feature client hooks
  lib/                         permissions, query keys, CSV, errors, env
  schemas/                     shared Zod schemas
  services/                    typed API and mock REST-shaped services
  stores/                      Zustand client-only state
  types/                       domain, API, and permission contracts
  constants/                   routes and role permission matrix
```

## Development Phases

1. Foundation: domain models, permission matrix, API contracts, query keys, error handling, mock data.
2. Shell: app providers, guarded layout, navigation, breadcrumbs, global search, theme, toasts.
3. Core modules: dashboard, products, categories, inventory, orders, users.
4. Governance: role editor, permission matrix, user overrides, action gates.
5. Platform modules: coupons, taxes, shipping, payments, reviews, notifications, audit logs, settings.
6. Backend integration: replace mock service methods with NestJS REST calls while keeping UI unchanged.

## Routes

| Route | Module | Permission |
| --- | --- | --- |
| `/dashboard` | dashboard | view |
| `/products` | products | view |
| `/categories` | categories | view |
| `/inventory` | inventory | view |
| `/inventory/suppliers`, `/inventory/purchase-orders`, `/inventory/transfers`, `/inventory/stock-counts` | inventory | view |
| `/orders` | orders | view |
| `/orders/new` | orders | create |
| `/returns` | orders | view |
| `/deals` | coupons/deals | view |
| `/gift-cards` | coupons | view |
| `/reviews` | reviews | view |
| `/reports` | reports | view |
| `/customers` | users | view |
| `/support` | support | view |
| `/content` | content | view |
| `/profile` | profile | view |
| `/users` | users | view |
| `/permissions` | permissions | view |
| `/notifications` | notifications | view |
| `/audit-logs` | auditLogs | view |
| `/settings` | settings | view |
| `/settings/taxes` | taxes | view |
| `/settings/shipping`, `/settings/shipping-zones` | shipping | view |
| `/settings/payments` | payments | view |
| `/login`, `/reset-password?token=` | public | none |

## Role Permission Matrix

Actions are `view`, `create`, `update`, `delete`, `approve`, `export`, and `manage`.

- Intern: read-only orders, products and stock, plus own profile and notifications; grant extra actions through per-user overrides. Store customers (shoppers) are not admin users and use the mobile app.
- Worker: operational view/update for products, inventory, orders, reviews, support, notifications, and audit log view.
- Manager: broad create/update/delete/export for catalog and orders, approval actions, settings update, reports, support, content, audit export.
- Administrator: all actions on all modules.

The canonical matrix is in `src/constants/permissions.ts`. User overrides are additive or subtractive through `{ module, action, effect }` records and resolved by `resolveUserPermissions`.

## API Contracts

All collection endpoints should follow:

```ts
type PageRequest = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: { field: string; direction: "asc" | "desc" };
};

type PaginatedResponse<T> = {
  data: T[];
  meta: { page: number; pageSize: number; totalItems: number; totalPages: number };
};
```

Errors should follow:

```ts
type ApiErrorResponse = {
  code: "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "VALIDATION_ERROR" | "CONFLICT" | "SERVER_ERROR";
  errorKey?: string; // stable across languages, e.g. "brand.notFound"
  message: string; // in the dashboard language
  issues?: string[]; // each one already translated
  requestId?: string;
};
```

The API client sends the dashboard language (`sq`, `en`, `de` or `sr`) as `Accept-Language`, so the backend answers errors and validation messages in it.

Expected NestJS REST endpoints:

- `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`
- `GET/POST/PATCH/DELETE /products`, `POST /products/bulk-status`, `POST /products/export`
- `GET/POST/PATCH/DELETE /categories`
- `GET/POST/PATCH/DELETE /brands`
- `GET /inventory`, `POST /inventory/adjustments`, `GET /inventory/movements`, `POST /inventory/export`
- `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/status`, `POST /orders/:id/cancel`, `POST /orders/:id/refund`, `POST /orders/export`
- `GET/POST/PATCH /users`, `PATCH /users/:id/status`, `PATCH /users/:id/permission-overrides`
- `GET/POST/PATCH/DELETE /roles`
- `GET/POST/PATCH/DELETE /deals`, `PATCH /deals/:id/status`, `POST /deals/export`
- `GET/POST/PATCH/DELETE /reviews`, `PATCH /reviews/:id/status`, `POST /reviews/export`
- `GET/POST/PATCH/DELETE /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/mark-all-read`, `POST /notifications/export`
- `GET /audit-logs`, `POST /audit-logs/export`
- `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/2fa`, `POST /auth/2fa/setup|enable|disable`, `/users/:id/reset-2fa`
- `POST /orders` (phone orders), `/orders/:id` plus `/mark-paid`, `/approve`, `/assignee`, `/shipments`, `/refunds`, and PDFs for invoice, credit note and packing slip
- `GET /returns`, `/returns/:id/approve|reject|receive|refund`
- `/suppliers`, `/purchase-orders` (order, receive, cancel), `/stock-transfers`, `/stocktakes` (counts, complete, cancel)
- `/products/import` (CSV, dry run first), `/gift-cards`, `/customers/:id/points`, `/reviews/:id/reply`
- `/support/tickets`, `/faqs`, `/pages`, `GET /reports/:name`, `/reports/export`, `/shipping-zones`

Exact methods and fields: `docs/openapi.json` in the backend repository.
- `PATCH /profile`, `PATCH /profile/store`
- `GET/POST/PATCH/DELETE /taxes`, `/shipping-methods`, `/payment-methods`
- `GET/PATCH /settings`
- `GET/PATCH /coupons`, `/taxes`, `/shipping-methods`, `/payment-methods`, `/reviews`, `/notifications`, `/audit-logs`

Authenticated requests must send:

```http
Authorization: Bearer <accessToken>
```

## Authentication Flow

1. Login validates with Zod and calls `authService.login`. With two-factor on, the API answers 401 `auth.twoFactorRequired`; the form then asks for an authenticator or recovery code and sends the login again with `twoFactorCode`.
2. The service returns `user`, `accessToken`, `refreshToken`, and expiry.
3. Zustand persists the session for client routing and UI state.
4. `RouteGuard` requires a session and a module/action permission.
5. `PermissionGate` protects page content and individual actions.
6. NestJS must enforce the same permission checks in guards/policies. Hidden buttons are not treated as authorization.

## UI Component Plan

Reusable pieces include:

- `DataTable`, `Pagination`, `ConfirmDialog`
- `RouteGuard`, `PermissionGate`
- `PageHeader`, `StatusBadge`, `EmptyState`, `ErrorState`
- form primitives with field-level errors
- app shell with sidebar, top bar, breadcrumbs, search, notifications, profile menu, theme switcher

## Domain Models

Database-independent domain models live in `src/types/domain.ts`: products, variants, categories, brands, warehouses, suppliers, purchase orders, transfers, stock counts, inventory, movements, orders, returns, gift cards, support tickets, FAQ and pages, shipping zones, users, roles, coupons, tax rules, shipping methods, payment methods, reviews, notifications, audit logs, and app settings.

## Mock-to-NestJS Swap

The UI does not import mock data directly. Components use hooks, hooks call services, and services call the NestJS API with `requestJson`.
