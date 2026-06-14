import asyncio
import os
import sys
import uuid
import httpx
from datetime import datetime, timedelta, timezone
from colorama import init, Fore, Style

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select

from app.models.student import Student
from app.models.faculty import Faculty
from app.models.attendance_session import AttendanceSession
from app.models.attendance_record import AttendanceRecord
from app.models.device import DeviceRegistry
from app.utils.attendance_token import generate_attendance_token

import jwt
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), '../../.env'))
JWT_SECRET = os.getenv("JWT_SECRET")

# Connect using env var (e.g. from inside docker) or fallback to localhost
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:production_secure_password@localhost:5432/apas_db")
engine = create_async_engine(DATABASE_URL, echo=False)
async_session_maker = sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

from app.core.security import create_access_token

def create_mock_access_token(user_id: uuid.UUID, role: str) -> str:
    return create_access_token(str(user_id), role)

init(autoreset=True)
BASE_URL = "http://localhost:8000/api/v1"

class TestData:
    def __init__(self):
        self.student_1 = None
        self.student_2 = None
        self.student_3 = None
        self.faculty = None
        self.session = None
        self.device_1 = None
        self.device_2 = None
        self.device_3 = None
        self.token_1 = None
        self.token_2 = None
        self.token_3 = None

async def setup_test_data() -> TestData:
    print(f"{Fore.CYAN}Setting up DB for Attendance Attacks...{Style.RESET_ALL}")
    td = TestData()
    async with async_session_maker() as db:
        # Create Class/Dept
        class_id_1 = uuid.uuid4()
        class_id_2 = uuid.uuid4()
        
        # Students
        st_res = await db.execute(select(Student).limit(3))
        students = st_res.scalars().all()
        while len(students) < 3:
            s = Student(id=uuid.uuid4(), prn=f"AT_{len(students)}", full_name=f"Att Student {len(students)}", email=f"s{len(students)}@test.com", hashed_password="pw", is_active=True, class_id=class_id_1 if len(students) < 2 else class_id_2)
            db.add(s)
            await db.commit()
            students.append(s)
            
        td.student_1, td.student_2, td.student_3 = students[0], students[1], students[2]
        
        # Devices
        dev_uuids = []
        for s in [td.student_1, td.student_2, td.student_3]:
            dev_res = await db.execute(select(DeviceRegistry).where(DeviceRegistry.student_id == s.id))
            d = dev_res.scalar_one_or_none()
            if not d:
                d = DeviceRegistry(id=uuid.uuid4(), student_id=s.id, device_uuid=f"dev_{s.id}", platform="android", app_version="1.0", is_active=True)
                db.add(d)
                await db.commit()
            dev_uuids.append(d.device_uuid)
                
        td.device_1 = dev_uuids[0]
        td.device_2 = dev_uuids[1]
        td.device_3 = dev_uuids[2]
        
        # Faculty
        fac_res = await db.execute(select(Faculty).limit(1))
        fac = fac_res.scalar_one_or_none()
        if not fac:
            fac = Faculty(id=uuid.uuid4(), faculty_code="AT_FAC", full_name="Att Faculty", email="fac@test.com", hashed_password="pw", is_active=True)
            db.add(fac)
            await db.commit()
        td.faculty = fac
        
        # Session
        sess_res = await db.execute(select(AttendanceSession).where(AttendanceSession.faculty_id == fac.id, AttendanceSession.is_active == True))
        sess = sess_res.scalar_one_or_none()
        if sess:
            # Delete records to make it clean
            await db.execute(AttendanceRecord.__table__.delete().where(AttendanceRecord.session_id == sess.id))
            await db.commit()
        if not sess:
            sess = AttendanceSession(
                id=uuid.uuid4(), faculty_id=fac.id, subject_name="Hacking 101", 
                lecture_type="LECTURE", is_active=True, is_broadcasting=True,
                class_id=td.student_1.class_id, # student 1 and 2 are in this class
                expires_at=datetime.now(timezone.utc) + timedelta(minutes=10),
                allowed_methods="BLE"
            )
            db.add(sess)
            await db.commit()
        td.session = sess
        
        # Tokens
        td.token_1 = create_mock_access_token(td.student_1.id, "STUDENT")
        td.token_2 = create_mock_access_token(td.student_2.id, "STUDENT")
        td.token_3 = create_mock_access_token(td.student_3.id, "STUDENT")
        
        return td

async def mark_attendance(client, token, session_id, ble_token, device_uuid, method="BLE", location=None):
    payload = {
        "session_id": str(session_id),
        "attendance_method": method,
        "attendance_token": ble_token,
        "device_uuid": device_uuid,
        "location": location
    }
    headers = {"Authorization": f"Bearer {token}"}
    return await client.post(f"{BASE_URL}/attendance/mark", json=payload, headers=headers)

async def run_attacks():
    td = await setup_test_data()
    print(f"\n{Fore.YELLOW}--- Running Attendance Attacks ---{Style.RESET_ALL}")
    
    # 1. Valid Attendance (Control group)
    valid_ble_token = generate_attendance_token(td.session.id)
    
    async with httpx.AsyncClient() as client:
        print("\n[A] BLE Token Attacks")
        # Valid mark
        res = await mark_attendance(client, td.token_1, td.session.id, valid_ble_token, td.device_1)
        if res.status_code == 200:
            print(f"[CONTROL] Student 1 Valid Attendance -> {res.status_code} OK")
        else:
            print(f"[CONTROL FAIL] Student 1 Valid Attendance -> {res.status_code} {res.text}")
            
        # Replay Attack (Duplicate)
        res = await mark_attendance(client, td.token_1, td.session.id, valid_ble_token, td.device_1)
        if res.status_code == 409 or "already" in res.text.lower():
            print(f"[SECURE] Student 1 Duplicate Submission -> {res.status_code}")
        else:
            print(f"[VULNERABLE] Student 1 Duplicate Submission -> {res.status_code}")

        # Token Reuse/Theft (Student 2 uses same token)
        res = await mark_attendance(client, td.token_2, td.session.id, valid_ble_token, td.device_2)
        if res.status_code == 400 or res.status_code == 409:
            print(f"[SECURE] Student 2 Reusing Stolen Token -> {res.status_code}")
        else:
            print(f"[VULNERABLE] Student 2 Reusing Stolen Token -> {res.status_code}")

        # Expired Token
        # For expired token, we'll use a mocked bucket from 5 mins ago
        # But we need to write a quick helper since generate_attendance_token only uses current time.
        import hmac, hashlib
        from app.core.config import get_settings
        expired_bucket = int(datetime.now(timezone.utc).timestamp() - 300) // 30
        message = f"{td.session.id}:{expired_bucket}".encode()
        expired_token = hmac.new(
            get_settings().JWT_SECRET.encode(),
            message,
            hashlib.sha256,
        ).hexdigest()[:16]
        res = await mark_attendance(client, td.token_2, td.session.id, expired_token, td.device_2)
        if res.status_code == 400 or "expired" in res.text.lower():
            print(f"[SECURE] Expired BLE Token Submission -> {res.status_code}")
        else:
            print(f"[VULNERABLE] Expired BLE Token Submission -> {res.status_code}")

        print("\nWaiting 60 seconds to reset rate limits...")
        await asyncio.sleep(62)
        
        print("\n[C] Device Binding Attacks")
        # Device Mismatch Bypass
        # Student 2 tries to mark attendance using an unknown device uuid
        fresh_ble_token = generate_attendance_token(td.session.id)
        res = await mark_attendance(client, td.token_2, td.session.id, fresh_ble_token, "fake_device_uuid")
        if res.status_code == 403 or "device" in res.text.lower():
            print(f"[SECURE] Device Mismatch -> {res.status_code}")
        else:
            print(f"[VULNERABLE] Device Mismatch -> {res.status_code} {res.text}")

        # Device Cloning (Student 2 tries to use Student 1's device UUID)
        res = await mark_attendance(client, td.token_2, td.session.id, fresh_ble_token, td.device_1)
        if res.status_code == 403 or "device" in res.text.lower():
            print(f"[SECURE] Device Cloning -> {res.status_code}")
        else:
            print(f"[VULNERABLE] Device Cloning -> {res.status_code} {res.text}")

        print("\nWaiting 60 seconds to reset rate limits...")
        await asyncio.sleep(62)
        
        print("\n[D] Academic Authorization Attacks")
        # Student 3 is in a different class_id than the session
        student_3_ble_token = generate_attendance_token(td.session.id)
        res = await mark_attendance(client, td.token_3, td.session.id, student_3_ble_token, td.device_3)
        if res.status_code == 403 or "not enrolled" in res.text.lower() or "class" in res.text.lower():
            print(f"[SECURE] Wrong Class/Department Bypass -> {res.status_code}")
        else:
            print(f"[VULNERABLE] Wrong Class/Department Bypass -> {res.status_code} {res.text}")

        print("\nWaiting 60 seconds to reset rate limits...")
        await asyncio.sleep(62)
        
        print("\n[F] Concurrency / Race Conditions")
        # Send 10 concurrent requests for Student 2 with the same valid token
        print("Sending 10 concurrent requests for Student 2...")
        fresh_ble_token_2 = generate_attendance_token(td.session.id)
        tasks = []
        for _ in range(10):
            tasks.append(mark_attendance(client, td.token_2, td.session.id, fresh_ble_token_2, td.device_2))
        
        results = await asyncio.gather(*tasks)
        success_count = sum(1 for r in results if r.status_code == 200)
        print(f"Concurrent Success Count: {success_count} / 10")
        if success_count > 1:
            print(f"[CRITICAL VULNERABILITY] Race Condition Allowed {success_count} Records!")
            
            # Check DB to verify if duplicate records actually got committed
            async with async_session_maker() as db:
                count = await db.scalar(select(func.count(AttendanceRecord.id)).where(AttendanceRecord.student_id == td.student_2.id, AttendanceRecord.session_id == td.session.id))
                print(f"Actual DB Records for Student 2: {count}")
        elif success_count == 1:
            print(f"[SECURE] Race Condition Mitigated. Only 1 success.")
        else:
            print(f"[{success_count} Success] Something prevented it completely (maybe device mismatch or fast rate limiting?).")
            for r in results:
                if r.status_code != 200:
                    print(f"  Error: {r.status_code} {r.text}")

        print("\nWaiting 60 seconds to reset rate limits...")
        await asyncio.sleep(62)
        
        print("\n[E] Session Attacks")
        # Close the session in the DB
        async with async_session_maker() as db:
            s = await db.get(AttendanceSession, td.session.id)
            s.is_active = False
            await db.commit()
            
        closed_token = generate_attendance_token(td.session.id)
        # Try attendance for student 2 (in case it failed previously)
        res = await mark_attendance(client, td.token_2, td.session.id, closed_token, td.device_2)
        if res.status_code == 400 or "closed" in res.text.lower() or "inactive" in res.text.lower():
            print(f"[SECURE] Attendance After Session Closure -> {res.status_code}")
        else:
            print(f"[VULNERABLE] Attendance After Session Closure -> {res.status_code} {res.text}")

from sqlalchemy import func
if __name__ == "__main__":
    asyncio.run(run_attacks())
