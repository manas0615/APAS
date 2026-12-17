# Security Architecture & Threat Model

---

## 1. Implemented Security Controls

| Layer | Control | Source Reference |
|---|---|---|
| **Transport & Headers** | Nginx HSTS, CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`; FastAPI `SecurityMiddleware` (10 MB body limit) | `nginx/nginx.conf`, `backend/app/security/request_security.py` |
| **Authentication** | `bcrypt` password hashing, 5-attempt / 15-min lockout, `HS256` JWTs with `jti` blocklist, single-use refresh rotation, `token_version` invalidation | `backend/app/security/jwt_security.py`, `backend/app/services/auth/` |
| **Authorization** | Role-based dependencies (`require_admin`, `require_faculty`, `require_student`), 3-way academic session check, `StudentEnrollment` check | `backend/app/security/authorization_security.py`, `validation_service.py` |
| **Rate Limiting** | `slowapi` IP-based limits (`5/min` login/reset, `10/min` refresh, `3/min` attendance mark) | `backend/app/security/rate_limit_security.py` |
| **Attendance Integrity** | 30s rotating HMAC-SHA256 tokens, BLE RSSI `-75` dBm filter, hardware `device_uuid` binding, DB unique constraint `(session_id, student_id)` | `backend/app/utils/attendance_token.py`, `validation_service.py` |
| **Production Guard** | Backend refuses to start (`sys.exit(1)`) if `ENVIRONMENT=production` and `DEBUG_ALLOW_DEVICE_MISMATCH=True` | `backend/app/main.py` |

---

## 2. Threat Model & Mitigations

| Threat | Mitigation in APAS | Residual Risk |
|---|---|---|
| **Remote Proxy Attendance (Sharing QR/Token)** | BLE proximity (`-75` dBm), 30s rotating HMAC tokens (120s window), hardware `device_uuid` binding | A photo/relay of a QR code or token submitted within 120s from a bound device can still succeed |
| **Account Sharing Across Devices** | `DeviceRegistry` 1-to-1 active device binding; revoked devices blocked from re-login | Device IDs can be spoofed on rooted/jailbroken devices; no Play Integrity / App Attest |
| **Physical Device Hand-off** | None beyond device ownership | If a student physically hands their unlocked phone to a peer in class, APAS cannot detect it |
| **JWT Theft / Replay** | Short 15-min access TTL, `TokenBlocklist` on logout, `token_version` on password change | **Admin Web stores tokens in `localStorage`** (`admin-web/src/store/authStore.ts`), making them accessible to XSS scripts |
| **Brute-Force Login / Attendance Spam** | 5-attempt lockout + `slowapi` IP rate limiting | Behind misconfigured proxies, `get_remote_address` depends on `X-Forwarded-For` handling |

---

## 3. Known Unresolved Security Gaps

1. **Admin Web `localStorage` Token Storage**: `admin-web` persists `accessToken` and `refreshToken` in `localStorage` (`apas-auth-storage`), not `HttpOnly` cookies.
2. **Client-Only Admin Route Guard**: `admin-web/src/middleware.ts` passes all `/admin/*` requests through; protection relies on client-side `AuthGuard.tsx` (which checks `accessToken` presence, not `role === 'ADMIN'`) and backend API enforcement.
3. **Geofencing / GPS Disabled**: No location verification is enforced at runtime.
4. **Password Reset Delivery**: `POST /api/v1/auth/forgot-password` generates and logs a reset JWT but does not send an email.
5. **Historical Git Secrets**: See [Security Hygiene Report](reports/SECURITY_HYGIENE_REPORT.md) regarding prior `.env` commits requiring credential rotation.
