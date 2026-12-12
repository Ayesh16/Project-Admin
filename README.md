# EstateHub – Admin Portal

React + Vite portal for EstateHub staff: moderators, support, operations admins and super admins.
Buyers, owners and agents use the customer website (estatehub-customer-web) instead.

## What it does

| Page | Who sees it (permission) | What for |
|---|---|---|
| Dashboard | every staff role (`admin:portal`) | Counts for the areas your role can see; the oldest listing waiting for review |
| Moderation queue | `moderation:review` | Submitted listings, oldest first, with how long each has waited (BRD FR-061) |
| Review a listing | `moderation:review` | Full listing incl. private address, automatic checks, history, decision with reason (FR-062–FR-064) |
| All listings | `moderation:review` | Find any listing by reference (EH000012), title, city or status, e.g. to pause a live one (FR-063) |
| Users | `user:view` (change status: `user:manage`) | Find users; suspend or reactivate with a reason (FR-067) |
| Audit log | `audit:view` | Every staff action: who, what, when, why (FR-068) |

The menu and the pages follow the permissions the API returns from `GET /auth/me`. The **server**
enforces every rule again on each request; the checks here only decide what to show.

A buyer, owner or agent who signs in here is told the account cannot use the admin portal and is
logged straight out.

## Getting started

Needs the API running on http://localhost:4000 (see estatehub-server). Without MongoDB, start it
with `npm run dev:memory` there; it prints sample staff accounts.

```bash
npm install
cp .env.example .env     # VITE_API_URL, default /api/v1 (proxied to the API by Vite)
npm run dev              # http://localhost:5174
```

| Script | Purpose |
|---|---|
| `npm run dev` | Vite dev server on port 5174, proxying `/api` and `/uploads` to the API |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit tests (Vitest) for the formatting and review-check helpers |

**Local development note:** browsers share cookies between `localhost` ports, so signing in here
also changes who is signed in on the customer website (port 5173), and the other way round. In
production the two apps run on separate subdomains with host-only cookies, so this does not happen.

## Code layout

```
src/
  config/labels.js        API values -> display text; DECISIONS mirrors the server's state machine
  services/api.js         the only file that calls fetch (same as the customer site)
  hooks/useAuth.js        current user, staff check, login/logout
  hooks/useAdmin.js       every admin API call as a React Query hook
  hooks/useFilters.js     filters and page number kept in the URL
  components/             Layout (sidebar), RequireAuth, StatusPill, AuditLine, States, Field, Pagination
  pages/                  Login, Dashboard, Moderation (+ /moderation/next), Properties, Users, Audit
  pages/review/           ReviewPage and DecisionPanel
  utils/format.js         prices in lakh/crore, India time, "waiting 2 days 3 h"
  utils/reviewChecks.js   hints for moderators (missing details, few photos, phone numbers in text)
```
