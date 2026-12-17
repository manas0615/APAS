# Admin Dashboard Architecture

The APAS Administrative Web Dashboard (`admin-web/`) is built with **Next.js `16.2.9` (App Router)**, **React `19.2.4`**, **Tailwind CSS v4**, **TanStack Query v5**, **Zustand v5**, **React Hook Form + Zod**, and **Recharts v3**.

---

## 1. Routing & Layout Structure (`admin-web/src/app/`)

- **Root Layout (`src/app/layout.tsx`)**: Loads `Geist` fonts and wraps the tree in `QueryProvider` (`staleTime: 60_000`, `refetchOnWindowFocus: false`, `retry: 1`). Note: `Toaster` (`src/components/ui/sonner.tsx`) is defined but not mounted in the root or admin layout.
- **Public / Auth Routes**:
  - `/` (`src/app/page.tsx`): Default Next.js starter landing page (does not auto-redirect to `/login`).
  - `/login` (`src/app/login/page.tsx`): Admin sign-in form (`POST /api/v1/auth/admin/login`). Routes to `/change-password` if `force_password_change` is `true`, otherwise `/admin/dashboard`.
  - `/change-password` (`src/app/change-password/page.tsx`): Standalone password change form (12+ chars, upper, lower, 2+ digits).
- **Protected Admin Shell (`src/app/admin/layout.tsx`)**:
  - Wraps all `/admin/*` routes in `<AuthGuard>`, `<Sidebar />`, and `<Header />`.
  - `src/middleware.ts` passes requests through unconditionally because `localStorage` is unavailable in Edge Middleware; client-side `AuthGuard.tsx` checks `useAuthStore().accessToken` and redirects to `/login` if absent.

---

## 2. Authentication & API Client

- **State Persistence (`src/store/authStore.ts`)**: Uses Zustand `persist` backed by `localStorage` under key `apas-auth-storage` (stores `user`, `accessToken`, `refreshToken`). HttpOnly cookies are **not** used.
- **HTTP Client (`src/lib/api/client.ts`)**:
  - Base URL: `process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'`.
  - Request interceptor attaches `Authorization: Bearer <accessToken>`.
  - Response interceptor logs out and hard-redirects to `/login` on HTTP `401` (there is no automatic silent token refresh in `admin-web`).

---

## 3. Implemented Admin Screens (`admin-web/src/app/admin/`)

### Sidebar-Linked Governance Pages
| Route | Capabilities |
|---|---|
| `/admin/dashboard` | 7 KPI cards, daily & weekly Recharts `LineChart` trends, department comparison table, recent audit timeline |
| `/admin/students` | Paginated directory, create/edit modals, single & bulk password reset with printable PDF/iframe credential slips, CSV bulk import, bulk delete, bulk subject enrollment |
| `/admin/faculty` | Paginated directory, create/edit modals, `DualListSelector` subject assignment, single & bulk password reset, CSV bulk import, bulk delete |
| `/admin/subjects` | Paginated subject catalog (`CORE`, `ELECTIVE`, `OPEN_ELECTIVE`, `HONORS`, `MINOR`), create/edit/delete, bulk delete |
| `/admin/classes` | Class management (`department`, `semester`, `division`, `academic_year`), client-side filtering, view enrolled students modal |
| `/admin/enrollments` | Global enrollment directory with activate/deactivate controls and `BulkEnrollmentModal` |
| `/admin/devices` | Device registry table with search/department/class/status filters, soft-revoke, and restore actions |
| `/admin/sessions` & `/admin/sessions/[id]` | Session history list with bulk delete, plus 4-tab session audit detail view (Overview, Present, Absent, Fraud Logs) |
| `/admin/notifications` | Filterable admin notification feed (`EARLY_WARNING`, `FRAUD_ALERT`, `SYSTEM`, `DEVICE_REVOKED`), mark read / mark all read |
| `/admin/audit-logs` | 30s-polled immutable audit log viewer with action/actor/date filters and client-side CSV export |
| `/admin/profile` | Profile update, password change, and two-step **System Factory Reset** (`POST /api/v1/admin/system/factory-reset`) |

### Implemented Routes Hidden from Sidebar
The following page files exist and are routed, though their links are currently commented out in `Sidebar.tsx`:
- `/admin/early-warning` — Risk alert table with severity/status filters and resolve actions.
- `/admin/analytics` — Date-preset institutional, department, subject, QR-vs-BLE pie chart, and device registration trend charts.
- `/admin/reports` — Faculty attendance PDF/CSV export form (note: `reports/page.tsx` reads `localStorage.getItem('token')` directly instead of `apiClient`, which mismatches `apas-auth-storage`).
