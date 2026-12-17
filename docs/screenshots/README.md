# APAS Visual Showcase & Screenshots

All screenshots in this directory are **genuine captures** from the running APAS application. No mockups or AI-generated screens are used.

---

## Captured Admin Web Screens

| Screenshot | Route | Description |
|---|---|---|
| ![Admin Login](admin_login.png) | `/login` | Administrative Portal sign-in screen (`admin-web/src/app/login/page.tsx`) |
| ![Admin Change Password](admin_change_password.png) | `/change-password` | Standalone password change / forced rotation screen (`admin-web/src/app/change-password/page.tsx`) |

---

## Screens Not Captured in This Pass

- **Authenticated Admin Pages (`/admin/dashboard`, `/admin/students`, `/admin/faculty`, `/admin/classes`, `/admin/subjects`, `/admin/enrollments`, `/admin/sessions`, `/admin/devices`, `/admin/early-warning`, `/admin/analytics`, `/admin/reports`, `/admin/audit-logs`, `/admin/notifications`)**: Require a running PostgreSQL 16 + FastAPI backend populated with isolated demo data; the local database containers were not started during this cleanup pass.
- **Mobile Application Screens (Student & Faculty)**: Require a connected Android device/emulator (`adb devices` showed no attached devices) and physical Android BLE hardware for faculty broadcasting and student scanning.
