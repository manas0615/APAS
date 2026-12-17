# Mobile Architecture

The APAS mobile client (`mobile/`) is built with **Expo SDK 56 (`~56.0.5`)**, **React Native `0.85.3`**, **React `19.2.3`**, and **TypeScript `~6.0.3`**. It serves both **Students** and **Faculty** from a single application binary.

---

## 1. Entry Point & Navigation (`mobile/App.tsx`, `mobile/src/navigation/RootNavigator.tsx`)

- `mobile/index.ts` registers `App.tsx`, which wraps `<RootNavigator />` inside `<ErrorBoundary>`, `<SafeAreaProvider>`, and `<ThemeProvider>`.
- `RootNavigator.tsx` uses a **single `@react-navigation/native-stack`** navigator with conditional route groups driven by `useAuthStore`:
  - **Bootstrap (`isLoading`)**: `Splash` screen reads role-isolated keys from `expo-secure-store`.
  - **Unauthenticated**: `Login` (`LoginScreen.tsx`).
  - **Student (`user.role === 'STUDENT'`)**: `StudentDashboard`, `StudentAnalytics`, `SubjectAttendance` (placeholder), `AttendanceHistory`, `AttendanceScanning`, `StudentQRScan`, `NotificationCenter`, `Profile`, `ChangePassword`.
  - **Faculty (`user.role === 'FACULTY'`)**: `FacultyDashboard`, `FacultyAnalytics`, `FacultyAnalyticsDashboard`, `EarlyWarningCenter`, `StudentRiskList`, `StartSession`, `LiveSessionDetails`, `StudentAttendanceTable`, `StudentAttendanceDetails`, `PresentStudents`, `AbsentStudents`, `FraudAttempts`, `SessionReport`, `SessionAnalytics`, `SessionSummary`, `SessionHistory`, `HistoricalSessionDetails`, `Reports`, `ReportPreview`, `NotificationCenter`, `Profile`, `ChangePassword`.

---

## 2. Authentication, Secure Storage & API Client

- **State (`mobile/src/store/authStore.ts`)**: Zustand store persisting role-isolated keys in `expo-secure-store` (`@apas_auth_student_token`, `@apas_auth_faculty_token`, etc.) and clearing the opposite role's keys on login to prevent cross-role session leakage.
- **Hardware Device UUID (`mobile/src/services/deviceService.ts`)**: Uses `expo-application` (`Application.getAndroidId()` on Android, `Application.getIosIdForVendorAsync()` on iOS), falling back to a generated UUID stored in `SecureStore` under `@apas_device_uuid` (preserved across logouts).
- **Axios Client (`mobile/src/api/client.ts`, `mobile/src/config/env.ts`)**:
  - Attaches `Authorization: Bearer <accessToken>` on every request.
  - On HTTP `401` (excluding `/auth/refresh`), queues concurrent requests, calls `POST /api/v1/auth/refresh`, updates `useAuthStore`, and retries the queued requests. Logs out if refresh fails.

---

## 3. Hardware Modules & Permissions (`mobile/app.json`)

### BLE Broadcasting (Faculty)
- Implemented via the custom local Expo module `mobile/modules/apas-ble-advertiser/`.
- **Android (`ApasBleAdvertiserModule.kt`)**: Uses `android.bluetooth.le.BluetoothLeAdvertiser` (`ADVERTISE_MODE_LOW_LATENCY`, `ADVERTISE_TX_POWER_HIGH`, `setConnectable(false)`). Splits Service UUID (`0000FFFF-0000-1000-8000-00805F9B34FB`) into the primary packet and UTF-8 `ServiceData` (`sid|tok`) into the scan response to stay within the 31-byte legacy BLE limit.
- **iOS (`ApasBleAdvertiserModule.swift`)**: Currently an **empty stub**; native iOS BLE broadcasting is not implemented.
- **Hook (`mobile/src/hooks/useBleBroadcast.ts`)**: Calls `/attendance/sessions/{id}/broadcast/start`, fetches tokens, and rotates the BLE advertisement every 25 seconds.

### BLE Scanning (Student)
- Implemented via `react-native-ble-plx` (`mobile/src/services/ble/bleScanner.ts`) and `mobile/src/hooks/useBleScanner.ts`.
- Applies a 5-sample rolling average RSSI filter, rejects signals weaker than `MIN_RSSI_THRESHOLD = -75` dBm, debounces candidates over `2000` ms, and evicts stale beacons after `5000` ms.

### QR Code Fallback
- **Faculty (`LiveSessionDetailsScreen.tsx`)**: Renders `react-native-qrcode-svg` encoding `JSON.stringify({ sid, tok })`, refreshed every 30 seconds from `GET /attendance/sessions/{id}/token`.
- **Student (`StudentQRScanScreen.tsx`)**: Uses `expo-camera` `CameraView` (`barcodeTypes: ['qr']`) to parse `{ sid, tok }` and submit `POST /attendance/mark` with `attendance_method: 'QR'`.

### Geolocation
- **Not implemented in `mobile/src/`**. There is no `expo-location` dependency or GPS coordinate submission. Android location permissions (`ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`) are declared in `mobile/app.json` and requested in `useBlePermissions.ts` strictly because Android requires location permissions for BLE scanning.

### Required Permissions (`mobile/app.json`)
| Platform | Permission | Purpose |
|---|---|---|
| Android | `BLUETOOTH_ADVERTISE`, `BLUETOOTH_CONNECT`, `BLUETOOTH_SCAN`, `BLUETOOTH`, `BLUETOOTH_ADMIN` | Faculty BLE token broadcasting and Student BLE scanning |
| Android | `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` | Required by Android OS for BLE scan results |
| Android | `CAMERA` | Student QR code scanning |
| iOS | `NSCameraUsageDescription` | Student QR code scanning (no BLE plist keys configured) |
