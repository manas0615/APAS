# Testing & Verification

---

## 1. Current Automated Test Coverage

- **Backend (`backend/`)**: There is **no `pytest` unit/integration test suite** (`backend/tests/` does not exist).
- **Admin Web (`admin-web/`)**: There are **no Jest, Vitest, or Playwright/Cypress test files** (`*.test.*` / `*.spec.*`). `puppeteer` is listed in `devDependencies`, and `npm run lint` / `npm run build` are the available static checks.
- **Mobile (`mobile/`)**: There are **no automated Jest/Detox tests**.

---

## 2. Verification & Red-Team Scripts (`backend/scripts/`)

Verification in this repository was performed using standalone Python scripts and documented red-team audits:

| Script / Report | Location | Scope |
|---|---|---|
| Red-team security scripts | `backend/scripts/redteam/phase1_auth.py`, `phase2_authz.py`, `phase3_attendance.py`, `phase5_api.py`, `phase7_load.py` | Password lockout, JWT `alg: none`, IDOR/BOLA, attendance validation, SQLi/rate-limit, 1000-student load seeding |
| Red-team audit reports (historical) | `backend/scripts/redteam/redteam_phase1_report.md` – `phase7_report.md`, `production_readiness_report.md` | Historical point-in-time audit findings |
| Academic & enrollment verification | `backend/scripts/verification_script.py`, `backend/scripts/test_cross_attendance.py` | Direct service-level tests of `ValidationService` across `CORE`, `REGULAR`, `BACKLOG`, `MINOR`, `OPEN_ELECTIVE` |
| Enrollment benchmark | `backend/scripts/enrollment_load_test.py` | Performance benchmark for `AdminService.bulk_assign_enrollments` |
| Backup/restore validation | `scripts/backup.sh`, `scripts/restore.sh` | Validated `pg_dump` integrity and restore into `apas_db_validation` |

> [!NOTE]
> `backend/scripts/redteam/verify_workflows.py` references older route paths (`/auth/login/faculty`, `/attendance/sessions`, `/reports/student/{id}/pdf`) that differ from the current `routes.py` paths.

---

## 3. Hardware-Dependent Testing

BLE broadcasting (`ApasBleAdvertiserModule.kt`) and BLE scanning (`react-native-ble-plx`) require **physical Android devices** with Bluetooth LE hardware; they cannot be verified on standard Android emulators or in headless CI.
