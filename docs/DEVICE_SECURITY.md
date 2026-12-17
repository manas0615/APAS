# Device Security & Hardware Binding

APAS binds each student account to a single physical device identifier (`DeviceRegistry`) to prevent credential sharing across multiple phones.

---

## 1. Mobile Device Identifier Generation (`mobile/src/services/deviceService.ts`)

1. On Android, calls `Application.getAndroidId()` (`expo-application`).
2. On iOS, calls `Application.getIosIdForVendorAsync()`.
3. If the native vendor ID is unavailable, generates a fallback UUIDv4.
4. Persists the resolved identifier in `expo-secure-store` under `@apas_device_uuid` (and caches it in memory). This key is **preserved across logouts** so the same physical device consistently presents the same `device_uuid`.

---

## 2. Backend Binding & Enforcement (`backend/app/services/auth/device_service.py`)

During `POST /api/v1/auth/student/login`, `DeviceService._validate_or_register_device` checks `device_registry`:

1. **Revoked Device Check**: If a record exists for `(student_id, device_uuid)` with `is_active=False`, login is **rejected** (`DeviceRevokedError`) so a revoked device cannot re-register itself.
2. **First-Time Binding**: If the student has no active device record, a new `DeviceRegistry` row is created (`is_active=True`, `platform`, `app_version`, `registered_at`).
3. **Active Device Match**: If the student already has an active device, `device_uuid` must match it (`last_used_at` is updated).
4. **Mismatch Rejection**: If `device_uuid` differs from the active bound device, `DeviceMismatchError` is raised (unless `DEBUG_ALLOW_DEVICE_MISMATCH=True` in non-production environments).

The same `device_uuid` check is re-executed on every `POST /api/v1/attendance/mark` submission in `ValidationService.validate_attendance`, logging `DEVICE_MISMATCH` to `fraud_logs` on failure.

---

## 3. Administrative Device Governance (`admin-web/src/app/admin/devices/page.tsx`)

Administrators can inspect all bound devices (`GET /api/v1/admin/devices`), soft-revoke a compromised or lost device (`DELETE /api/v1/admin/devices/{device_id}` — sets `is_active=False`, `revoked_at`, `revoked_by`), or restore it (`POST /api/v1/admin/devices/{device_id}/restore`). Both actions are recorded in `audit_logs`.

---

## 4. Limitations

- **App-Level Identifier**: `getAndroidId()` / `identifierForVendor` and `SecureStore` fallback UUIDs can be reset on factory reset or app uninstall (iOS) or spoofed on rooted/jailbroken devices.
- **No Hardware Attestation**: APAS does not use Play Integrity API or Apple App Attest.
