# CampusHub Frontend — System Architecture

> **React 19 + TypeScript + Vite PWA** client providing the student P2P marketplace, payment and settlement tracking, eKYC capture flow, admin governance console, and Smart Locker Digital Twin / Kiosk interfaces.

[![CampusHub Frontend CI](https://github.com/canhhocit/CampusHub-Frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/canhhocit/CampusHub-Frontend/actions/workflows/ci.yml)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646cff.svg)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-38bdf8.svg)](https://tailwindcss.com/)

**CampusHub Ecosystem:** **CampusHub-Frontend** · [CampusHub-Backend](https://github.com/canhhocit/CampusHub-Backend) · [CampusHub-OCR](https://github.com/canhhocit/CampusHub-OCR)

---

## Local development

Use Node.js 22.23 or a compatible release with TypeScript stripping enabled. Start the [backend](https://github.com/canhhocit/CampusHub-Backend) on port 8080, then run the following commands from the frontend root.

```sh
npm ci
npm run dev
```

On port 5173 the default API origin is `http://localhost:8080`. Other ports use the page origin. Set `VITE_API_BASE_URL` at build time to override this behavior. Only use public configuration in `VITE_*` variables.

Run `npm run lint`, `npm test` and `npm run build` before release. The [Compose guide](https://github.com/canhhocit/CampusHub-Deployment) describes the static volume, API proxy and deployment settings.

## 1. System Context & Runtime Delivery

`CampusHub-Frontend` is compiled into static SPA/PWA assets and served directly by **Nginx** from a shared Docker volume (`frontend_dist`). It holds **no server secrets** (Cloudinary, PayOS, and OCR credentials stay exclusively on `CampusHub-Backend`).

```mermaid
flowchart LR
    USER["Student / Admin<br/>Desktop & Mobile PWA"] -->|HTTPS| EDGE["Tailscale Funnel"]
    EDGE -->|HTTP :80| NGINX["Nginx 1.27 Alpine"]
    NGINX -->|"/* (SPA fallback + immutable assets)"| DIST[("Volume: frontend_dist<br/>HTML / JS / CSS / SW")]
    NGINX -->|"/api/*"| BE["CampusHub-Backend (:8080)"]
    USER -.->|"OAuth Popup (Public Web Client ID)"| GIS["Google Identity Services"]
```

---

## 2. Frontend Architecture & Module Boundaries

The application separates **server state**, **authentication/session state**, **domain features**, and **reusable UI primitives**:

```text
src/
├── api/            # Axios client, single-flight refresh interceptor, typed API adapters
├── contexts/       # AuthContext (session bootstrap, token rotation, role guards)
├── features/       # Complex self-contained domain logic (e.g., locker-simulation engine)
├── hooks/          # Shared React Query & domain hooks
├── components/     # Layouts (UserLayout, AdminLayout), Navbar, MobileBottomNav,
│   │               # ProductCard, Kiosk Light Design System, Accessible Modals/Dialogs
├── pages/          # Route-level views (lazy-loaded by domain)
│   ├── auth/       # Login (Email + Google GIS), Register, VerifyEmail, VerifyIdentity (eKYC)
│   ├── marketplace/# MarketplaceList, ProductDetail, ProductForm, MyListings, OfferCenter
│   ├── orders/     # BuyingOrders, SellingOrders, OrderDetail (PayOS QR, PIN, Chat, Return)
│   ├── wallet/     # WalletPage (Ledger, Bank Accounts, Withdrawals)
│   ├── kiosk/      # SmartLockerSimulator (Digital Twin) & LockerKiosk (2-phase touch terminal)
│   ├── admin/      # Dashboard, Users/eKYC, Lockers, Payouts, Disputes, AuditLogs
│   └── NotFound    # Explicit 404 recovery route
├── types/          # Domain TypeScript contracts mirroring Backend DTOs
└── utils/          # Client-side helpers (CCCD QR parser, category localization)
```

---

## 3. Key Architectural Patterns

### 3.1 Single-Flight Token Refresh & Session Rotation
To prevent race conditions when multiple React Query requests expire simultaneously, `src/api/axios.ts` enforces a **shared refresh promise** (`refreshPromise`) with a monotonic `tokenVersion` counter:

```mermaid
sequenceDiagram
    participant Q as Concurrent Queries (A, B, C)
    participant AX as Axios Interceptor
    participant BE as Backend /api/v1/auth/refresh

    Q->>AX: 401 Unauthorized (A, B, C fail together)
    AX->>BE: Single POST /refresh (HttpOnly Cookie)
    Note over AX: B & C await same refreshPromise
    BE-->>AX: New short-lived Access Token
    AX->>Q: Retry A, B, C with rotated Bearer token
```

### 3.2 Route-Based Code Splitting & PWA Caching
- **Lazy Route Chunks:** Public shell (`MarketplaceList`, `Login`, `UserLayout`) loads eagerly; heavy domains (`ProductDetail`, `OrderDetail`, `Admin*`, `SmartLockerSimulator`, MapLibre maps) load on demand via `React.lazy` + `Suspense`.
- **Workbox Service Worker (`vite-plugin-pwa`):** Precaches versioned static bundles (`assets/*` with `Cache-Control: public, immutable` in Nginx) while keeping API traffic network-driven.

### 3.3 State Architecture
- **Server State (`TanStack React Query`):** Owns caching, background refetching, pagination, and cross-view invalidation after mutations (e.g., accepting an order invalidates `selling-orders`, `lockers`, `product`, and badge counts).
- **Form & Schema State (`React Hook Form` + `Zod`):** Enforces client-side validation aligned with backend constraints (integer VND amounts, file limits, identity rules).
- **Simulation State (`features/locker-simulation`):** Decouples Smart Locker Digital Twin state from UI components, supporting seamless switching between offline `DEMO` scenarios and `LIVE` backend Kiosk APIs.

### 3.4 Responsive & Accessibility Architecture
- **Adaptive Navigation:** Desktop top `Navbar` + mobile `MobileBottomNav` (automatically hidden on `/marketplace/:id` so the sticky Purchase/Rental CTA bar owns `bottom-0` cleanly without overlap).
- **Accessible Primitives:** Shared `Modal` / `ConfirmDialog` (`role="dialog"`, `aria-modal`, Escape handling), `role="radiogroup"` keyboard-navigable locker selectors, and ≥ 44px touch targets (`64px` on Kiosk keypad).

---

### 3.5 Payment and wallet screens

| Route | User action | Expected behavior |
| --- | --- | --- |
| `/orders/:id` | Create a payment | Render the PayOS payload locally with `qrcode.react`. Refresh the order while payment is pending. |
| `/wallet` | Withdraw funds or select an eligible refund | Choose a saved account. A linked refund uses its original amount and follows the withdrawal approval process. |
| `/admin/payouts` | Review a pending withdrawal | Check the transfer mode. Enter a bank reference after a manual transfer, or authorize PayOS to send the funds. |

A processing payout remains frozen until reconciliation. If the result is unclear, verify the reference before taking any further action. The API owns both the active transfer mode and the final payment status.

## 4. CI/CD & Static Delivery Pipeline

Production builds run inside an ephemeral `node:22-alpine` container on the self-hosted runner only after GitHub CI passes (`oxlint`, the Node test suite, and `tsc -b && vite build`).

```mermaid
flowchart LR
    PUSH["git push → main"] --> CI["GitHub Actions (ubuntu-latest)<br/>oxlint → npm test → vite build"]
    CI -->|workflow_run: success| CD["Self-Hosted Runner (Ubuntu VM)<br/>git fetch & reset --hard origin/main"]
    CD --> BUILD["Docker node:22-alpine<br/>npm ci && npm run build<br/>(inject VITE_* env vars)"]
    BUILD --> SYNC["Copy dist/ → volume frontend_dist<br/>nginx -s reload"]
    SYNC --> HC["Health Check<br/>GET /nginx-health & GET /"]
```
