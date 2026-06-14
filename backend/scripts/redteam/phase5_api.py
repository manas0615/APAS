import asyncio
import os
import sys
import uuid
import httpx
from colorama import init, Fore, Style

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))
from app.core.security import create_access_token

init(autoreset=True)
BASE_URL = "http://localhost:8000/api/v1"

def create_mock_access_token(user_id: str, role: str) -> str:
    return create_access_token(str(user_id), role)

async def run_attacks():
    print(f"\n{Fore.YELLOW}--- Running API Security Attacks ---{Style.RESET_ALL}")
    
    admin_id = str(uuid.uuid4())
    admin_token = create_mock_access_token(admin_id, "ADMIN")
    
    async with httpx.AsyncClient() as client:
        # A. Input Validation
        print("\n[A] Input Validation")
        # Invalid UUID
        res = await client.get(f"{BASE_URL}/analytics/student/invalid-uuid-format", headers={"Authorization": f"Bearer {admin_token}"})
        print(f"Invalid UUID -> Status: {res.status_code}")
        if "Traceback" in res.text or res.status_code == 500:
            print(f"[{Fore.RED}VULNERABLE{Style.RESET_ALL}] UUID Error handling leaked info.")
        else:
            print(f"[{Fore.GREEN}SECURE{Style.RESET_ALL}] UUID rejected cleanly.")
        
        # Malformed JSON
        res = await client.post(f"{BASE_URL}/auth/admin/login", content="{'username': 'admin'", headers={"Content-Type": "application/json"})
        print(f"Malformed JSON -> Status: {res.status_code}")
        
        # Oversized String
        large_str = "A" * 100000
        res = await client.post(f"{BASE_URL}/auth/admin/login", json={"username": large_str, "password": "pw"})
        print(f"Oversized String -> Status: {res.status_code}")

        # Missing required fields
        res = await client.post(f"{BASE_URL}/auth/admin/login", json={"username": "admin"})
        print(f"Missing required fields -> Status: {res.status_code}")

        # B. Injection
        print("\n[B] Injection Attacks")
        # SQL Injection in Path Parameter
        sqli_uuid = "1' OR '1'='1"
        res = await client.get(f"{BASE_URL}/analytics/student/{sqli_uuid}", headers={"Authorization": f"Bearer {admin_token}"})
        print(f"SQLi in Path -> Status: {res.status_code}")

        # SQL Injection in Body
        sqli_body = "' OR 1=1;--"
        res = await client.post(f"{BASE_URL}/auth/admin/login", json={"username": sqli_body, "password": "pw"})
        print(f"SQLi in JSON Body -> Status: {res.status_code}")

        # JSON Injection
        json_inject = 'admin", "role": "ADMIN"'
        res = await client.post(f"{BASE_URL}/auth/admin/login", json={"username": json_inject, "password": "pw"})
        print(f"JSON Injection in Body -> Status: {res.status_code}")

        # D. Error Handling
        print("\n[D] Error Handling")
        # Broken JWT
        res = await client.get(f"{BASE_URL}/analytics/institutional", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.broken_signature"})
        print(f"Broken JWT -> Status: {res.status_code}")
        
        # Check for stack traces on type mismatch
        res = await client.post(f"{BASE_URL}/attendance/sessions/create", headers={"Authorization": f"Bearer {admin_token}"}, json={"bad": "payload", "id": 123})
        if "Traceback" in res.text or res.status_code == 500:
            print(f"[{Fore.RED}VULNERABLE{Style.RESET_ALL}] Stack trace leaked -> Status: {res.status_code}")
        else:
            print(f"[{Fore.GREEN}SECURE{Style.RESET_ALL}] No stack trace leaked -> Status: {res.status_code}")

        # Invalid Content-Type
        res = await client.post(f"{BASE_URL}/auth/admin/login", content="username=admin", headers={"Content-Type": "application/x-www-form-urlencoded"})
        print(f"Invalid Content-Type -> Status: {res.status_code}")

        # C. Rate Limiting (Burst)
        print("\n[C] Rate Limiting (Burst)")
        tasks = [client.post(f"{BASE_URL}/auth/refresh", json={"refresh_token": "fake"}) for _ in range(15)]
        results = await asyncio.gather(*tasks)
        status_codes = [r.status_code for r in results]
        print(f"Burst on refresh -> Codes: {status_codes}")
        
        tasks_login = [client.post(f"{BASE_URL}/auth/admin/login", json={"username": "a", "password": "b"}) for _ in range(25)]
        results_login = await asyncio.gather(*tasks_login)
        status_codes_login = [r.status_code for r in results_login]
        print(f"Burst on admin login -> Codes: {status_codes_login}")

if __name__ == "__main__":
    asyncio.run(run_attacks())
