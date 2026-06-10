import httpx
import uuid
from datetime import datetime, timedelta, timezone

ADMIN_TOKEN = None

def get_admin_token():
    # Attempt to login as admin
    response = httpx.post("http://localhost:8000/api/v1/auth/login", data={"username": "superadmin", "password": "securepassword"})
    return response.json().get("access_token")

def test_filters():
    token = get_admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    base_url = "http://localhost:8000/api/v1/admin/sessions/history"

    print("Running Verification...")

    # A) Filter by start_date only
    start_date = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
    r = httpx.get(f"{base_url}?start_date={start_date}", headers=headers)
    print(f"A) start_date: HTTP {r.status_code}")

    # B) Filter by end_date only
    end_date = datetime.now(timezone.utc).isoformat()
    r = httpx.get(f"{base_url}?end_date={end_date}", headers=headers)
    print(f"B) end_date: HTTP {r.status_code}")

    # C) Filter by start_date + end_date
    r = httpx.get(f"{base_url}?start_date={start_date}&end_date={end_date}", headers=headers)
    print(f"C) start_date + end_date: HTTP {r.status_code}")

    # D) Filter by subject only
    r = httpx.get(f"{base_url}?subject=CS", headers=headers)
    print(f"D) subject: HTTP {r.status_code}")

    # E) Combine
    faculty_id = str(uuid.uuid4())
    r = httpx.get(f"{base_url}?faculty_id={faculty_id}&classroom=C10&status=ACTIVE&start_date={start_date}&subject=Math", headers=headers)
    print(f"E) Combine All: HTTP {r.status_code}")

if __name__ == "__main__":
    test_filters()
