import asyncio
import uuid
from datetime import datetime, timezone
import json

from sqlalchemy import select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession

from app.core.config import get_settings
from app.models.attendance_session import AttendanceSession
from app.models.student import Student
from app.models.faculty import Faculty
from app.models.device import DeviceRegistry
from app.services.attendance_service import AttendanceService
from app.schemas.attendance import StartSessionRequest, MarkAttendanceRequest
from app.core.exceptions import (
    GeofenceViolationError, MockLocationError, LocationDataMissingError, LowAccuracyError
)

settings = get_settings()

engine = create_async_engine(settings.DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def test_geofence():
    async with async_session() as db:
        # 1. Setup a test faculty and student
        fac = (await db.execute(select(Faculty).limit(1))).scalar_one()
        stu = (await db.execute(select(Student).limit(1))).scalar_one()
        
        # Make sure student device is registered
        dev = (await db.execute(select(DeviceRegistry).where(DeviceRegistry.student_id == stu.id).limit(1))).scalar_one_or_none()
        if not dev:
            dev = DeviceRegistry(
                student_id=stu.id,
                device_uuid="test_device_uuid_123",
                platform="ios",
                app_version="1.0.0"
            )
            db.add(dev)
            await db.flush()
        
        # 2. Start a session for Classroom 10
        start_req = StartSessionRequest(
            subject_name=f"TestGeofence_{uuid.uuid4().hex[:6]}",
            classroom="10",
            lecture_type="Lecture",
            duration_minutes=60,
            allowed_methods="BLE"
        )
        session_out = await AttendanceService.start_session(db, fac.id, start_req)
        await db.commit()

        # Classroom 10 center: 18.520740, 73.839114, radius 10m
        # Inside distance (Case A): 18.520740, 73.839114
        # Outside distance (Case B): 18.521740, 73.839114 (>10m away)
        
        print("\n--- Running Case A: Distance < 10m ---")
        try:
            req_a = MarkAttendanceRequest(
                session_id=session_out.id,
                attendance_token=session_out.current_token,
                device_uuid=dev.device_uuid,
                attendance_method="BLE",
                latitude=18.520740,
                longitude=73.839114,
                accuracy=5.0,
                is_mock_location=False
            )
            await AttendanceService.mark_attendance(db, stu.id, req_a)
            print("Case A PASS: Attendance Accepted")
        except Exception as e:
            print(f"Case A FAIL: {type(e).__name__} - {str(e)}")

        print("\n--- Running Case B: Distance > 10m ---")
        try:
            req_b = MarkAttendanceRequest(
                session_id=session_out.id,
                attendance_token=session_out.current_token,
                device_uuid=dev.device_uuid,
                attendance_method="BLE",
                latitude=18.521740, # far away
                longitude=73.839114,
                accuracy=5.0,
                is_mock_location=False
            )
            # Need another student or another session to avoid duplicate attendance error.
            # We can use the same student if we rollback.
            await db.rollback()
            await AttendanceService.mark_attendance(db, stu.id, req_b)
            print("Case B FAIL: Was accepted but should have been rejected")
        except GeofenceViolationError as e:
            print("Case B PASS: GEOFENCE_VIOLATION correctly raised")
        except Exception as e:
            print(f"Case B UNEXPECTED: {type(e).__name__} - {str(e)}")

        print("\n--- Running Case C: Mock Location ---")
        try:
            await db.rollback()
            req_c = MarkAttendanceRequest(
                session_id=session_out.id,
                attendance_token=session_out.current_token,
                device_uuid=dev.device_uuid,
                attendance_method="BLE",
                latitude=18.520740,
                longitude=73.839114,
                accuracy=5.0,
                is_mock_location=True
            )
            await AttendanceService.mark_attendance(db, stu.id, req_c)
            print("Case C FAIL: Was accepted but should have been rejected")
        except MockLocationError as e:
            print("Case C PASS: MOCK_LOCATION_DETECTED correctly raised")
        except Exception as e:
            print(f"Case C UNEXPECTED: {type(e).__name__} - {str(e)}")

        print("\n--- Running Case D: Missing GPS Payload ---")
        try:
            await db.rollback()
            req_d = MarkAttendanceRequest(
                session_id=session_out.id,
                attendance_token=session_out.current_token,
                device_uuid=dev.device_uuid,
                attendance_method="BLE",
                latitude=None, # Missing
                longitude=None,
                accuracy=None,
                is_mock_location=None
            )
            await AttendanceService.mark_attendance(db, stu.id, req_d)
            print("Case D FAIL: Was accepted but should have been rejected")
        except LocationDataMissingError as e:
            print("Case D PASS: LOCATION_DATA_MISSING correctly raised")
        except Exception as e:
            print(f"Case D UNEXPECTED: {type(e).__name__} - {str(e)}")

        print("\n--- Running Case E: Low Accuracy ---")
        try:
            await db.rollback()
            req_e = MarkAttendanceRequest(
                session_id=session_out.id,
                attendance_token=session_out.current_token,
                device_uuid=dev.device_uuid,
                attendance_method="BLE",
                latitude=18.520740,
                longitude=73.839114,
                accuracy=150.0, # High inaccuracy
                is_mock_location=False
            )
            await AttendanceService.mark_attendance(db, stu.id, req_e)
            print("Case E FAIL: Was accepted but should have been rejected")
        except LowAccuracyError as e:
            print("Case E PASS: LOW_GPS_ACCURACY correctly raised")
        except Exception as e:
            print(f"Case E UNEXPECTED: {type(e).__name__} - {str(e)}")

if __name__ == "__main__":
    asyncio.run(test_geofence())
