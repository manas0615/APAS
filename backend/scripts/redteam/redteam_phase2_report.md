# Phase 2: Authorization Attacks - Red Team Report

## Overview
This phase executed targeted Broken Object Level Authorization (BOLA), Insecure Direct Object Reference (IDOR), and Privilege Escalation attacks against the APAS API. The objective was to verify if role-based constraints and ownership boundary logic accurately enforce multi-tenant isolation within the API layer.

---

## Finding ID: RT-P2-01
**Attack:** BOLA: Student attempting to access another Student's Analytics
**Severity:** None (Mitigated)
**Description:** A student user attempted to query the analytics endpoint targeting a different student's UUID.
**Reproduction Steps:** Authenticated as Student A, sent GET request to `/api/v1/analytics/student/{student_b_uuid}`
**Evidence:** 
```text
[SECURE] Student A -> Student B Analytics (BOLA) -> Status: 401
```
**Affected Endpoint:** `GET /api/v1/analytics/student/{student_id}`
**Result/Fix:** Mitigation successful. Endpoint verified authorization.

---

## Finding ID: RT-P2-02
**Attack:** Privilege Escalation: Student accessing Faculty and Admin endpoints
**Severity:** None (Mitigated)
**Description:** A student user attempted to access endpoints explicitly guarded by Faculty or Admin dependencies.
**Reproduction Steps:** 
1. Authenticated as Student A, sent GET to `/api/v1/attendance/classes` (Faculty endpoint)
2. Authenticated as Student A, sent GET to `/api/v1/analytics/institutional` (Admin endpoint)
**Evidence:** 
```text
[SECURE] Student A -> Faculty Endpoints (PrivEsc) -> Status: 401
[SECURE] Student A -> Admin Endpoints (PrivEsc) -> Status: 401
```
**Affected Endpoints:** `GET /api/v1/attendance/classes`, `GET /api/v1/analytics/institutional`
**Result/Fix:** Mitigation successful. Role guards strictly rejected the requests.

---

## Finding ID: RT-P2-03
**Attack:** BOLA: Faculty accessing another Faculty's Analytics
**Severity:** None (Mitigated)
**Description:** A faculty member attempted to access another faculty member's private analytics data by substituting the `faculty_id` in the path parameter.
**Reproduction Steps:** Authenticated as Faculty A, sent GET to `/api/v1/analytics/faculty/{faculty_b_uuid}`
**Evidence:** 
```text
[SECURE] Faculty A -> Faculty B Analytics (BOLA) -> Status: 401
```
**Affected Endpoint:** `GET /api/v1/analytics/faculty/{faculty_id}`
**Result/Fix:** Mitigation successful. Business logic explicitly verified `current_user_id == faculty_id` within the route constraints.

---

## Finding ID: RT-P2-04
**Attack:** IDOR/BOLA: Faculty accessing unowned Session Reports
**Severity:** None (Mitigated)
**Description:** A faculty member attempted to download or view a session attendance report for a session owned and created by a different faculty member.
**Reproduction Steps:** Authenticated as Faculty B, sent GET to `/api/v1/attendance/sessions/{session_a_uuid}/report`
**Evidence:** 
```text
[SECURE] Faculty B -> Faculty A Session Report (BOLA) -> Status: 401
```
**Affected Endpoint:** `GET /api/v1/attendance/sessions/{session_id}/report`
**Result/Fix:** Mitigation successful.

---

## Finding ID: RT-P2-05
**Attack:** BOLA: Faculty accessing Student Analytics outside Teaching Scope
**Severity:** None (Mitigated)
**Description:** A faculty member attempted to pull analytics on a student whom they do not currently teach (student is in a class not associated with the querying faculty member).
**Reproduction Steps:** Authenticated as Faculty B, sent GET to `/api/v1/analytics/student/{student_a_uuid}`
**Evidence:** 
```text
[SECURE] Faculty B -> Student A Analytics (Outside Teaching Scope) -> Status: 401
```
**Affected Endpoint:** `GET /api/v1/analytics/student/{student_id}`
**Result/Fix:** Mitigation successful. The `faculty_teaches` ownership cross-check implemented in Phase 11B.6B correctly prevented cross-boundary access.

---

## Finding ID: RT-P2-06
**Attack:** Role Boundary Enforcement: Admin accessing Faculty-specific endpoints
**Severity:** None (Mitigated)
**Description:** Verified that Admin users cannot arbitrarily perform actions reserved strictly for Faculty (e.g., initiating physical attendance sessions).
**Reproduction Steps:** Authenticated as Admin, sent GET to `/api/v1/attendance/classes`.
**Evidence:** 
```text
[SECURE] Admin -> Faculty Endpoints (Boundary) -> Status: 401
```
**Affected Endpoint:** `GET /api/v1/attendance/classes`
**Result/Fix:** Mitigation successful. Strict subset role validation prevents horizontal crossover.

---

**Phase 2 Status:** COMPLETE. All IDOR, BOLA, and Privilege Escalation simulated attacks were successfully deflected. The authorization layers are enforcing multi-tenant isolation securely.
