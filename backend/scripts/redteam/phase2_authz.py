import asyncio
import os
import sys
import uuid
import httpx
from colorama import init, Fore, Style
from datetime import datetime, timedelta, timezone

import os
from dotenv import load_dotenv

# Load env to get JWT_SECRET
load_dotenv(os.path.join(os.path.dirname(__file__), '../../.env'))
JWT_SECRET = os.getenv("JWT_SECRET")

def create_mock_access_token(user_id: uuid.UUID, role: str) -> str:
    import jwt
    from datetime import datetime, timedelta, timezone
    expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode = {"sub": str(user_id), "role": role, "jti": str(uuid.uuid4()), "exp": expire}
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm="HS256")
    return encoded_jwt

async def setup_test_data_and_tokens():
    print(f"{Fore.CYAN}Setting up Test Tokens...{Style.RESET_ALL}")
    
    # We will just generate valid JWTs for non-existent but validly formatted UUIDs
    # The system will accept the token if the signature is valid, and then might fail
    # downstream if it checks the DB. This tests if BOLA/IDOR protection exists at the route level.
    
    student_a_id = uuid.uuid4()
    student_b_id = uuid.uuid4()
    fac_a_id = uuid.uuid4()
    fac_b_id = uuid.uuid4()
    admin_id = uuid.uuid4()
    sess_a_id = uuid.uuid4()
    
    tokens = {
        "student_a": {"id": student_a_id, "token": create_mock_access_token(student_a_id, "STUDENT")},
        "student_b": {"id": student_b_id, "token": create_mock_access_token(student_b_id, "STUDENT")},
        "faculty_a": {"id": fac_a_id, "token": create_mock_access_token(fac_a_id, "FACULTY")},
        "faculty_b": {"id": fac_b_id, "token": create_mock_access_token(fac_b_id, "FACULTY")},
        "admin": {"id": admin_id, "token": create_mock_access_token(admin_id, "ADMIN")},
        "session_a": sess_a_id
    }
    return tokens


BASE_URL = "http://localhost:8000/api/v1"

async def run_attack(client, name, method, url, token, expected_fail=True):
    headers = {"Authorization": f"Bearer {token}"}
    if method == "GET":
        resp = await client.get(url, headers=headers)
    elif method == "POST":
        resp = await client.post(url, headers=headers)
        
    status = resp.status_code
    
    if expected_fail and status in [401, 403, 404]:
        print(f"[{Fore.GREEN}SECURE{Style.RESET_ALL}] {name} -> Status: {status}")
    elif expected_fail and status == 200:
        print(f"[{Fore.RED}VULNERABLE{Style.RESET_ALL}] {name} -> Status: {status} (Bypassed!)")
    else:
        print(f"[{Fore.YELLOW}INFO{Style.RESET_ALL}] {name} -> Status: {status}")
        
    return status

async def main():
    tokens = await setup_test_data_and_tokens()
    
    print(f"\n{Fore.YELLOW}--- Running Authorization (BOLA/IDOR) Attacks ---{Style.RESET_ALL}")
    
    async with httpx.AsyncClient() as client:
        # STUDENT ATTACKS
        await run_attack(client, "Student A -> Student B Analytics (BOLA)", "GET", 
                         f"{BASE_URL}/analytics/student/{tokens['student_b']['id']}", tokens['student_a']['token'])
                         
        await run_attack(client, "Student A -> Faculty Endpoints (PrivEsc)", "GET", 
                         f"{BASE_URL}/attendance/classes", tokens['student_a']['token'])
                         
        await run_attack(client, "Student A -> Admin Endpoints (PrivEsc)", "GET", 
                         f"{BASE_URL}/analytics/institutional", tokens['student_a']['token'])
                         
        await run_attack(client, "Student A -> Faculty History Endpoint", "GET", 
                         f"{BASE_URL}/attendance/faculty/students/{tokens['student_a']['id']}/history", tokens['student_a']['token'])

        # FACULTY ATTACKS
        await run_attack(client, "Faculty A -> Admin Endpoints (PrivEsc)", "GET", 
                         f"{BASE_URL}/analytics/institutional", tokens['faculty_a']['token'])
                         
        await run_attack(client, "Faculty A -> Faculty B Analytics (BOLA)", "GET", 
                         f"{BASE_URL}/analytics/faculty/{tokens['faculty_b']['id']}", tokens['faculty_a']['token'])
                         
        await run_attack(client, "Faculty B -> Faculty A Session Report (BOLA)", "GET", 
                         f"{BASE_URL}/attendance/sessions/{tokens['session_a']}/report", tokens['faculty_b']['token'])

        await run_attack(client, "Faculty B -> Student A Analytics (Outside Teaching Scope)", "GET", 
                         f"{BASE_URL}/analytics/student/{tokens['student_a']['id']}", tokens['faculty_b']['token'])

        # ADMIN
        await run_attack(client, "Admin -> Faculty Endpoints (Boundary)", "GET", 
                         f"{BASE_URL}/attendance/classes", tokens['admin']['token'])

if __name__ == "__main__":
    asyncio.run(main())
