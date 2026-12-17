# APAS Security Hygiene & Incident Report

**Audit Date:** 2026-12-17  
**Repository:** `https://github.com/manas0615/APAS`  
**Baseline Commit:** `9fbeb99e52dad00767e6eb1e88789814666dc766` (`main`)

---

## 1. Executive Summary

During the public repository hygiene audit of APAS, committed environment configuration files and database backup artifacts containing sensitive data were identified in the tracked Git tree and Git history.

All committed secret-bearing environment files have been removed from the working tree, sensitive database files and backup dumps have been untracked from Git (while preserving local data on disk), `backend/.env.example` has been updated with unmistakable placeholders, and `.gitignore` has been hardened to prevent recurrence.

> [!CAUTION]
> **Removing secrets from the latest Git tree does NOT erase them from Git history.**  
> Commit `98a94595ba734d8425b3c803dfd50ef18b79a584` ("Initial commit for Stage 2 Deployment") and prior commits still contain the historical blobs in Git history. All exposed credentials must be treated as potentially compromised and **rotated by the credential owner** before any public release or live deployment.

---

## 2. Sensitive Files Detected

| File Path | Category | Status in Audit | Action Taken |
|---|---|---|---|
| `backend/.env.development` | Environment configuration | Committed in `98a94595`; contained `POSTGRES_PASSWORD`, `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET` | Removed from working tree and Git index (`git rm`) |
| `backend/.env.production` | Environment configuration | Committed in `98a94595`; contained `POSTGRES_PASSWORD`, `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `SENTRY_DSN` | Removed from working tree and Git index (`git rm`) |
| `backend/.env.example` | Environment template | Safe template, but lacked several variables defined in `backend/app/core/config.py` and `docker-compose.yml` | Retained and updated with full variable coverage and unmistakable placeholders |
| `backend/apas.db` | Local SQLite database | Tracked binary database file | Untracked via `git rm --cached` (local file preserved on disk) and ignored via `.gitignore` |
| `backups/daily/apas_db_backup_2026-06-14_000204.sql.gz` | PostgreSQL dump | Tracked compressed database dump (133,804 bytes; `backups/logs/restore.log` indicates 1,054 student and 14 faculty records) | Untracked via `git rm --cached` (local file preserved on disk) and ignored via `.gitignore` |
| `backups/weekly/apas_db_backup_2026-06-14_000204.sql.gz` | PostgreSQL dump | Tracked compressed database dump (133,804 bytes) | Untracked via `git rm --cached` (local file preserved on disk) and ignored via `.gitignore` |
| `backups/logs/backup.log`, `backups/logs/restore.log` | Operational logs | Tracked logs containing local filesystem paths and record counts | Untracked via `git rm --cached` (local files preserved on disk) and ignored via `.gitignore` |
| `admin-web/frontend_verifier_vercel.mjs` | One-off verification script | Contained hardcoded demo admin credentials, deployment URL, and machine-specific output path | Removed via `git rm` |
| `backend/check_tables.py` | Ad-hoc DB inspection script | Contained hardcoded Neon PostgreSQL connection string with credentials | Removed via `git rm` |
| `backend/check_subjects.py` | Ad-hoc DB inspection script | Contained hardcoded local PostgreSQL password | Removed via `git rm` |
| `backend/.venv/` (3,070 files) | Python virtual environment | Tracked local virtualenv directory committed in `412431b2` | Untracked via `git rm -r --cached` (local directory preserved on disk) |

---

## 3. Potentially Exposed Credential Categories

Without reproducing any secret values, the following credential categories were exposed in the tracked repository and Git history:

1. **JWT Signing Secrets (`JWT_SECRET`, `JWT_REFRESH_SECRET`)**: 128-character hexadecimal secrets committed in `backend/.env.development` and `backend/.env.production`.
2. **PostgreSQL Credentials (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `DATABASE_URL`)**: Database password and connection string template committed in `backend/.env.development` and `backend/.env.production`.
3. **Observability DSN (`SENTRY_DSN`)**: Placeholder/example Sentry DSN committed in `backend/.env.production` (treated as potentially sensitive by policy until verified).
4. **Database Dump Contents (`apas_db_backup_*.sql.gz`, `backend/apas.db`)**: Institutional/synthetic student and faculty records (1,054 students and 14 faculty per `restore.log`), password hashes, device identifiers, and attendance logs.
5. **Hardcoded Script Credentials (`backend/check_tables.py`, `backend/check_subjects.py`, `admin-web/frontend_verifier_vercel.mjs`)**: Hardcoded Neon PostgreSQL connection string, local PostgreSQL password, and demo/admin login credentials.

---

## 4. Git History Exposure & Remediation Plan

Checking reachable Git history across all branches identified the following sensitive commits:

- `412431b2d3f82a9b00ef34bb1600491b9c0edaa7` — added `backend/.env.example` and `backend/.venv/` (3,070 files).
- `98a94595ba734d8425b3c803dfd50ef18b79a584` — added `backend/.env.development`, `backend/.env.production`, `backups/daily/*.sql.gz`, `backups/weekly/*.sql.gz`, `backups/logs/*.log`.
- `5f1cba56c52a47c465abdc306805b1e38893692f` — added `backend/apas.db`.
- Prior commits up to `9fbeb99e` — contain `backend/check_tables.py` and `backend/check_subjects.py`.

Because the repository is already public and Git history was **not** rewritten in this pass, all of the above remain recoverable from historical commits.

### History-Remediation Plan (Owner Action)

1. **Paths to Purge from Historical Commits** (if executing `git filter-repo`):
   - `backend/.env.development`
   - `backend/.env.production`
   - `backend/apas.db`
   - `backups/`
   - `backend/.venv/`
   - `backend/check_tables.py`
   - `backend/check_subjects.py`
2. **Operational Implications**:
   - Rewriting Git history (`git filter-repo --invert-paths ...`) changes commit SHAs across the repository and requires a **coordinated force-push** (`git push --force-with-lease`) to GitHub, after which all collaborators must re-clone or hard-reset.
   - **History rewriting does NOT remove data from previously cloned copies, forks, or GitHub/search caches.** Therefore, credential rotation is mandatory regardless of whether history is rewritten.

---

## 5. Required Remediation Actions for Repository Owner

1. **Rotate All Credentials**:
   - Generate new `JWT_SECRET` and `JWT_REFRESH_SECRET` values (e.g., via `python backend/scripts/generate_secrets.py`).
   - Rotate PostgreSQL database passwords in any Neon, staging, or production database instances.
   - Rotate any Sentry DSN or webhook URLs if used in external environments.
   - Rotate administrative and demo passwords on any live or preview deployments.
2. **Optional Git History Purge (Before Making Repository Public)**:
   - If the repository is being transitioned from private to public and historical blobs must be purged, coordinate a `git filter-repo` pass across all collaborators, force-push, and invalidate cached clones/forks.
3. **Verify `.gitignore` Before Every Commit**:
   - Never use `git add -f` on `.env*`, `*.db`, or `backups/` files.
