# HostelHub

Smart Hostel Discovery & Management Platform connecting students with PGs and giving hostel owners a full CRM — from lead to lease to rent receipt — in one place.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/hostelhub run dev` — run the frontend (port 18573, proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind + shadcn/ui + wouter + TanStack Query + recharts
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth, ~80 endpoints)
- `lib/db/src/schema/` — Drizzle schema (users, hostels, rooms, beds, leads, students, payments, complaints, notifications)
- `artifacts/api-server/src/routes/` — Express route handlers (auth, hostels, rooms, beds, leads, students, payments, complaints, analytics, admin, notifications)
- `artifacts/hostelhub/src/pages/` — React pages split by role: `public/`, `auth/`, `student/`, `owner/`, `admin/`
- `artifacts/hostelhub/src/components/layout/` — Role-aware layouts (PublicLayout, StudentLayout, OwnerLayout, AdminLayout)
- `artifacts/hostelhub/src/lib/AuthContext.tsx` — Auth state (localStorage: `hh_token`, `hh_user`)

## Architecture decisions

- Contract-first: OpenAPI → Orval codegen → typed React Query hooks and Zod schemas used on both client and server
- Auth: simple base64 token (userId:role:timestamp) stored in localStorage; demo mode bypasses API with mock users
- Route protection: `ProtectedRoute` component checks role, redirects to correct portal
- DB queries: use `inArray()` for batch bed/room lookups (never raw SQL `ANY()` which breaks with Drizzle's parameterization)
- Analytics endpoints compute live from DB + generate mock trend data for charts (no separate time-series table needed for MVP)

## Product

Three user roles, ten modules:

**Student** — Browse and filter hostels by city/gender/budget/amenities, view hostel detail with occupancy, book visits, track bookings/complaints/payments, manage profile.

**Owner** — Full CRM dashboard: KPI cards + charts (occupancy, revenue, leads), lead pipeline (Kanban), student management, room & bed inventory with assign/vacate, rent collection with payment recording, complaints with assign/resolve.

**Admin** — Platform overview stats, hostel approval queue (approve/reject), user management (block/unblock).

## Demo accounts (pre-seeded)

| Role | Email | Password |
|------|-------|----------|
| Owner | owner@hostelhub.com | demo123 |
| Student | student@hostelhub.com | demo123 |
| Admin | admin@hostelhub.com | admin123 |

Or use the **Demo Account buttons** on the login page — no password needed.

## Gotchas

- Always run `pnpm run typecheck:libs` after editing `lib/db/src/schema/` — stale lib declarations cause missing-export errors in API server routes
- Run `pnpm --filter @workspace/api-spec run codegen` after editing `openapi.yaml` — it rebuilds both libs automatically
- Use `inArray()` from drizzle-orm for batch WHERE clauses on arrays (not `sql\`= ANY(...)\``)
- `pnpm --filter @workspace/db run push-force` if push fails with column conflicts

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
