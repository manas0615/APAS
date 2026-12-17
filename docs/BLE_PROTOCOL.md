# BLE Protocol & Proximity Design

APAS uses Bluetooth Low Energy (BLE) as its primary classroom proximity channel between Faculty and Student mobile devices.

---

## 1. Protocol Parameters (`mobile/src/config/ble.ts`)

| Parameter | Value | Description |
|---|---|---|
| Service UUID | `0000FFFF-0000-1000-8000-00805F9B34FB` | Custom 128-bit GATT service UUID advertised by Faculty |
| Payload Format | `<sid_prefix>\|<tok_prefix>` | UTF-8 string: first 4 chars of `session_id` + `\|` + first 8 chars of `current_token` |
| Token Rotation | `25,000 ms` (client) / `30 s` (backend bucket) | Faculty app fetches and re-advertises token every 25s |
| RSSI Smoothing Window | `5` samples | Rolling average of recent RSSI readings per peripheral |
| `MIN_RSSI_THRESHOLD` | `-75` dBm | Signals weaker than -75 dBm are filtered out |
| `ARBITRATION_DEBOUNCE_MS` | `2,000 ms` | Minimum observation window before locking onto strongest candidate |
| `STALE_DEVICE_TIMEOUT_MS` | `5,000 ms` | Evicts peripherals not seen within 5 seconds |
| `SESSION_LOCK_DURATION_MS` | `8,000 ms` | Prevents re-triggering the same locked session |
| `SCAN_TIMEOUT_MS` | `15,000 ms` | Scanner timeout before prompting retry/QR fallback |

---

## 2. Faculty BLE Advertising (`mobile/modules/apas-ble-advertiser/`)

### Android Implementation (`ApasBleAdvertiserModule.kt`)
Standard legacy BLE advertising packets are limited to **31 bytes**. To fit both the 128-bit Service UUID and the UTF-8 payload:

1. **Primary Advertisement Packet**: Contains `AdvertiseData` with `addServiceUuid(ParcelUuid(uuid))` (`ADVERTISE_MODE_LOW_LATENCY`, `ADVERTISE_TX_POWER_HIGH`, `setConnectable(false)`).
2. **Scan Response Packet**: Contains `AdvertiseData` with `addServiceData(ParcelUuid(uuid), payloadBytes)`.
3. **Diagnostics**: Surfaces structured JSON errors (`ERR_BLUETOOTH_OFF`, `ERR_UNSUPPORTED`, `ERR_ADVERTISER_NULL`, and Android `AdvertiseCallback` failure codes) plus OEM-specific guidance for Oppo/Realme background/permission restrictions.

### iOS Status (`ApasBleAdvertiserModule.swift`)
The iOS Swift module is currently an **empty stub** (`Name("ApasBleAdvertiser")`). Faculty BLE broadcasting is supported on **Android devices only**; iOS faculty devices must rely on the **Rolling QR** fallback.

---

## 3. Student BLE Scanning (`mobile/src/services/ble/bleScanner.ts`, `useBleScanner.ts`)

1. Requests platform permissions via `useBlePermissions.ts` (including explicit `PermissionsAndroid.check` verification for Android 12+ `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, `BLUETOOTH_ADVERTISE`, and `ACCESS_FINE_LOCATION`).
2. Scans via `react-native-ble-plx` filtered by `APAS_SERVICE_UUID`.
3. Decodes `device.serviceData[APAS_SERVICE_UUID]` from Base64 (`base-64`), parses `sid|tok`, and matches `sid` against active sessions from `GET /api/v1/attendance/sessions/active`.
4. Computes rolling-average RSSI; if `avgRssi >= -75` dBm and arbitration passes, submits `POST /api/v1/attendance/mark` with `attendance_method: "BLE"`.

---

## 4. Known BLE Limitations

- **Hardware Variance**: RSSI-to-distance mapping varies significantly across phone chipsets, cases, and classroom obstructions; `-75` dBm is a heuristic spatial filter, not an exact meter boundary.
- **OEM Throttling**: Some Android OEMs (notably Oppo/Realme ColorOS) aggressively restrict background BLE advertising unless battery optimization and permissions are explicitly granted.
- **iOS Advertising**: Not implemented in `ApasBleAdvertiserModule.swift`.
