# Analytics & Reporting

---

## 1. Analytics Engine (`backend/app/services/analytics/`)

| Module | Scope & Metrics |
|---|---|
| `institutional_analytics.py` | Total students/faculty/sessions, overall attendance %, 7-day/weekly/monthly trends, QR vs BLE method counts, department comparative stats, subject-wise metrics |
| `faculty_analytics.py` | Per-faculty session count, average attendance, fraud counts, and paginated student breakdown (`get_faculty_student_stats`) |
| `student_analytics.py` | Per-student expected/present/late/absent counts, per-subject breakdown, and risk classification (`>=90%` Excellent, `>=75%` Normal, `>=60%` Warning, `<60%` Critical) |
| `risk_analytics.py` | Classroom-level session counts, attendance %, and fraud counts (`expected = session_count * 60`) |

---

## 2. Reports & Exports (`backend/app/services/reports/`, `export_service.py`)

- **Session Operational Exports** (`GET /api/v1/attendance/sessions/{id}/export/pdf` and `/csv`): Generates ReportLab PDF or CSV containing session metadata, present students, absent students, and fraud logs; records an `AuditLog` entry.
- **Faculty & Student Range Reports** (`GET /api/v1/reports/faculty`, `/reports/student` + `/export/pdf`, `/export/csv`): Built by `ReportBuilder` (`app/services/reports/report_builder.py`) with date-range and optional subject filters, including summary metrics, daily trends, subject breakdown, defaulters (`<75%`), and top performers (`>90%`).
- **Faculty CSV Exports** (`GET /api/v1/export/faculty/students/csv`, `/export/faculty/sessions/{id}/csv`).
