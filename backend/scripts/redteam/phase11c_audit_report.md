# Phase 11C: Codebase Audit Report

## 1. Large Files & God Services
The following files exhibit excessive complexity and act as "God Services," accumulating too many unrelated responsibilities:
- `attendance_service.py` (~45 KB): Handles session lifecycle, BLE token generation, geofence validation, fraud detection, and reporting. 
- `analytics_service.py` (~21 KB): Handles student metrics, faculty metrics, department metrics, and risk analytics.
- `auth_service.py` (~18 KB): Handles JWT generation, device binding, rate limiting logic, password verification, and blocklisting.

## 2. Duplicate Code & Redundancy
- **Reporting vs. Advanced Export**: `report_service.py` and `advanced_export_service.py` have overlapping logic for extracting dataframes and formatting CSV/PDFs.
- **Validation Blocks**: Checking if a student belongs to a specific class or if a faculty owns a session is duplicated across `attendance_service.py`, `admin_service.py`, and `analytics_service.py`.

## 3. Geofence Remnants
Geofencing was originally a feature but is now deprecated in favor of BLE/QR. The following application logic remnants remain:
- `attendance_service.py`: Contains calculations and validation steps (Lines ~341) verifying distance.
- `app/utils/__init__.py`: References geofence utilities.
- `fraud_log.py`: References `GEOFENCE_VIOLATION` type.
*Note: The database columns (`latitude`, `longitude`, `geofence_radius_meters`, `inside_geofence`) remain in the SQLAlchemy models to strictly avoid Alembic database migrations.*

## 4. Security Logic Scattering
Security logic is currently scattered across:
- `core/security.py`
- `core/rate_limit.py`
- `middleware/security.py`
This needs to be consolidated into an `app/core/security/` package.

## 5. Exception Inconsistencies
Custom exceptions in `exceptions.py` do not uniformly implement standard HTTP status codes, and some domain services throw generic `HTTPException` instead of domain-specific `APASException` wrappers.

---
**Conclusion:** The codebase is robust but suffers from tight coupling in its core domains. The architectural refactor described in Phase 11C is critical for long-term maintainability.
