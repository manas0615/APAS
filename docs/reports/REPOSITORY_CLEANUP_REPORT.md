# APAS Repository Cleanup Report

**Cleanup Date:** 2026-12-17  
**Baseline Commit:** `9fbeb99e52dad00767e6eb1e88789814666dc766` (`main`)

---

## 1. Summary

This report documents all files removed, untracked, relocated, or preserved during the public repository cleanup of APAS. All removals were performed conservatively after verifying references across application source code, Docker configuration, and scripts. Application source code (`backend/app/`, `mobile/src/`, `admin-web/src/`, `shared/`) was left **unchanged**.

---

## 2. Files Removed from Repository

| File / Folder | Category | Reason for Removal | References Checked | App Dependency |
|---|---|---|---|---|
| `backend/.env.development`, `backend/.env.production` | Committed secret-bearing config | Contained hardcoded JWT secrets and database credentials | Checked `docker-compose.prod.yml`, `config.py`, `git grep` | None in source; `docker-compose.prod.yml` expects user-supplied `.env.production` |
| `mobile/crash.log` (13.6 MB), `mobile/crash_log.txt` (699 KB) | Generated artifact | Large Android logcat crash dumps from development debugging | `git grep` | None |
| `mobile/src_tree.txt` | Generated artifact | Windows `tree` output listing | `git grep` (only referenced by disposable `backend/generate_report.py`) | None |
| `mobile/.claude/`, `mobile/CLAUDE.md`, `mobile/AGENTS.md` | Tool-specific agent config | Editor/assistant-specific config with no project-wide documentation value | `git grep` | None |
| `admin-web/lint.json`, `lint.txt`, `lint_output.txt`, `lint_parsed.txt`, `lint_raw.txt` | Generated artifact | One-off ESLint output dumps | `git grep`, `admin-web/package.json` | None |
| `admin-web/frontend_verifier_vercel.mjs` | Obsolete verification script | Hardcoded demo credentials, Vercel URL, and machine-specific output path | `git grep`, `admin-web/package.json` | None |
| `backend/audit_8c4.py`, `c11_db_audit.py`, `c11_db_audit_2.py`, `check_db.py`, `check_db2.py`, `check_subjects.py`, `check_tables.py`, `count_logs.py`, `dump_audit.py`, `extract_telemetry.py`, `generate_frontend_spec.py`, `generate_report.py`, `generate_report_part2.py`, `inspect_db.py`, `scratch_student_verify.py`, `test.py`, `test_api.py`, `test_create_subject.py`, `test_devices.py`, `test_pydantic.py`, `verify_academic_hardening.py`, `verify_db.py`, `verify_db_11.py`, `verify_filters.py`, `verify_lifecycle.py`, `verify_patch.py` | Temporary / one-off dev scripts | Ad-hoc database inspection, OpenAPI dump, and manual phase verification scripts | `git grep`, `Dockerfile`, `docker-compose*.yml` | None |
| `backend/scratch/` | Temporary scratch directory | Contained old JSON dumps (`openapi_dump.json`, `db_schema_dump.json`), forensic notes, and bcrypt test scripts | `git grep` | None |
| `scratch/` (`scratch/test_phase11a5.py`) | Temporary scratch directory | One-off HTTP verification script for Phase 11A5 | `git grep` | None |
| `fix_a11y.py`, `fix_a11y_2.py`, `fix_a11y_3.py`, `fix_unused.py`, `parse_eslint.py`, `safe_a11y.py` | Temporary dev scripts | One-off root-level AST/regex codemods for admin-web lint & accessibility fixes | `git grep` | None |
| `build.txt` | Temporary note | Two-line Android Gradle build reminder | `git grep` | None |
| `package-lock.json` (root, 83 bytes) | Empty lockfile | Empty `packages: {}` lockfile with no root `package.json` | `git grep` | None |

---

## 3. Sensitive Local Data Untracked (Preserved on Disk)

| File / Pattern | Action | Reason |
|---|---|---|
| `backend/apas.db` | `git rm --cached` + `.gitignore` | Local SQLite database file; untracked from public repo while preserving local file |
| `backend/.venv/` (3,070 files) | `git rm -r --cached` + `.gitignore` | Local Python virtual environment; untracked from Git index while preserving local directory on disk |
| `backups/daily/*.sql.gz`, `backups/weekly/*.sql.gz`, `backups/monthly/*.sql.gz` | `git rm --cached` + `.gitignore` | Real PostgreSQL database dump (`apas_db_backup_2026-06-14_000204.sql.gz`) and 0-byte retention test files; untracked while preserving local backups |
| `backups/logs/backup.log`, `backups/logs/restore.log` | `git rm --cached` + `.gitignore` | Operational logs containing local paths and record counts; untracked while preserving local logs |

---

## 4. Files Relocated for Organization

| Original Path | New Path | Reason |
|---|---|---|
| `audit.md` | `docs/reports/HISTORICAL_SITE_AUDIT_2026-06-25.md` | Preserves historical UI/security audit evidence inside `docs/reports/` |
| `docs/mobile_architecture.md` | `docs/MOBILE_ARCHITECTURE.md` | Normalized filename casing in Git index for case-sensitive Linux/GitHub links |
| Legacy lowercase docs (`docs/*.md`) | `docs/legacy/*.md` | Separated superseded pre-refactor design specs from verified current documentation |
| `docs/phase11c3_analytics_refactoring_report.md` | `docs/reports/phase11c3_analytics_refactoring_report.md` | Organizes historical phase reports under `docs/reports/` |
| `docs/phase11c4_reporting_refactor_report.md` | `docs/reports/phase11c4_reporting_refactor_report.md` | Organizes historical phase reports under `docs/reports/` |
| `docs/phase11c5_auth_refactor_report.md` | `docs/reports/phase11c5_auth_refactor_report.md` | Organizes historical phase reports under `docs/reports/` |
| `docs/phase11c6_security_refactor_report.md` | `docs/reports/phase11c6_security_refactor_report.md` | Organizes historical phase reports under `docs/reports/` |
| `docs/phase11c_final_report.md` | `docs/reports/phase11c_final_report.md` | Organizes historical phase reports under `docs/reports/` |
| `docs/refactoring_report.md` | `docs/reports/refactoring_report.md` | Organizes historical refactoring report under `docs/reports/` |

---

## 5. Important Files Preserved

- **Application Source**: `backend/app/`, `mobile/src/`, `mobile/modules/apas-ble-advertiser/`, `mobile/android/`, `admin-web/src/`, `shared/types/`
- **Dependency Manifests & Lockfiles**: `backend/requirements.txt`, `mobile/package.json`, `mobile/package-lock.json`, `admin-web/package.json`, `admin-web/package-lock.json`
- **Database Migrations**: `backend/alembic.ini`, `backend/migrations/` (entire Alembic chain)
- **Operational & Deployment Config**: `docker-compose.yml`, `docker-compose.prod.yml`, `nginx/nginx.conf`, `backend/Dockerfile`, `backend/render.yaml`, `admin-web/vercel.json`, `scripts/backup.sh`, `scripts/restore.sh`
- **Sanitized Environment Template**: `backend/.env.example`
- **Verification & Red-Team Evidence**: `backend/scripts/` and `backend/scripts/redteam/` (security audit scripts, verification scripts, and red-team reports)
- **Pre-existing Uncommitted User Changes**: `mobile/src/config/env.ts` was preserved untouched.
