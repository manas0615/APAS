# Notifications System

APAS provides an in-app notification feed backed by `notifications` and `notification_queue` (`backend/app/models/notification.py`, `backend/app/services/notification_service.py`).

---

## 1. Architecture & Deduplication

- `NotificationService.create_notification` computes a daily per-user SHA-256 `deduplication_hash` (unique constraint on `notifications.deduplication_hash`) to prevent duplicate alerts within the same day.
- Inserts both a `Notification` row (`title`, `message`, `notification_type`, `severity`, `read_at`, `expires_at`) and a `NotificationQueue` row (`delivery_channel="IN_APP"`, `status="COMPLETED"`).
- Note: `GovernanceService.send_notification` (used by `FraudService.log_fraud`) inserts directly into `Notification` without a `NotificationQueue` entry.

---

## 2. API & Client Integration

- **Endpoints (`app/api/notifications/routes.py`)**:
  - `GET /api/v1/notifications` — Paginated, filterable feed (`type_filter`, `severity_filter`, `is_read`)
  - `GET /api/v1/notifications/unread_count` — Unread counter
  - `POST /api/v1/notifications/{notification_id}/read` — Mark single read
  - `POST /api/v1/notifications/read_all` — Mark all read
- **Admin Web**: `/admin/notifications` page and `Sidebar.tsx` badge (polls `/unread_count` every 30s).
- **Mobile**: `NotificationCenterScreen.tsx` (marks all read on open; `NotificationBadge.tsx` exists but is not wired into the dashboard headers).
- **Push Notifications (FCM/APNs)**: Not implemented; delivery is in-app only.
