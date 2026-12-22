# Ecommerce Dashboard

[![CI](https://github.com/arditvezaj/ecommerce-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/arditvezaj/ecommerce-dashboard/actions/workflows/ci.yml)

Production-oriented Next.js App Router dashboard for e-commerce operations: products, inventory, orders, users, roles, permissions, settings, and supporting commerce modules.

## Stack

- Next.js App Router with strict TypeScript
- TanStack Query for server state, mutations, pagination, cache invalidation, and optimistic updates
- Zustand for client-only UI/auth preferences
- Tailwind CSS with shadcn-style reusable primitives
- React Hook Form and Zod for forms and validation
- Mock REST-shaped service layer ready to swap to a NestJS backend

## Setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:3000`.

Demo accounts use password `password123`:

- `admin@example.com`
- `manager@example.com`
- `worker@example.com`

## Scripts

```bash
pnpm lint
pnpm test
pnpm exec tsc --noEmit
pnpm build
```

## Backend Connection

The UI calls feature services in `src/services/*`. Mock mode is controlled by:

```bash
NEXT_PUBLIC_API_MODE=mock
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

To connect NestJS, set `NEXT_PUBLIC_API_MODE=rest`, then replace the mock branches in the service modules with `requestJson` calls using the contracts documented in [docs/architecture.md](docs/architecture.md).
