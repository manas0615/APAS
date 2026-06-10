# PHASE 11A.7 — Admin Login Crash Forensic Investigation Report

## 1. Exact Crash Location
The runtime crash occurs immediately upon rendering the primary Admin Dashboard after a successful login.

- **File**: `mobile/src/screens/admin/AdminDashboard.tsx`
- **Component**: `AdminDashboard`
- **Line Number**: `112`
- **Crashing Code**: `{deptStats.length > 0 && (`

*(Note: An identical secondary crash exists in `mobile/src/screens/admin/AdminAnalyticsDashboard.tsx` at line `85` on `departmentData.map` if the user navigates there).*

---

## 2. Exact Variable Causing Undefined Access
The variable causing the `Cannot read property 'length' of undefined` error is **`deptStats`**.

This occurs because of an incorrect property accessor on line 34 of `AdminDashboard.tsx`:
```typescript
setDeptStats(deptData.data);
```

---

## 3. Actual API Payload Received
When the database is effectively empty, the backend API `GET /api/v1/analytics/department` correctly returns an HTTP 200 response with the following JSON payload conforming to the `DepartmentAnalyticsResponse` schema:

```json
{
  "departments": [],
  "highest_attendance_department": null,
  "lowest_attendance_department": null
}
```

The `analyticsService.getAdminDepartmentStats()` function resolves to this exact object. However, `AdminDashboard.tsx` mistakenly attempts to access a `.data` property on this object (`deptData.data`). Because the `.data` property does not exist in the response payload, it evaluates to `undefined`, which is then passed into `setDeptStats()`.

---

## 4. Why TypeScript Did Not Catch It
The crash evaded TypeScript's static analysis due to the explicit use of the `any` type in the service layer API wrapper.

In `mobile/src/services/analyticsService.ts`:
```typescript
getAdminDepartmentStats: async () => {
  const response = await apiClient.get<any>('/analytics/department');
  return response.data;
},
```

By explicitly casting the Axios response body to `any`, the compiler disables type-checking for the returned value. Consequently, when `AdminDashboard.tsx` calls `setDeptStats(deptData.data)`, TypeScript permits the assignment of `any` (which evaluates to `undefined` at runtime) to the strictly typed `DepartmentAttendanceStats[]` state variable. This effectively bypasses the type safety guarantees that would normally flag `deptData.data` as non-existent.

---

## 5. Hotfix Plan
To resolve this crash and prevent related regressions across the Admin screens, the following hotfixes must be applied:

### A. Fix AdminDashboard.tsx
Update the state setter to extract the correct array property (`departments`) and supply a default empty array to ensure it is always iterable.
- **Change:**
  ```typescript
  // Before
  setDeptStats(deptData.data);

  // After
  setDeptStats(deptData.departments || []);
  ```

### B. Fix AdminAnalyticsDashboard.tsx
The analytics dashboard suffers from identical malformed accessors causing missing data and parallel crashes.
- **Change:**
  ```typescript
  // Before
  setInstitutionalData(instRes.data);
  setDepartmentData(deptRes.data);

  // After
  setInstitutionalData(instRes || null);
  setDepartmentData(deptRes.departments || []);
  ```
  *(Also add optional chaining to the `.map` iteration for extra safety: `departmentData?.map(...)`)*

### C. Enhance TypeScript Safety in Services
Remove `any` from the API calls in `analyticsService.ts` and define the proper return types matching the Python backend schemas (`DepartmentAnalyticsResponse`, `InstitutionalAnalytics`) to allow the compiler to enforce strict property checks.
