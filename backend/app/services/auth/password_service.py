from datetime import datetime, timezone, timedelta
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    AccountDisabledError,
    AccountLockedError,
    InvalidCredentialsError,
    InvalidTokenError,
    UserNotFoundError,
)
from app.core.logging import get_logger
from app.core.security import create_access_token, create_refresh_token, verify_password, hash_password
from app.models.admin import Admin
from app.models.faculty import Faculty
from app.models.student import Student
from app.schemas.auth import (
    AdminInfo,
    AdminLoginData,
    CurrentUserData,
    FacultyInfo,
    FacultyLoginData,
    StudentInfo,
    StudentLoginData,
)
from .device_service import DeviceService

logger = get_logger("apas.services.auth.password")

class PasswordService:
    @staticmethod
    async def login_student(
        db: AsyncSession,
        prn: str,
        password: str,
        device_uuid: str,
        platform: str = "android",
    ) -> StudentLoginData:
        result = await db.execute(select(Student).where(Student.prn == prn))
        student = result.scalar_one_or_none()

        if student is None:
            logger.warning("Login failed: student not found", extra={"prn": prn})
            raise InvalidCredentialsError()

        if student.locked_until and student.locked_until > datetime.now(timezone.utc):
            logger.warning("Login failed: account locked", extra={"prn": prn})
            raise AccountLockedError()

        if not verify_password(password, student.password_hash):
            student.failed_login_attempts += 1
            if student.failed_login_attempts >= 5:
                student.locked_until = datetime.now(timezone.utc) + timedelta(minutes=15)
            await db.flush()
            logger.warning("Login failed: invalid password", extra={"prn": prn, "student_id": str(student.id)})
            raise InvalidCredentialsError()

        if not student.is_active:
            logger.warning("Login failed: account disabled", extra={"student_id": str(student.id)})
            raise AccountDisabledError()

        await DeviceService._validate_or_register_device(db=db, student_id=student.id, device_uuid=device_uuid, platform=platform)

        if student.failed_login_attempts > 0:
            student.failed_login_attempts = 0
            student.locked_until = None
            await db.flush()

        access_token = create_access_token(user_id=student.id, role="STUDENT", token_version=student.token_version)
        refresh_token = create_refresh_token(user_id=student.id, role="STUDENT", token_version=student.token_version)

        logger.info("Student login successful", extra={"student_id": str(student.id), "prn": prn})
        
        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(
            db=db, action_type="LOGIN", actor_id=student.id, actor_role="STUDENT",
            details={"platform": platform, "device_uuid_hash": device_uuid[:8] + "..."}
        )

        return StudentLoginData(
            access_token=access_token,
            refresh_token=refresh_token,
            student=StudentInfo.model_validate(student),
        )

    @staticmethod
    async def login_faculty(db: AsyncSession, faculty_code: str, password: str) -> FacultyLoginData:
        result = await db.execute(select(Faculty).where(Faculty.faculty_code == faculty_code))
        faculty = result.scalar_one_or_none()

        if faculty is None:
            logger.warning("Login failed: faculty not found", extra={"faculty_code": faculty_code})
            raise InvalidCredentialsError()

        if faculty.locked_until and faculty.locked_until > datetime.now(timezone.utc):
            logger.warning("Login failed: account locked", extra={"faculty_code": faculty_code})
            raise AccountLockedError()

        if not verify_password(password, faculty.password_hash):
            faculty.failed_login_attempts += 1
            if faculty.failed_login_attempts >= 5:
                faculty.locked_until = datetime.now(timezone.utc) + timedelta(minutes=15)
            await db.flush()
            logger.warning("Login failed: invalid password", extra={"faculty_code": faculty_code})
            raise InvalidCredentialsError()

        if not faculty.is_active:
            logger.warning("Login failed: account disabled", extra={"faculty_id": str(faculty.id)})
            raise AccountDisabledError()

        if faculty.failed_login_attempts > 0:
            faculty.failed_login_attempts = 0
            faculty.locked_until = None
            await db.flush()

        access_token = create_access_token(user_id=faculty.id, role="FACULTY", token_version=faculty.token_version)
        refresh_token = create_refresh_token(user_id=faculty.id, role="FACULTY", token_version=faculty.token_version)

        logger.info("Faculty login successful", extra={"faculty_id": str(faculty.id), "faculty_code": faculty_code})
        
        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(db=db, action_type="LOGIN", actor_id=faculty.id, actor_role="FACULTY")

        return FacultyLoginData(
            access_token=access_token,
            refresh_token=refresh_token,
            faculty=FacultyInfo.model_validate(faculty),
        )

    @staticmethod
    async def login_admin(db: AsyncSession, username: str, password: str) -> AdminLoginData:
        result = await db.execute(select(Admin).where(Admin.username == username))
        admin = result.scalar_one_or_none()

        if admin is None:
            logger.warning("Login failed: admin not found", extra={"username": username})
            raise InvalidCredentialsError()

        if admin.locked_until and admin.locked_until > datetime.now(timezone.utc):
            logger.warning("Login failed: account locked", extra={"username": username})
            raise AccountLockedError()

        if not verify_password(password, admin.password_hash):
            admin.failed_login_attempts += 1
            if admin.failed_login_attempts >= 5:
                admin.locked_until = datetime.now(timezone.utc) + timedelta(minutes=15)
            await db.flush()
            logger.warning("Login failed: invalid password", extra={"username": username})
            raise InvalidCredentialsError()

        if not admin.is_active:
            logger.warning("Login failed: admin account disabled", extra={"admin_id": str(admin.id)})
            raise AccountDisabledError()

        if admin.failed_login_attempts > 0:
            admin.failed_login_attempts = 0
            admin.locked_until = None
            await db.flush()

        access_token = create_access_token(user_id=admin.id, role="ADMIN", token_version=admin.token_version)
        refresh_token = create_refresh_token(user_id=admin.id, role="ADMIN", token_version=admin.token_version)

        logger.info("Admin login successful", extra={"admin_id": str(admin.id), "username": username})
        
        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(db=db, action_type="LOGIN", actor_id=admin.id, actor_role="ADMIN")

        return AdminLoginData(
            access_token=access_token,
            refresh_token=refresh_token,
            admin=AdminInfo.model_validate(admin),
        )

    @staticmethod
    async def get_current_user_data(db: AsyncSession, user_id: UUID, role: str) -> CurrentUserData:
        if role == "STUDENT":
            user = (await db.execute(select(Student).where(Student.id == user_id))).scalar_one_or_none()
            if user is None:
                raise UserNotFoundError()
            return CurrentUserData(id=user.id, identifier=user.prn, full_name=user.full_name, email=user.email, role="STUDENT", force_password_change=user.force_password_change)
        elif role == "FACULTY":
            user = (await db.execute(select(Faculty).where(Faculty.id == user_id))).scalar_one_or_none()
            if user is None:
                raise UserNotFoundError()
            return CurrentUserData(id=user.id, identifier=user.faculty_code, full_name=user.full_name, email=user.email, role="FACULTY", force_password_change=user.force_password_change)
        elif role == "ADMIN":
            user = (await db.execute(select(Admin).where(Admin.id == user_id))).scalar_one_or_none()
            if user is None:
                raise UserNotFoundError()
            return CurrentUserData(id=user.id, identifier=user.username, full_name=user.username, email=None, role="ADMIN", force_password_change=user.force_password_change)

        raise InvalidTokenError(message="Unknown role")

    @staticmethod
    async def update_current_user_profile(db: AsyncSession, user_id: UUID, role: str, email: str | None, phone_number: str | None):
        if role == "STUDENT":
            user = (await db.execute(select(Student).where(Student.id == user_id))).scalar_one_or_none()
        elif role == "FACULTY":
            user = (await db.execute(select(Faculty).where(Faculty.id == user_id))).scalar_one_or_none()
        elif role == "ADMIN":
            user = (await db.execute(select(Admin).where(Admin.id == user_id))).scalar_one_or_none()
        else:
            raise InvalidTokenError(message="Unknown role")

        if user is None:
            raise UserNotFoundError()
        
        if email is not None:
            user.email = email
            
        if phone_number is not None and role != "ADMIN":
            user.phone_number = phone_number
            
        await db.flush()
        
        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(
            db=db,
            action_type="UPDATE_PROFILE",
            actor_id=user_id,
            actor_role=role,
            details={"email": email, "phone_number": phone_number}
        )

    @staticmethod
    async def change_password(db: AsyncSession, user_id: UUID, role: str, current_password: str, new_password: str):
        if role == "STUDENT":
            user = (await db.execute(select(Student).where(Student.id == user_id))).scalar_one_or_none()
        elif role == "FACULTY":
            user = (await db.execute(select(Faculty).where(Faculty.id == user_id))).scalar_one_or_none()
        elif role == "ADMIN":
            user = (await db.execute(select(Admin).where(Admin.id == user_id))).scalar_one_or_none()
        else:
            raise InvalidTokenError(message="Unknown role")

        if user is None:
            raise UserNotFoundError()

        if not verify_password(current_password, user.password_hash):
            raise InvalidCredentialsError(message="Incorrect current password")

        if current_password == new_password:
            raise InvalidCredentialsError(message="New password cannot be the same as current password")

        user.password_hash = hash_password(new_password)
        user.force_password_change = False
        user.token_version += 1
        await db.flush()
        
        logger.info("User changed password", extra={"user_id": str(user_id), "role": role})

    @staticmethod
    async def request_password_reset(db: AsyncSession, identifier: str) -> bool:
        """
        In a real system, this generates a token and emails it.
        For APAS Phase P4, we will just return a mocked token for demonstration
        or generate an actual token but not send it via email (logged instead).
        """
        user = (await db.execute(select(Student).where(Student.email == identifier))).scalar_one_or_none()
        if not user:
            user = (await db.execute(select(Student).where(Student.prn == identifier))).scalar_one_or_none()
        
        if not user:
            # Silently return to prevent user enumeration
            return True

        # Generate a temporary token via JWT
        reset_token = create_access_token(user_id=user.id, role="STUDENT", token_version=user.token_version, extra_claims={"type": "password_reset"})
        
        # Log the token for staging/pilot purposes
        logger.info(f"Password reset requested for {identifier}. Token: {reset_token}")
        return True

    @staticmethod
    async def confirm_password_reset(db: AsyncSession, token: str, new_password: str):
        from jose import jwt, JWTError
        from app.core.config import get_settings
        settings = get_settings()
        
        try:
            payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
            if payload.get("type") != "password_reset":
                raise InvalidTokenError(message="Invalid token type")
            user_id_str = payload.get("sub")
            if not user_id_str:
                raise InvalidTokenError()
            
            user = (await db.execute(select(Student).where(Student.id == UUID(user_id_str)))).scalar_one_or_none()
            if not user:
                raise UserNotFoundError()
                
            token_version = payload.get("token_version")
            if token_version != user.token_version:
                raise InvalidTokenError(message="Token version mismatch or already used")
                
            from app.security.jwt_security import hash_password
            user.password_hash = hash_password(new_password)
            user.token_version += 1
            await db.flush()
            logger.info("Password reset confirmed", extra={"student_id": user_id_str})
        except JWTError:
            raise InvalidTokenError(message="Invalid or expired reset token")

    @staticmethod
    async def admin_force_reset(db: AsyncSession, user_id: UUID, role: str, new_password: str):
        from app.security.jwt_security import hash_password
        if role == "STUDENT":
            user = (await db.execute(select(Student).where(Student.id == user_id))).scalar_one_or_none()
        elif role == "FACULTY":
            user = (await db.execute(select(Faculty).where(Faculty.id == user_id))).scalar_one_or_none()
        elif role == "ADMIN":
            user = (await db.execute(select(Admin).where(Admin.id == user_id))).scalar_one_or_none()
        else:
            raise InvalidTokenError(message="Unknown role")
            
        if not user:
            raise UserNotFoundError()

        user.password_hash = hash_password(new_password)
        user.token_version += 1
        user.force_password_change = True
        await db.flush()
        logger.info(f"Admin forced password reset for {role}", extra={"user_id": str(user_id)})
