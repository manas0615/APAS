import urllib.request
import urllib.error
import json
import uuid

API_BASE = "http://localhost:8000/api/v1"

def make_request(method, endpoint, data=None, headers=None):
    if headers is None: headers = {}
    url = API_BASE + endpoint
    req = urllib.request.Request(url, method=method)
    req.add_header("Content-Type", "application/json")
    for k, v in headers.items():
        req.add_header(k, v)
    
    body = None
    if data:
        body = json.dumps(data).encode("utf-8")
    
    try:
        with urllib.request.urlopen(req, data=body) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())
    except Exception as e:
        return 500, str(e)

status, resp = make_request("POST", "/auth/admin/login", data={"username": "admin", "password": "admin123"})
admin_token = resp["data"]["access_token"]
admin_headers = {"Authorization": f"Bearer {admin_token}"}

import random
fac_code = f"FC{random.randint(1000,9999)}"
status, resp = make_request("POST", "/admin/faculty", data={"faculty_code": fac_code, "full_name": "Test Faculty", "password": "password123"}, headers=admin_headers)
print("Create Faculty:", status, resp)

status, login_resp = make_request("POST", "/auth/faculty/login", data={"faculty_code": fac_code, "password": "password123"})
print("Login Faculty:", status, login_resp)
