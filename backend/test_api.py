import httpx
import json
import os
from dotenv import load_dotenv

load_dotenv()

BASE_URL = "http://localhost:8000"
ADMIN_EMAIL = "admin"
ADMIN_PASS = "admin123"

def test():
    client = httpx.Client()
    # Login
    resp = client.post(f"{BASE_URL}/api/v1/auth/admin/login", json={
        "username": ADMIN_EMAIL,
        "password": ADMIN_PASS
    })
    
    if resp.status_code != 200:
        print(f"Login failed: {resp.text}")
        return
        
    token = resp.json()["data"]["access_token"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    
    # Get departments
    deps_resp = client.get(f"{BASE_URL}/api/v1/metadata/departments")
    if deps_resp.status_code != 200 or not deps_resp.json()["data"]:
        print(f"Failed to get departments or no departments: {deps_resp.text}")
        return
        
    dep_id = deps_resp.json()["data"][0]["id"]
    
    # Try to create subject
    payload = {
        "subject_code": "TEST101",
        "subject_name": "Test Subject",
        "credits": "3",
        "semester": "1",
        "department_id": dep_id
    }
    
    print("Creating subject...")
    create_resp = client.post(f"{BASE_URL}/api/v1/admin/subjects", json=payload, headers=headers)
    print(f"Status: {create_resp.status_code}")
    print(f"Response: {create_resp.text}")
    
    # List subjects
    list_resp = client.get(f"{BASE_URL}/api/v1/admin/subjects", headers=headers)
    print(f"List Subjects Status: {list_resp.status_code}")
    print(f"List Subjects Response: {list_resp.text}")

if __name__ == "__main__":
    test()
