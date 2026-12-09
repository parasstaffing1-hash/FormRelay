# `src/index.tsx` Modular Refactoring Plan

`src/index.tsx` currently spans ~3,000 lines across public ingestion, admin SSR pages, auth/2FA, webhooks, workflows, and cron handling. All new premium endpoints are already mounted as modular Hono sub-routers under `src/routes/`:

- `src/routes/billing.ts` → `/billing/*` (Stripe Checkout, Billing Portal, Plan Catalog, Quota, Webhook)
- `src/routes/compliance.ts` → `/api/v1/compliance/*` (Hash-chain compliance proof export + on-demand synthetic uptime probe)
- `src/routes/abandon.ts` → `/f/:id/abandon` (Partial-submission abandonment recovery beacon)

## Recommended Next Extractions (Zero Breaking Changes)

| Target File | Current Line Range in `src/index.tsx` | Route Prefix |
| :--- | :--- | :--- |
| `src/routes/assets.ts` | ~498–510, 1568 | `/assets/*`, `/embed.js` |
| `src/routes/ingest.ts` | ~535–1180 | `/f/:id`, `/f/:id/save`, `/s/:slug` |
| `src/routes/auth.ts` | ~1185–1300 | `/admin/login`, `/admin/login/2fa`, `/admin/logout`, `/invite/:token` |
| `src/routes/receipts.ts` | ~1450–1545 | `/r/:token/*` (GDPR respondent receipt, export, erase) |
| `src/routes/admin-forms.ts` | ~1575–2260 | `/admin/forms/*` |
| `src/routes/admin-submissions.ts` | ~2264–2550 | `/admin/submissions/*`, `/admin/dead-letters/*`, `/admin/contacts/*` |

Extract one sub-router per PR, moving shared middleware (`requireAdmin`, `workspaceId`, `clientIp`) into `src/middleware.ts`, and verify with `npm test && npm run typecheck` after each extraction.
