import asyncio
import time
import uuid
import sys
import os
import httpx
from datetime import datetime, timezone, timedelta
from colorama import init, Fore, Style
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from app.core.config import get_settings
from app.core.security import create_access_token
from app.utils.attendance_token import generate_attendance_token

init(autoreset=True)
settings = get_settings()
BASE_URL = "http://localhost:8000/api/v1"

# Setup DB Engine
engine = create_async_engine(settings.DATABASE_URL, echo=False, pool_size=20, max_overflow=20)
async_session_maker = sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

async def setup_db_for_load_test(num_students=1000, num_sessions=1):
    print(f"{Fore.CYAN}Seeding DB for {num_students} students and {num_sessions} sessions...{Style.RESET_ALL}")
    
    fac_id = uuid.uuid4()
    dept_id = uuid.uuid4()
    class_id = uuid.uuid4()
    session_ids = [uuid.uuid4() for _ in range(num_sessions)]

    async with async_session_maker() as db:
        # Create dept & class
        await db.execute(text("""
            INSERT INTO departments (id, code, name) VALUES (:id, :code, :name) ON CONFLICT DO NOTHING
        """), {"id": dept_id, "code": f"LOAD_{uuid.uuid4().hex[:6]}", "name": "Load Testing Dept"})
        
        await db.execute(text("""
            INSERT INTO classes (id, department_id, academic_year, semester, division) VALUES (:id, :did, :ay, 1, 'A') ON CONFLICT DO NOTHING
        """), {"id": class_id, "did": dept_id, "ay": "2024-2025"})
        
        # Create Faculty
        await db.execute(text("""
            INSERT INTO faculty (id, faculty_code, email, full_name, password_hash, department_id, is_active)
            VALUES (:id, :code, :email, :name, 'hash', :did, true) ON CONFLICT DO NOTHING
        """), {"id": fac_id, "code": f"LOADFAC_{uuid.uuid4().hex[:6]}", "email": f"{uuid.uuid4()}@test.com", "name": "Load Fac", "did": dept_id})
        
        for sid in session_ids:
            await db.execute(text("""
                INSERT INTO attendance_sessions (id, faculty_id, class_id, subject_name, is_active, expires_at, geofence_radius_meters, lecture_type, allowed_methods)
                VALUES (:id, :fid, :cid, 'Load Test', true, NOW() + INTERVAL '1 hour', 100, 'LECTURE', 'BLE,QR') ON CONFLICT DO NOTHING
            """), {"id": sid, "fid": fac_id, "cid": class_id})
        
        # Bulk Create Students & Devices
        students = []
        devices = []
        for i in range(num_students):
            s_id = uuid.uuid4()
            d_id = uuid.uuid4()
            students.append({
                "id": s_id, "prn": f"LOAD_{i}_{uuid.uuid4().hex[:6]}", "email": f"s{i}_{uuid.uuid4().hex[:6]}@load.com",
                "full_name": f"Student {i}", "password_hash": "hash", "department_id": dept_id, "class_id": class_id, "is_active": True, "semester": 1
            })
            devices.append({
                "id": d_id, "student_id": s_id, "device_uuid": f"dev_{s_id}", "platform": "android", "is_active": True
            })
        
        # Insert in chunks to avoid large query limits
        chunk_size = 500
        for i in range(0, len(students), chunk_size):
            await db.execute(text("""
                INSERT INTO students (id, prn, email, full_name, password_hash, department_id, class_id, is_active, semester)
                VALUES (:id, :prn, :email, :full_name, :password_hash, :department_id, :class_id, :is_active, :semester)
            """), students[i:i+chunk_size])
            
            await db.execute(text("""
                INSERT INTO device_registry (id, student_id, device_uuid, platform, is_active)
                VALUES (:id, :student_id, :device_uuid, :platform, :is_active)
            """), devices[i:i+chunk_size])
            
        await db.commit()
    
    print(f"{Fore.GREEN}Seeding complete.{Style.RESET_ALL}")
    return students, devices, session_ids

async def run_load_test(name, students, devices, session_ids, concurrent=100):
    print(f"\n{Fore.YELLOW}--- Running {name} ({concurrent} concurrent) ---{Style.RESET_ALL}")
    
    tasks = []
    # Use httpx.AsyncClient with high limits for concurrency
    limits = httpx.Limits(max_connections=2000, max_keepalive_connections=2000)
    
    async with httpx.AsyncClient(limits=limits, timeout=30.0) as client:
        start_time = time.time()
        
        for i in range(concurrent):
            student = students[i]
            device = devices[i]
            session_id = session_ids[i % len(session_ids)]
            
            # Generate valid token & headers
            jwt_token = create_access_token(str(student["id"]), "STUDENT")
            ble_token = generate_attendance_token(session_id)
            
            headers = {
                "Authorization": f"Bearer {jwt_token}",
                "X-Forwarded-For": f"10.0.0.{i % 250}" # bypass slowapi IP limit
            }
            payload = {
                "session_id": str(session_id),
                "attendance_method": "BLE",
                "attendance_token": ble_token,
                "device_uuid": device["device_uuid"]
            }
            
            req = client.post(f"{BASE_URL}/attendance/mark", json=payload, headers=headers)
            tasks.append(req)
        
        # Execute concurrently
        results = await asyncio.gather(*tasks, return_exceptions=True)
        end_time = time.time()
        
        total_time = end_time - start_time
        
        # Calculate metrics
        latencies = []
        status_codes = {}
        success_count = 0
        error_count = 0
        
        for r in results:
            if isinstance(r, Exception):
                error_count += 1
                status_codes["EXCEPTION"] = status_codes.get("EXCEPTION", 0) + 1
            else:
                latencies.append(r.elapsed.total_seconds())
                status_codes[r.status_code] = status_codes.get(r.status_code, 0) + 1
                if r.status_code == 200:
                    success_count += 1
                else:
                    error_count += 1

        if latencies:
            latencies.sort()
            avg_latency = sum(latencies) / len(latencies)
            p95_latency = latencies[int(len(latencies) * 0.95)]
        else:
            avg_latency = p95_latency = 0
            
        print(f"Completed {concurrent} requests in {total_time:.2f} seconds.")
        print(f"Status Codes: {status_codes}")
        print(f"Success: {success_count} | Errors: {error_count}")
        print(f"Avg Latency: {avg_latency*1000:.1f}ms | 95th Percentile: {p95_latency*1000:.1f}ms")

async def test_race_conditions(students, devices, session_ids):
    print(f"\n{Fore.YELLOW}--- Running Race Condition Test ---{Style.RESET_ALL}")
    # 50 identical requests for the exact same student simultaneously
    limits = httpx.Limits(max_connections=2000, max_keepalive_connections=2000)
    async with httpx.AsyncClient(limits=limits, timeout=30.0) as client:
        student = students[0]
        device = devices[0]
        session_id = session_ids[0]
        
        jwt_token = create_access_token(str(student["id"]), "STUDENT")
        ble_token = generate_attendance_token(session_id)
        
        tasks = []
        for i in range(50):
            headers = {
                "Authorization": f"Bearer {jwt_token}",
                "X-Forwarded-For": f"192.168.1.{i}" # bypass IP rate limit
            }
            payload = {
                "session_id": str(session_id),
                "attendance_method": "BLE",
                "attendance_token": ble_token,
                "device_uuid": device["device_uuid"]
            }
            tasks.append(client.post(f"{BASE_URL}/attendance/mark", json=payload, headers=headers))
            
        results = await asyncio.gather(*tasks, return_exceptions=True)
        status_codes = {}
        for r in results:
            if isinstance(r, Exception):
                status_codes["EXC"] = status_codes.get("EXC", 0) + 1
            else:
                status_codes[r.status_code] = status_codes.get(r.status_code, 0) + 1
        
        print(f"Race Condition Status Codes: {status_codes}")
        
        # Verify no duplicates in DB
        async with async_session_maker() as db:
            res = await db.execute(text("SELECT count(*) FROM attendance_records WHERE session_id = :sid AND student_id = :stid"), {"sid": session_id, "stid": student["id"]})
            count = res.scalar()
            if count > 1:
                print(f"{Fore.RED}[VULNERABLE] Duplicate attendance records created! Count: {count}{Style.RESET_ALL}")
            else:
                print(f"{Fore.GREEN}[SECURE] Strict uniqueness enforced. Final count: {count}{Style.RESET_ALL}")

async def main():
    try:
        # We need up to 1000 students for test 4, and 10 sessions for test 5
        students, devices, session_ids = await setup_db_for_load_test(num_students=1000, num_sessions=10)
        
        await run_load_test("Test 1", students, devices, session_ids[:1], concurrent=100)
        await asyncio.sleep(2)
        await run_load_test("Test 2", students, devices, session_ids[:1], concurrent=250)
        await asyncio.sleep(2)
        await run_load_test("Test 3", students, devices, session_ids[:1], concurrent=500)
        await asyncio.sleep(2)
        await run_load_test("Test 4", students, devices, session_ids[:1], concurrent=1000)
        await asyncio.sleep(2)
        await run_load_test("Test 5 (Multiple Classrooms)", students, devices, session_ids, concurrent=1000)
        await asyncio.sleep(2)
        await test_race_conditions(students, devices, session_ids)
        
    finally:
        await engine.dispose()

if __name__ == "__main__":
    asyncio.run(main())
