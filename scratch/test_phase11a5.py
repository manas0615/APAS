import json
import urllib.request
import urllib.error

BASE_URL = "http://localhost:8000/api/v1"

def make_request(method, endpoint, data=None, headers=None):
    url = BASE_URL + endpoint
    req_headers = {"Content-Type": "application/json"}
    if headers:
        req_headers.update(headers)
    
    body = json.dumps(data).encode('utf-8') if data else None
    req = urllib.request.Request(url, data=body, headers=req_headers, method=method)
    
    try:
        with urllib.request.urlopen(req) as response:
            status = response.getcode()
            resp_body = response.read()
            if resp_body:
                # Some endpoints (like PDF/CSV) might not return JSON, so we check content type
                content_type = response.headers.get('Content-Type', '')
                if 'application/json' in content_type:
                    return status, json.loads(resp_body)
                return status, resp_body
            return status, None
    except urllib.error.HTTPError as e:
        resp_body = e.read()
        try:
            return e.code, json.loads(resp_body)
        except:
            return e.code, resp_body
    except urllib.error.URLError as e:
        return 0, str(e.reason)

def test_apis():
    # Test Admin Login
    status, resp = make_request("POST", "/auth/admin/login", data={"username": "admin", "password": "admin123"})
    if status == 200:
        admin_token = resp.get("data", {}).get("access_token")
        print("A: Admin login OK")
    else:
        print(f"A: Admin login FAIL: {status} {resp}")
        admin_token = None

    # Test Faculty Login
    status, resp = make_request("POST", "/auth/faculty/login", data={"faculty_code": "DS01", "password": "admin123"})
    if status == 200:
        faculty_token = resp.get("data", {}).get("access_token")
        print("A: Faculty login OK")
    else:
        print(f"A: Faculty login FAIL: {status} {resp}")
        faculty_token = None

    # Test Student Login
    status, resp = make_request("POST", "/auth/student/login", data={"prn": "CS01", "password": "admin123", "device_uuid": "test-device"})
    if status == 200:
        student_token = resp.get("data", {}).get("access_token")
        print("A: Student login OK")
    else:
        print(f"A: Student login FAIL: {status} {resp}")
        student_token = None

    faculty_headers = {"Authorization": f"Bearer {faculty_token}"} if faculty_token else {}
    student_headers = {"Authorization": f"Bearer {student_token}"} if student_token else {}
    admin_headers = {"Authorization": f"Bearer {admin_token}"} if admin_token else {}

    if faculty_token:
        # Test Faculty Subject Analytics
        status, resp = make_request("GET", "/analytics/subject", headers=faculty_headers)
        if status == 200:
            print("F: Subject Analytics OK")
        else:
            print(f"F: Subject Analytics FAIL: {status} {resp}")

        # Test Faculty Classroom Analytics
        status, resp = make_request("GET", "/analytics/classroom", headers=faculty_headers)
        if status == 200:
            print("F: Classroom Analytics OK")
        else:
            print(f"F: Classroom Analytics FAIL: {status} {resp}")
            
        # Test Session History
        status, resp = make_request("GET", "/attendance/sessions/history", headers=faculty_headers)
        if status == 200:
            print("E: Session History OK")
        else:
            print(f"E: Session History FAIL: {status} {resp}")

        # Test Faculty Dashboard (total sessions)
        status, resp = make_request("GET", "/auth/me", headers=faculty_headers)
        if status == 200:
            faculty_id = resp.get("data", {}).get("id")
            status, resp = make_request("GET", f"/analytics/faculty/{faculty_id}", headers=faculty_headers)
            if status == 200:
                print("D: Faculty Dashboard Analytics OK")
            else:
                print(f"D: Faculty Dashboard Analytics FAIL: {status} {resp}")

            # Test Faculty Students Stats (Operational Analytics)
            status, resp = make_request("GET", f"/analytics/faculty/{faculty_id}/students", headers=faculty_headers)
            if status == 200:
                print("F: Operational Analytics (Students) OK")
            else:
                print(f"F: Operational Analytics (Students) FAIL: {status} {resp}")

        # Test Create Session
        class_id = None
        # We need a valid class_id for session creation
        # I'll just use a dummy one if it doesn't strictly validate foreign keys in the create endpoint,
        # but SQLAlchemy will throw ForeignKeyViolation. Let's see if we can get a class_id from the DB first.
        
        status, resp = make_request("POST", "/attendance/sessions", data={"class_id": "c1f7b8e1-d2f3-4b5c-a8e9-f0d1c2b3a4d5", "subject_name": "Testing", "classroom": "Room A", "duration_minutes": 60, "validation_modes": ["QR"], "geofence_type": "NONE"}, headers=faculty_headers)
        if status == 200 or status == 201:
            print("A1: Session Creation OK")
            session_id = resp.get("id")
        else:
            print(f"A1: Session Creation FAIL: {status} {resp}")
            session_id = None

    if admin_token:
        # Test Admin Endpoints
        status, resp = make_request("GET", "/analytics/institutional", headers=admin_headers)
        if status == 200:
            print("G: Admin Dashboard Institutional Analytics OK")
        else:
            print(f"G: Admin Dashboard Institutional Analytics FAIL: {status} {resp}")

test_apis()
