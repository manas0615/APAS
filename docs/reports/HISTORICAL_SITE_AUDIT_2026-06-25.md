# Site Audit Report
**Date:** 2026-06-25
**Project:** APAS (Advanced Prototype Attendance System)
**Detected stack:** React 19.2.4, Next.js 16.2.9, TailwindCSS v4, Zustand, Zod, TanStack Query; FastAPI backend.
**Detected audience/goal:** Internal dashboard for university administrators managing students, faculty, classes, and monitoring attendance/governance.
**Design system maturity:** Partially tokenized — `globals.css` defines CSS variable theme tokens (e.g., `--background`), but components consistently bypass them with hardcoded Tailwind color utilities (e.g., `bg-slate-900`).

---

## Anti-Pattern Verdict
Does this look AI-generated? **Yes** — The following specific AI-generation tells are present:
- **Card-grid overuse:** The Dashboard layout wraps every single KPI and graph inside identical shadow+border-radius `<Card>` components without structural differentiation.
- **Predictable layout with zero structural differentiation:** The standard "Sidebar left + grid content right" template is used.
- **Typography sameness:** Relies entirely on Tailwind's default `sans-serif` (which resolves to `system-ui`/`Inter`), lacking a distinctive typographic point of view.
- **Token abandonment:** It defines a complex `shadcn/ui`-style token system in `globals.css` but then explicitly overrides it in `body { @apply bg-white text-slate-900; }`, a classic hallmark of AI forgetting its own design context mid-generation.

---

## Audit Health Score

| # | Dimension | Score | Key finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 1/4 | Inputs lack `id`/`htmlFor` bindings; icon buttons lack `aria-label`. |
| 2 | Performance | 3/4 | Excellent query caching via TanStack, but lacks React memoization. |
| 3 | Security | 1/4 | Critical: JWT Access/Refresh tokens stored in `localStorage`. |
| 4 | Theming & design system | 2/4 | Dark mode is fundamentally broken by hardcoded body classes. |
| 5 | Responsive design | 2/4 | Sidebar is hardcoded to `w-64` with no mobile-nav alternative. |
| 6 | Anti-patterns | 1/4 | Heavy reliance on AI-default UI paradigms. |
| | **Total** | **10/24** | **Poor** |

**Legal & compliance flags:** Privacy Policy [missing] · Terms [missing] · Cookie consent [n-a (internal)] · GDPR signals [n-a (internal)] · COPPA [n-a (internal)]
*Note: Even for internal enterprise tools, a Privacy Policy should be accessible regarding employee/student data retention.*

---

## Executive Summary
The APAS administrative platform features a robust, modern data-fetching layer but suffers from significant architectural gaps in accessibility, security, and theming. The decision to store sensitive session tokens directly in `localStorage` exposes the entire enterprise system to devastating XSS escalation attacks. Furthermore, the UI layer is inaccessible to screen readers due to missing ARIA bindings, and the highly-touted design system is broken by hardcoded utility classes. The priority must be migrating auth tokens to HttpOnly cookies and resolving blocking accessibility violations.

Total findings by severity: P0 [1] · P1 [3] · P2 [3] · P3 [2]

---

## Quick Wins
The highest-impact issues that are also straightforward to fix:
1. **Broken Theme Baseline** (P1) — Remove `@apply bg-white text-slate-900;` from `body` in `globals.css` and replace it with `@apply bg-background text-foreground;`.
2. **Missing Form Labels** (P1) — Add `id="identifier"` to the login input and `htmlFor="identifier"` to its parent `<label>`.
3. **Icon Button Accessibility** (P2) — Add `aria-label="Toggle password visibility"` to the password-reveal `<button>`.

---

## Findings

### P0 — Blocking

#### Insecure JWT Storage in LocalStorage
- **Category:** Security
- **Location:** `admin-web/src/store/authStore.ts:24`
- **Issue:** Zustand's `persist` middleware is configured to write the `AuthStore` (containing raw `accessToken` and `refreshToken`) directly to `localStorage`.
- **User impact:** Any successful Cross-Site Scripting (XSS) attack on the dashboard or via a compromised npm dependency will immediately expose full administrative JWTs to the attacker, leading to total system compromise.
- **Fix:** Remove tokens from `localStorage`. Refactor the FastAPI backend to issue `HttpOnly`, `Secure`, `SameSite=Lax` cookies for auth tokens. The client should only store non-sensitive state (like `user` profile data).

### P1 — Major

#### Hardcoded Body Styles Break Dark Mode
- **Category:** Theming & design system
- **Location:** `admin-web/src/app/globals.css:95`
- **Issue:** The `body` tag applies `bg-white text-slate-900` instead of using the CSS variables defined natively in the theme block (`bg-background text-foreground`).
- **User impact:** Users who prefer or require dark mode for visual accessibility will be blinded by a harsh white background, rendering the native dark-mode tokens entirely useless.
- **Fix:** Update the body layer to use semantic theme tokens so that swapping the `.dark` class dynamically updates the app.

#### Unlinked Form Labels & Inputs
- **Category:** Accessibility
- **Location:** `admin-web/src/app/login/page.tsx:81`
- **Issue:** The `<label>` element for the "Email or Username" field lacks an `htmlFor` attribute, and the corresponding `<input>` lacks an `id`.
- **User impact:** Visually impaired administrators using screen readers will hear "Edit text, blank" instead of "Email or Username", making it impossible to confidently log in without trial and error.
- **Fix:** Bind the label to the input by providing matching `htmlFor` and `id` string values.

#### Unannounced Form Validation Errors
- **Category:** Accessibility
- **Location:** `admin-web/src/app/login/page.tsx:85`
- **Issue:** Zod validation errors (e.g., "Password is required") are rendered visually below the input, but are not programmatically tied to the input via `aria-describedby` or announced via `aria-live`.
- **User impact:** Screen reader users will not be informed why their login attempt failed when submitting an empty form, leading to a complete blocker.
- **Fix:** Add a unique `id` to the error message `<p>` tag and map it to the input's `aria-describedby` attribute.

### P2 — Minor

#### Icon-Only Buttons Lack ARIA Labels
- **Category:** Accessibility
- **Location:** `admin-web/src/app/login/page.tsx:97`
- **Issue:** The "Show Password" button contains only SVG icons (`Eye`, `EyeOff`) with no text content and no `aria-label`.
- **User impact:** Screen readers will simply announce "Button", providing no context on what the button actually does.
- **Fix:** Add a descriptive `aria-label` that toggles based on state (e.g., "Show password" / "Hide password").

#### Rigid Sidebar Navigation Breaks on Mobile
- **Category:** Responsive design
- **Location:** `admin-web/src/components/layout/Sidebar.tsx:94`
- **Issue:** The sidebar uses a rigid `w-64` class and remains mounted in the DOM. There is no hamburger menu or mobile-drawer alternative.
- **User impact:** On mobile devices or highly zoomed viewports (e.g., 400%), the sidebar consumes the entire horizontal screen space, leaving no room for the actual dashboard content.
- **Fix:** Hide the sidebar on small viewports (`hidden md:flex`) and implement a togglable drawer/sheet navigation for mobile users.

#### Hardcoded Sidebar Colors Bypass Theme
- **Category:** Theming & design system
- **Location:** `admin-web/src/components/layout/Sidebar.tsx:94`
- **Issue:** The sidebar relies heavily on direct color utility classes (`bg-slate-900`, `text-slate-300`, `border-slate-800`) rather than semantic tokens (`bg-card`, `text-card-foreground`).
- **User impact:** The sidebar will look disjointed if the organization ever decides to re-brand or switch the primary design token palette.
- **Fix:** Replace static slate colors with semantic design variables.

### P3 — Polish

#### Over-reliance on Skeletons instead of Data Retention
- **Category:** Usability (Recognition over recall)
- **Location:** `admin-web/src/app/admin/dashboard/page.tsx:38`
- **Issue:** While TanStack query is loading, the dashboard drops all previously known state and flashes 8 generic Skeleton cards (`animate-pulse`).
- **User impact:** Users experience jarring visual layout thrashing on every forced refetch.
- **Fix:** Enable `keepPreviousData` in TanStack query to retain the old UI while silently fetching new data in the background.

#### Lack of Global Typography Scale
- **Category:** Theming & design system
- **Location:** Systemic
- **Issue:** The typography scale relies exclusively on default Tailwind `text-sm`, `text-2xl`, etc., without any customized `font-family` or modular scale definition in `tailwind.config`.
- **User impact:** The UI feels generic and lacks the polish expected of an enterprise command center.
- **Fix:** Define a strict type scale in `globals.css` or Tailwind config with a distinctive web font.

---

## Systemic Patterns
**Hardcoded Utility Colors Bypassing the Token System**
Across `globals.css` and `Sidebar.tsx`, there is a systemic pattern of overriding the carefully defined HSL CSS variables with raw Tailwind utilities (`bg-white`, `text-slate-900`). This completely defeats the purpose of the theming system and creates a highly brittle UI that will fail under Dark Mode conditions or white-labeling efforts.

**Missing Semantic ARIA Bindings**
Forms and interactive elements systemically rely entirely on visual cues. Inputs lack labels, error states are purely visual, and buttons lack accessible names. This points to a development culture gap regarding standard web accessibility practices.

---

## Strengths
1. **Excellent Data Fetching Architecture:** The usage of `@tanstack/react-query` alongside a centralized `apiClient.ts` demonstrates strong architectural planning for state management and caching.
2. **Robust API Typing:** Integrating `zod` for strict client-side validation against `loginSchema` perfectly mirrors backend validation, preventing unnecessary network trips.
3. **Clean Component Modularity:** The code isolates concerns logically (e.g., extracting the navigation map array `NAVIGATION` out of the render cycle in `Sidebar.tsx`).

---

## Recommended Priority Order
1. **Migrate JWTs to HttpOnly Cookies (P0)** — Storing administrative tokens in `localStorage` is an unacceptable risk for a university governance platform; this must be addressed before production launch.
2. **Fix Form Accessibility Bindings (P1)** — Add `htmlFor` and `aria-describedby` immediately; enterprise internal tools often face legal scrutiny for ADA compliance.
3. **Restore Native Theming (P1)** — Remove the hardcoded `bg-white` from the global `body` tag so the tokenized design system actually functions.
4. **Implement Mobile Navigation (P2)** — Convert the rigid 64px sidebar into a responsive drawer so admins can check analytics on the go.
5. **Optimize Query Skeletons (P3)** — Leverage `keepPreviousData` to eliminate jarring layout shifts during polling.
