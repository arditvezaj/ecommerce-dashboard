# Ecommerce Dashboard

[![CI](https://github.com/arditvezaj/ecommerce-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/arditvezaj/ecommerce-dashboard/actions/workflows/ci.yml)

Next.js admin dashboard for running an online store: products, inventory, orders, users, roles and settings. It is the staff side of an e-commerce platform, with a [NestJS backend](https://github.com/arditvezaj/ecommerce-backend) and a [React Native shopping app](https://github.com/arditvezaj/ecommerce-app).

<!-- Screenshot: add docs/screenshot.png (dashboard overview) here -->

## Live demo

Not deployed yet. It runs on a built-in mock API, so it works locally without the backend (see [Setup](#setup)).

## Features

- **Dashboard overview** with revenue, orders, stock levels and team activity
- **Catalog:** products, categories and inventory
- **Sales:** orders, customers, deals and coupons, reviews
- **Team and access:** users, roles, a permission matrix and per-user overrides
- **Operations:** notifications, audit logs and store settings
- **CSV exports** for orders, customers, inventory, products and more
- **Permission-aware UI:** pages and buttons appear only for the actions a user is allowed to do
- **Three languages:** English, Albanian and German
- **Light, dark and system themes**

## Stack

| Area | Choice |
| --- | --- |
| Framework | Next.js (App Router), strict TypeScript |
| Server state | TanStack Query |
| Client state | Zustand |
| Forms | React Hook Form + Zod |
| UI | Tailwind CSS with shadcn-style components |
| Tooling | Vitest, ESLint, GitHub Actions |

## Key decisions

- **A service layer between the UI and the API.** Pages call typed services in `src/services/*`, never `fetch` directly. Each service has a mock mode and a REST mode, so the whole UI was built before the backend existed, and switching to the real API is one environment variable.
- **TanStack Query for server data, Zustand for UI state.** Lists, pagination, cache invalidation and optimistic updates live in TanStack Query. Zustand only holds the auth session, theme and toasts, so there is one source of truth for each kind of data.
- **Permissions resolved in one place.** A role permission matrix plus per-user allow and deny overrides is combined by a single `resolveUserPermissions` function. Route guards and action buttons both use it, so the UI can't drift from the rules.
- **Zod schemas for every form.** Schemas in `src/schemas/` validate form input and give React Hook Form fully typed values, including business rules like "a discount must be lower than the base price".
- **Feature folders.** Each module (`products`, `orders`, `roles`, …) keeps its hooks and components together in `src/features/`, so a feature can be changed without touching the others.

The full structure, routes and permission matrix are in [docs/architecture.md](docs/architecture.md).

## Setup

Requirements: Node.js 22 and pnpm 10.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:3000`. Demo accounts all use the password `password123`:

| Role | Email |
| --- | --- |
| Admin | `admin@example.com` |
| Manager | `manager@example.com` |
| Worker | `worker@example.com` |

To use the real backend instead of mock data:

```bash
NEXT_PUBLIC_API_MODE=rest
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
```

## Tests

```bash
pnpm test               # Vitest
pnpm lint
pnpm exec tsc --noEmit  # typecheck
```

Tests cover permission resolution (roles plus overrides), list filtering, sorting and pagination, and product form validation. CI runs lint, typecheck and tests on every push.
