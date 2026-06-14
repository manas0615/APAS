# Phase 1: Authentication Attacks - Red Team Report

## Overview
This phase tested the resilience of the APAS authentication system against brute-forcing, JWT manipulation, and user enumeration attacks targeting `http://localhost:8000/api/v1/auth/*`.

---

## Finding ID: RT-P1-01
**Attack:** Password Brute Force & Credential Stuffing
**Severity:** None (Mitigated)
**Description:** Repeated login attempts using incorrect passwords against a known faculty code (`FAC001`).
**Reproduction Steps:** Sent 7 consecutive login requests with invalid passwords.
**Evidence:** 
```text
Attempt 1-5: pwd=... -> Status: 401
Attempt 6: pwd=wrongpass1 -> Status: 429
Attempt 7: pwd=wrongpass2 -> Status: 429
```
**Affected Endpoint:** `POST /api/v1/auth/faculty/login`
**Business Impact:** N/A
**Result/Fix:** Mitigation successful. The application returned a `429 Too Many Requests` response due to strict rate-limiting policies applied to authentication endpoints.

---

## Finding ID: RT-P1-02
**Attack:** JWT Algorithm Confusion ('none' algorithm)
**Severity:** None (Mitigated)
**Description:** Forged a JWT payload setting the algorithm header to `none` (unsigned token) containing `ADMIN` privileges, attempting to access protected routes.
**Reproduction Steps:** Created base64url encoded payload `{"alg":"none","typ":"JWT"}` and passed it in the Authorization header to `GET /api/v1/auth/me`.
**Evidence:** 
```text
Forged 'none' token: eyJhbGciOiJub25lIiwidHlwIjoiSl...
'none' algorithm attack blocked. (401)
```
**Affected Endpoint:** Protected API Endpoints
**Business Impact:** N/A
**Result/Fix:** Mitigation successful. The `python-jose` implementation correctly rejects tokens with the `none` algorithm and returns a `401 Unauthorized` / InvalidTokenError.

---

## Finding ID: RT-P1-03
**Attack:** User Enumeration via Timing/Response Analysis
**Severity:** Low (Risk Accepted)
**Description:** Attempted to discern valid vs invalid users (PRNs) by comparing the response times and error messages of the login endpoint.
**Reproduction Steps:** Sent login requests using an invalid password against both a simulated valid format PRN (`20230001`) and a completely invalid one (`99999999`).
**Evidence:** 
```text
PRN: 20230001 | Status: 401 | Time: 0.017s | Response: {"success":false,"message":"Invalid credentials","error_code":"INVALID_CREDENTIALS","details":{}}
PRN: 99999999 | Status: 401 | Time: 0.008s | Response: {"success":false,"message":"Invalid credentials","error_code":"INVALID_CREDENTIALS","details":{}}
```
**Affected Endpoint:** `POST /api/v1/auth/student/login`
**Business Impact:** Minor. An attacker could potentially enumerate valid student IDs by looking at the ~10ms timing difference (database lookup vs immediate rejection), though the error message itself is securely generic ("Invalid credentials").
**Recommended Fix:** Introduce a random delay (`asyncio.sleep`) or a dummy hash calculation on the invalid user path to normalize response times across valid and invalid usernames. Given the 429 rate limits, this is a low-priority enhancement.

---
**Phase 1 Status:** COMPLETE. System demonstrated strong defensive posture against authentication layer attacks.
