# APAS System Architecture Report

## SECTION 1: PROJECT STRUCTURE

### Backend Structure
```text
app/
    main.py
    __init__.py
    api/
        dependencies.py
        health.py
        router.py
        __init__.py
        admin/
            routes.py
            __init__.py
        analytics/
            routes.py
        attendance/
            routes.py
            __init__.py
        auth/
            dependencies.py
            routes.py
            __init__.py
        early_warning/
            routes.py
        export/
            routes.py
        metadata/
            routes.py
            __init__.py
        notifications/
            routes.py
            __init__.py
        reports/
            routes.py
            __init__.py
    core/
        config.py
        exceptions.py
        logging.py
        rate_limit.py
        security.py
        __init__.py
    db/
        engine.py
        session.py
        __init__.py
    middleware/
        cors.py
        request_logging.py
        security.py
        __init__.py
    models/
        admin.py
        attendance_record.py
        attendance_session.py
        audit_log.py
        base.py
        classroom.py
        class_.py
        department.py
        device.py
        early_warning.py
        faculty.py
        fraud_log.py
        notification.py
        student.py
        token_blocklist.py
        __init__.py
    schemas/
        admin.py
        analytics.py
        attendance.py
        auth.py
        common.py
        early_warning.py
        metadata.py
        reports.py
        __init__.py
    scripts/
        run_early_warning.py
        seed_academic_structure.py
        seed_admin.py
        __init__.py
    security/
        authorization_security.py
        jwt_security.py
        rate_limit_security.py
        request_security.py
        __init__.py
    services/
        admin_service.py
        advanced_export_service.py
        analytics_service.py
        attendance_service.py
        auth_service.py
        early_warning_service.py
        export_service.py
        governance_service.py
        report_service.py
        __init__.py
        analytics/
            faculty_analytics.py
            institutional_analytics.py
            risk_analytics.py
            student_analytics.py
            __init__.py
        attendance/
            attendance_service.py
            fraud_service.py
            reporting_service.py
            session_service.py
            validation_service.py
            __init__.py
        auth/
            device_service.py
            password_service.py
            token_service.py
            __init__.py
        reports/
            csv_exporter.py
            pdf_exporter.py
            report_builder.py
            report_filters.py
            __init__.py
    utils/
        attendance_token.py
        __init__.py
```

### Mobile App Structure
```text
Folder PATH listing
Volume serial number is 9256-7079
C:\USERS\DELL\DESKTOP\APAS\MOBILE\SRC
+---api
       client.ts
       
+---components
      Button.tsx
      Card.tsx
      Input.tsx
      ListItem.tsx
      StatBox.tsx
      
   +---analytics
          AnalyticsCard.tsx
          FraudAlertCard.tsx
          StatCard.tsx
          
   +---ble
          BLEPulseIndicator.tsx
          BroadcastStatusCard.tsx
          ScanAnimation.tsx
          SessionStatusBadge.tsx
          
   +---ui
           AppAvatar.tsx
           AppBadge.tsx
           AppButton.tsx
           AppCard.tsx
           AppEmptyState.tsx
           AppInput.tsx
           AppScreen.tsx
           AppSkeletonLoader.tsx
           ErrorBoundary.tsx
           
+---config
       analytics.ts
       ble.ts
       env.ts
       env.txt
       
+---hooks
       useBleBroadcast.ts
       useBlePermissions.ts
       useBleScanner.ts
       useOperationalRefresh.ts
       
+---navigation
       RootNavigator.tsx
       
+---screens
      EarlyWarningCenter.tsx
      StudentRiskList.tsx
      
   +---admin
          AdminAnalyticsDashboard.tsx
          AdminCreateFacultyScreen.tsx
          AdminCreateStudentScreen.tsx
          AdminDashboard.tsx
          AdminDeviceManagementScreen.tsx
          AdminLoginScreen.tsx
          AdminSessionAuditScreen.tsx
          AdminSessionHistoryScreen.tsx
          
   +---auth
          LoginScreen.tsx
          
   +---common
          NotificationCenterScreen.tsx
          
   +---faculty
          AbsentStudentsScreen.tsx
          FacultyAnalyticsDashboard.tsx
          FacultyAnalyticsScreen.tsx
          FacultyDashboard.tsx
          FraudAttemptsScreen.tsx
          HistoricalSessionDetailsScreen.tsx
          LiveSessionDetailsScreen.tsx
          PresentStudentsScreen.tsx
          ReportsScreen.tsx
          SessionAnalyticsScreen.tsx
          SessionHistoryScreen.tsx
          SessionReportScreen.tsx
          SessionSummaryScreen.tsx
          StartSessionScreen.tsx
          StudentAttendanceDetailsScreen.tsx
          StudentAttendanceTableScreen.tsx
          
   +---reports
          ReportPreviewScreen.tsx
          
   +---student
           AttendanceHistoryScreen.tsx
           AttendanceScanningScreen.tsx
           StudentAttendanceAnalyticsScreen.tsx
           StudentDashboard.tsx
           StudentQRScanScreen.tsx
           SubjectAttendanceScreen.tsx
           
+---services
      adminService.ts
      analyticsService.ts
      attendanceService.ts
      authService.ts
      deviceService.ts
      earlyWarningService.ts
      exportService.ts
      facultyService.ts
      metadataService.ts
      reportsService.ts
      studentService.ts
      
   +---ble
           bleBroadcaster.ts
           bleParser.ts
           bleScanner.ts
           
+---store
       authStore.ts
       
+---theme
       index.ts
       responsive.ts
       ThemeProvider.tsx
       tokens.ts
       useStyles.ts
       
+---types
        analytics.ts
        attendance.ts
        auth.ts
        earlyWarning.ts
        metadata.ts
        
```

**Main Backend Entrypoint:** `backend/app/main.py`
**Main Mobile App Entrypoint:** `mobile/index.ts` and `mobile/App.tsx`

## SECTION 2: DATABASE ANALYSIS

### Table: departments

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| name | VARCHAR(255) | No | No | No |
| code | VARCHAR(20) | No | No | No |
| id | UUID | Yes | No | No |
| created_at | DATETIME | No | No | No |

### Table: classes

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| department_id | UUID | No | departments.id | No |
| semester | INTEGER | No | No | No |
| division | VARCHAR(10) | No | No | No |
| academic_year | VARCHAR(20) | No | No | No |
| id | UUID | Yes | No | No |
| created_at | DATETIME | No | No | No |

### Table: students

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| prn | VARCHAR(50) | No | No | No |
| full_name | VARCHAR(255) | No | No | No |
| email | VARCHAR(255) | No | No | Yes |
| password_hash | TEXT | No | No | No |
| department_id | UUID | No | departments.id | Yes |
| class_id | UUID | No | classes.id | Yes |
| semester | INTEGER | No | No | No |
| phone_number | VARCHAR(20) | No | No | Yes |
| is_active | BOOLEAN | No | No | No |
| failed_login_attempts | INTEGER | No | No | No |
| locked_until | DATETIME | No | No | Yes |
| updated_at | DATETIME | No | No | No |
| id | UUID | Yes | No | No |
| created_at | DATETIME | No | No | No |

### Table: faculty

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| faculty_code | VARCHAR(50) | No | No | No |
| full_name | VARCHAR(255) | No | No | No |
| email | VARCHAR(255) | No | No | Yes |
| password_hash | TEXT | No | No | No |
| department_id | UUID | No | departments.id | Yes |
| is_active | BOOLEAN | No | No | No |
| failed_login_attempts | INTEGER | No | No | No |
| locked_until | DATETIME | No | No | Yes |
| id | UUID | Yes | No | No |
| created_at | DATETIME | No | No | No |

### Table: admins

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| username | VARCHAR(100) | No | No | No |
| password_hash | TEXT | No | No | No |
| role | VARCHAR(50) | No | No | No |
| is_active | BOOLEAN | No | No | No |
| failed_login_attempts | INTEGER | No | No | No |
| locked_until | DATETIME | No | No | Yes |
| id | UUID | Yes | No | No |
| created_at | DATETIME | No | No | No |

### Table: device_registry

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| student_id | UUID | No | students.id | No |
| device_uuid | VARCHAR(255) | No | No | No |
| platform | VARCHAR(50) | No | No | No |
| app_version | VARCHAR(50) | No | No | Yes |
| is_active | BOOLEAN | No | No | No |
| registered_at | DATETIME | No | No | No |
| last_used_at | DATETIME | No | No | No |
| revoked_at | DATETIME | No | No | Yes |
| revoked_by | UUID | No | admins.id | Yes |
| restored_at | DATETIME | No | No | Yes |
| restored_by | UUID | No | admins.id | Yes |
| id | UUID | Yes | No | No |

### Table: attendance_sessions

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| faculty_id | UUID | No | faculty.id | No |
| subject_name | VARCHAR(255) | No | No | No |
| class_id | UUID | No | classes.id | Yes |
| department_id | UUID | No | departments.id | Yes |
| classroom | VARCHAR(100) | No | No | Yes |
| semester | INTEGER | No | No | Yes |
| division | VARCHAR(50) | No | No | Yes |
| lecture_type | VARCHAR(50) | No | No | No |
| is_active | BOOLEAN | No | No | No |
| is_locked | BOOLEAN | No | No | No |
| is_broadcasting | BOOLEAN | No | No | No |
| started_at | DATETIME | No | No | No |
| expires_at | DATETIME | No | No | No |
| ended_at | DATETIME | No | No | Yes |
| current_token | VARCHAR(255) | No | No | Yes |
| token_generated_at | DATETIME | No | No | Yes |
| latitude | FLOAT | No | No | Yes |
| longitude | FLOAT | No | No | Yes |
| geofence_radius_meters | INTEGER | No | No | No |
| front_left_latitude | FLOAT | No | No | Yes |
| front_left_longitude | FLOAT | No | No | Yes |
| front_right_latitude | FLOAT | No | No | Yes |
| front_right_longitude | FLOAT | No | No | Yes |
| back_left_latitude | FLOAT | No | No | Yes |
| back_left_longitude | FLOAT | No | No | Yes |
| back_right_latitude | FLOAT | No | No | Yes |
| back_right_longitude | FLOAT | No | No | Yes |
| allowed_methods | VARCHAR(50) | No | No | No |
| id | UUID | Yes | No | No |
| created_at | DATETIME | No | No | No |

### Table: attendance_records

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| session_id | UUID | No | attendance_sessions.id | No |
| student_id | UUID | No | students.id | No |
| attendance_method | VARCHAR(20) | No | No | No |
| device_uuid | VARCHAR(255) | No | No | No |
| marked_at | DATETIME | No | No | No |
| status | VARCHAR(7) | No | No | No |
| latitude | FLOAT | No | No | Yes |
| longitude | FLOAT | No | No | Yes |
| accuracy | FLOAT | No | No | Yes |
| distance_from_classroom | FLOAT | No | No | Yes |
| inside_geofence | BOOLEAN | No | No | Yes |
| validation_mode | VARCHAR(15) | No | No | Yes |
| is_mock_location | BOOLEAN | No | No | Yes |
| token_used | VARCHAR(255) | No | No | No |
| id | UUID | Yes | No | No |
| created_at | DATETIME | No | No | No |

### Table: fraud_logs

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| student_id | UUID | No | students.id | Yes |
| session_id | UUID | No | attendance_sessions.id | Yes |
| fraud_type | VARCHAR(50) | No | No | No |
| description | TEXT | No | No | No |
| device_uuid | VARCHAR(255) | No | No | Yes |
| ip_address | VARCHAR(50) | No | No | Yes |
| distance_meters | FLOAT | No | No | Yes |
| accuracy_meters | FLOAT | No | No | Yes |
| validation_mode | VARCHAR(50) | No | No | Yes |
| logged_at | DATETIME | No | No | No |
| id | UUID | Yes | No | No |

### Table: audit_logs

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | UUID | Yes | No | No |
| actor_id | UUID | No | No | Yes |
| actor_role | VARCHAR(50) | No | No | Yes |
| action_type | VARCHAR(100) | No | No | No |
| entity_type | VARCHAR(100) | No | No | Yes |
| entity_id | VARCHAR(100) | No | No | Yes |
| details | JSON | No | No | Yes |
| logged_at | DATETIME | No | No | Yes |

### Table: notifications

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | UUID | Yes | No | No |
| user_id | UUID | No | No | No |
| title | VARCHAR(200) | No | No | No |
| message | TEXT | No | No | No |
| notification_type | VARCHAR(50) | No | No | No |
| is_read | BOOLEAN | No | No | Yes |
| created_at | DATETIME | No | No | Yes |

### Table: classrooms

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| name | VARCHAR(100) | No | No | No |
| center_latitude | FLOAT | No | No | No |
| center_longitude | FLOAT | No | No | No |
| radius_meters | INTEGER | No | No | No |
| front_left_latitude | FLOAT | No | No | Yes |
| front_left_longitude | FLOAT | No | No | Yes |
| front_right_latitude | FLOAT | No | No | Yes |
| front_right_longitude | FLOAT | No | No | Yes |
| back_left_latitude | FLOAT | No | No | Yes |
| back_left_longitude | FLOAT | No | No | Yes |
| back_right_latitude | FLOAT | No | No | Yes |
| back_right_longitude | FLOAT | No | No | Yes |
| id | UUID | Yes | No | No |
| created_at | DATETIME | No | No | No |

### Table: early_warning_alerts

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| student_id | UUID | No | students.id | No |
| alert_type | VARCHAR(50) | No | No | No |
| severity | VARCHAR(20) | No | No | No |
| details | JSONB | No | No | No |
| is_resolved | BOOLEAN | No | No | No |
| resolved_at | DATETIME | No | No | Yes |
| resolved_by | UUID | No | admins.id | Yes |
| id | UUID | Yes | No | No |
| created_at | DATETIME | No | No | No |

### Table: token_blocklist

| Column | Type | PK | FK | Nullable |
|---|---|---|---|---|
| jti | VARCHAR(36) | No | No | No |
| expires_at | DATETIME | No | No | No |
| created_at | DATETIME | No | No | No |
| id | UUID | Yes | No | No |

## SECTION 3: AUTHENTICATION SYSTEM


**Login Flow:**
1. User submits credentials to `/api/v1/auth/login`.
2. Backend validates against PostgreSQL.
3. Backend issues short-lived JWT Access Token and long-lived Refresh Token.
4. Mobile app stores tokens securely.

**JWT Flow:**
- Token included in `Authorization: Bearer <token>` header.
- Validated by FastAPI `SecurityMiddleware`.

**Role & Permission System:**
- Roles: `student`, `faculty`, `admin`.
- Endpoint dependencies verify role matches required roles for the endpoint.

**Auth Endpoints:**
- **POST /api/v1/auth/student/login**: Student Login
- **POST /api/v1/auth/faculty/login**: Faculty Login
- **POST /api/v1/auth/admin/login**: Admin Login
- **POST /api/v1/auth/refresh**: Refresh Access Token
- **POST /api/v1/auth/logout**: Logout
- **GET /api/v1/auth/me**: Current User

## SECTION 4: COMPLETE API INVENTORY

### GET /api/v1/health
**Description:** Health Check - Basic health check — confirms the API process is alive.

Returns:
    {"status": "healthy"}
**Parameters:** None

### GET /api/v1/health/db
**Description:** Health Check Db - Deep health check — verifies database connectivity.

Returns:
    {"status": "healthy", "database": "connected"}
**Parameters:** None

### POST /api/v1/auth/student/login
**Description:** Student Login - Authenticate a student by PRN + password with device binding.
**Parameters:** None

### POST /api/v1/auth/faculty/login
**Description:** Faculty Login - Authenticate faculty by faculty code + password.
**Parameters:** None

### POST /api/v1/auth/admin/login
**Description:** Admin Login - Authenticate an admin by username + password.
**Parameters:** None

### POST /api/v1/auth/refresh
**Description:** Refresh Access Token - Exchange a valid refresh token for a new access token.
**Parameters:** None

### POST /api/v1/auth/logout
**Description:** Logout - Logout the current user and revoke the access token.
**Parameters:** None

### GET /api/v1/auth/me
**Description:** Current User - Get the profile of the currently authenticated user.
**Parameters:** None

### POST /api/v1/admin/students
**Description:** Create Student - Create a new student account. Admin only.
**Parameters:** None

### GET /api/v1/admin/students
**Description:** List Students - List all students with optional pagination. Admin only.
**Parameters:** skip, limit, is_active

### POST /api/v1/admin/faculty
**Description:** Create Faculty - Create a new faculty account. Admin only.
**Parameters:** None

### GET /api/v1/admin/faculty
**Description:** List Faculty - List all faculty with optional pagination. Admin only.
**Parameters:** skip, limit, is_active

### GET /api/v1/admin/dashboard/stats
**Description:** Get Dashboard Stats - Get aggregated metrics for the admin dashboard.
**Parameters:** None

### GET /api/v1/admin/devices
**Description:** List Registered Devices - List all registered devices with pagination.
**Parameters:** skip, limit

### DELETE /api/v1/admin/devices/{device_id}
**Description:** Revoke Device - Soft-revoke a student's device.
**Parameters:** device_id

### POST /api/v1/admin/devices/{device_id}/restore
**Description:** Restore Device - Restore a soft-revoked student's device.
**Parameters:** device_id

### GET /api/v1/admin/sessions/history
**Description:** Get Admin Session History - 
**Parameters:** page, page_size, faculty_id, classroom, status, start_date, end_date, subject

### GET /api/v1/admin/sessions/{session_id}
**Description:** Get Admin Session Details - 
**Parameters:** session_id

### GET /api/v1/attendance/classes
**Description:** List Available Classes - List all available classes for session creation (Faculty only).
**Parameters:** None

### POST /api/v1/attendance/sessions/start
**Description:** Start Attendance Session - Start a new attendance session for a subject (Faculty only).
**Parameters:** None

### POST /api/v1/attendance/sessions/end/{session_id}
**Description:** End Attendance Session - End an active attendance session (Faculty only).
**Parameters:** session_id

### GET /api/v1/attendance/sessions/{session_id}/token
**Description:** Get Session Token - Get the current token for a session (Faculty only).
**Parameters:** session_id

### POST /api/v1/attendance/sessions/{session_id}/broadcast/start
**Description:** Start Broadcasting - Start broadcasting the session (Faculty only).
**Parameters:** session_id

### POST /api/v1/attendance/sessions/{session_id}/broadcast/stop
**Description:** Stop Broadcasting - Stop broadcasting the session (Faculty only).
**Parameters:** session_id

### GET /api/v1/attendance/sessions/{session_id}/live
**Description:** Live Session Stats - Get live attendance stats and list of students for a session (Faculty only).
**Parameters:** session_id

### GET /api/v1/attendance/sessions/{session_id}/report
**Description:** Session Report - Get operational metrics and session report (Faculty only).
**Parameters:** session_id

### GET /api/v1/attendance/sessions/{session_id}/absent
**Description:** Absent Students - Get students who were absent in a session (Faculty only).
**Parameters:** session_id

### GET /api/v1/attendance/sessions/{session_id}/fraud-logs
**Description:** Session Fraud Logs - Get fraud logs for a session (Faculty only).
**Parameters:** session_id

### GET /api/v1/attendance/sessions/{session_id}/export/pdf
**Description:** Export Session PDF - Generate an official PDF attendance report (Faculty only).
**Parameters:** session_id

### POST /api/v1/attendance/sessions/{session_id}/export/pdf
**Description:** Export Session PDF - 
**Parameters:** session_id

### GET /api/v1/attendance/sessions/{session_id}/export/csv
**Description:** Export Session CSV - Generate an official CSV attendance report (Faculty only).
**Parameters:** session_id

### POST /api/v1/attendance/sessions/{session_id}/export/csv
**Description:** Export Session CSV - 
**Parameters:** session_id

### GET /api/v1/attendance/sessions/active
**Description:** List Active Sessions - List all currently active attendance sessions.
**Parameters:** class_id

### GET /api/v1/attendance/faculty/students/{student_id}/history
**Description:** Student Attendance History (Faculty) - Get attendance history for a specific student (Faculty only).
**Parameters:** student_id, skip, limit

### POST /api/v1/attendance/mark
**Description:** Mark Attendance - Submit an attendance token to mark attendance (Student only).
**Parameters:** None

### GET /api/v1/attendance/history
**Description:** Attendance History - Get attendance history for the current student.
**Parameters:** skip, limit

### GET /api/v1/attendance/sessions/history
**Description:** Get Session History - 
**Parameters:** page, page_size

### GET /api/v1/attendance/sessions/{session_id}
**Description:** Get Session Details - 
**Parameters:** session_id

### GET /api/v1/analytics/institutional
**Description:** Get Institutional Analytics - Get high-level institutional analytics (Admin only)
**Parameters:** start_date, end_date

### GET /api/v1/analytics/department
**Description:** Get Department Analytics - Get department-level comparative analytics (Admin only)
**Parameters:** start_date, end_date

### GET /api/v1/analytics/faculty/{faculty_id}
**Description:** Get Faculty Analytics - Get analytics for a specific faculty member
**Parameters:** faculty_id, start_date, end_date

### GET /api/v1/analytics/faculty/{faculty_id}/students
**Description:** Get Faculty Students - Get student attendance stats for a specific faculty
**Parameters:** faculty_id, skip, limit, start_date, end_date

### GET /api/v1/analytics/student/{student_id}
**Description:** Get Student Analytics - Get analytics for a specific student
**Parameters:** student_id, start_date, end_date

### GET /api/v1/analytics/subject
**Description:** Get Subject Analytics - Get subject-wise attendance analytics
**Parameters:** start_date, end_date

### GET /api/v1/analytics/classroom
**Description:** Get Classroom Analytics - Get physical classroom utilization and fraud analytics
**Parameters:** start_date, end_date

### GET /api/v1/export/faculty/students/csv
**Description:** Export Faculty Students CSV - Export aggregated student attendance for all sessions owned by the faculty.
**Parameters:** start_date, end_date

### GET /api/v1/export/faculty/sessions/{session_id}/csv
**Description:** Export Session Attendance CSV - Export attendance list for a specific session.
**Parameters:** session_id

### GET /api/v1/notifications
**Description:** Get Notifications - 
**Parameters:** skip, limit

### POST /api/v1/notifications/read
**Description:** Mark all notifications as read - 
**Parameters:** None

### GET /api/v1/metadata/departments
**Description:** Get Departments - Get all departments
**Parameters:** None

### GET /api/v1/metadata/classes
**Description:** Get Classes - Get classes, optionally filtered by department
**Parameters:** department_id

### GET /api/v1/early-warning/alerts
**Description:** Get Alerts - Get early warning alerts based on role and filters.
**Parameters:** status, severity, department_id, student_id

### POST /api/v1/early-warning/alerts/{alert_id}/resolve
**Description:** Resolve Alert - Resolve an alert manually (Admin only).
**Parameters:** alert_id

### GET /api/v1/reports/faculty
**Description:** Get Faculty Report Data - Fetch chart-friendly data for faculty advanced reporting.
**Parameters:** report_type, start_date, end_date, subject_name

### GET /api/v1/reports/faculty/export/pdf
**Description:** Export Faculty Report Pdf - 
**Parameters:** report_type, start_date, end_date, subject_name

### GET /api/v1/reports/faculty/export/csv
**Description:** Export Faculty Report Csv - 
**Parameters:** report_type, start_date, end_date, subject_name

### GET /api/v1/reports/student
**Description:** Get Student Report Data - 
**Parameters:** report_type, start_date, end_date, subject_name

### GET /api/v1/reports/student/export/pdf
**Description:** Export Student Report Pdf - 
**Parameters:** report_type, start_date, end_date, subject_name

### GET /api/v1/reports/student/export/csv
**Description:** Export Student Report Csv - 
**Parameters:** report_type, start_date, end_date, subject_name

