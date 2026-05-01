# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains a shop billing mobile app (Kade Billing) built with Expo/React Native.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### Kade Billing (Mobile App) — `artifacts/kade-billing`
Expo/React Native shop billing app with:
- **Product Management**: Add/edit/delete products with English + Sinhala names, unit (piece/kg/g/ml/L), and price
- **Billing Screen**: Search bar with autocomplete, add to cart, custom price override, quantity entry
- **Checkout**: Cash payment entry, automatic change/balance calculation
- **Receipt**: On-screen receipt with Sinhala product names, print button for Bluetooth thermal printers
- **History**: Past bills with daily revenue summary
- **Storage**: AsyncStorage (no backend needed)

### API Server — `artifacts/api-server`
Express + TypeScript API server (health check endpoint by default).

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Key Files

- `artifacts/kade-billing/context/AppContext.tsx` — shared state: products, cart, bills
- `artifacts/kade-billing/app/(tabs)/index.tsx` — Bill tab (main billing interface)
- `artifacts/kade-billing/app/(tabs)/products.tsx` — Product management
- `artifacts/kade-billing/app/(tabs)/history.tsx` — Bill history
- `artifacts/kade-billing/app/product-add.tsx` — Add/edit product modal

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
