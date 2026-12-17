# Post-Pilot Roadmap: Authentication Cookie Migration Plan

This document outlines the architectural migration required to shift the APAS Admin Dashboard from `localStorage`-based JWT Bearer tokens to secure `HttpOnly` cookies. This migration strictly targets the Next.js frontend; the React Native mobile application will remain on Bearer tokens to preserve its native session handling.

---

## 1. Estimated Implementation Effort
**Sprint Velocity**: 1 Week (1 Backend Engineer, 1 Frontend Engineer)
**Risk Level**: High (touches core authentication routing across multiple microservices)

---

## 2. Backend Architecture Changes (FastAPI)
The backend must support dual-authentication channels: `Authorization: Bearer <token>` for mobile, and `Cookie: access_token=<token>` for web.

### 2.1 Route Splitting
Create dedicated authentication endpoints for the web platform:
- `POST /api/v1/auth/web/login`
- `POST /api/v1/auth/web/refresh`
- `POST /api/v1/auth/web/logout`

These endpoints will validate credentials normally, but instead of returning tokens in the JSON payload, they will append `Set-Cookie` headers to the FastAPI response.

### 2.2 Cookie Configuration
FastAPI must issue the following cookies via `fastapi.Response.set_cookie()`:
```python
response.set_cookie(
    key="access_token",
    value=f"Bearer {access_token}",
    httponly=True,
    secure=settings.ENVIRONMENT == "production", # Must be True on Render
    samesite="lax", # Required for cross-site navigation safety
    max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
)
```

---

## 3. Security & CSRF Strategy
Because `HttpOnly` cookies are automatically attached by the browser, they are immune to XSS but highly vulnerable to Cross-Site Request Forgery (CSRF).

### 3.1 Double Submit Cookie Pattern
Implement CSRF protection on the backend using `fastapi-csrf-protect`:
1. On successful login, the backend issues a **third cookie**: `csrf_access_token` (Not HttpOnly).
2. The Next.js frontend reads this `csrf_access_token` from the document cookies.
3. The Next.js `axios` interceptor automatically attaches it as an `X-CSRF-Token` header on all mutation requests (`POST`, `PUT`, `DELETE`).
4. The FastAPI backend validates that the `X-CSRF-Token` header matches the `csrf_access_token` cookie.

---

## 4. Frontend Architecture Changes (Next.js)

### 4.1 Axios Interceptor Migration
Modify `admin-web/src/lib/api/client.ts`:
- **Remove**: `Authorization` header injection.
- **Add**: `withCredentials: true` to the base Axios instance to ensure cookies are sent to the Render backend.
- **Add**: CSRF header extraction and injection.

### 4.2 Zustand Auth Store Migration
Modify `admin-web/src/store/authStore.ts`:
- **Remove**: Token storage from `localStorage` persistence.
- **Keep**: Non-sensitive UI state (e.g., `user` profile data, `isAuthenticated` boolean) in `localStorage` for fast hydration, but the actual security enforcement moves entirely to the server-side cookies.

---

## 5. Infrastructure & CORS Configuration

### 5.1 FastAPI CORS Origins
The backend CORS settings in `main.py` MUST be updated. `allow_credentials=True` requires explicitly defined origins; wildcard `*` is strictly forbidden by browsers when credentials are included.

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://apas-nine.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*", "X-CSRF-Token"],
)
```

### 5.2 Vercel & Render Domain Alignment
Currently, Vercel hosts the frontend (`apas-nine.vercel.app`) and Render hosts the backend (`apas-udcb.onrender.com`).
**Warning**: Cross-domain `Set-Cookie` is often blocked by modern browsers (like Safari's ITP) even with `SameSite=None`.
**Requirement**: Before this migration, the domains must be aligned under the same apex domain (e.g., `admin.apas.edu` and `api.apas.edu`) to allow `SameSite=Lax` cookies to flow securely.

---

## 6. Mobile Compatibility Strategy
The React Native app will continue using the existing `/api/v1/auth/login` endpoint. It will manually extract the `access_token` from the JSON response and attach it as an `Authorization` header.
- The FastAPI dependency `get_current_user` will be modified to accept the token from **EITHER** the `Authorization` header (Mobile) **OR** the `access_token` cookie (Web).

---

## 7. Rollout Strategy
1. **Infrastructure**: Register custom apex domains for both Vercel and Render.
2. **Backend Deployment**: Deploy the new `/auth/web/*` endpoints and dual-token extraction logic. (Backward compatible).
3. **Frontend QA**: Deploy the Next.js `withCredentials` changes to a staging branch and verify CSRF tokens.
4. **Production Cutover**: Merge Next.js staging into `main`.

---

## 8. Rollback Plan
If cross-domain cookies fail in production (e.g., Safari blocks them):
1. **Frontend**: Revert the `admin-web` commit that enabled `withCredentials` and restored `localStorage` injection.
2. **Backend**: No rollback strictly required, as the backend will still accept `Authorization` headers, but the `/auth/web/` endpoints can be deactivated.
