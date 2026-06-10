"""
APAS Backend — Authentication Service Layer

Encapsulates all authentication business logic:
  - Student login (credential + device validation)
  - Faculty login (credential validation)
  - Admin login (credential validation)
  - Token refresh
  - Current user resolution
  - Device binding (register on first login, validate on subsequent logins)

This service is called by the auth routes and depends on the database session.
"""

from datetime import datetime, timezone
from uuid import UUID

from jose import JWTError
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    AccountDisabledError,
    DeviceMismatchError,
    InvalidCredentialsError,
    InvalidTokenError,
    TokenExpiredError,
    UserNotFoundError,
)
from app.core.logging import get_logger
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_access_token,
    decode_refresh_token,
    verify_password,
)
from app.models.admin import Admin
from app.models.device import DeviceRegistry
from app.models.faculty import Faculty
from app.models.student import Student
from app.schemas.auth import (
    AdminInfo,
    AdminLoginData,
    CurrentUserData,
    FacultyInfo,
    FacultyLoginData,
    RefreshData,
    StudentInfo,
    StudentLoginData,
)

logger = get_logger("apas.services.auth")


class AuthService:
    """Stateless authentication service — requires an AsyncSession per call."""

    # ── Student Login ──────────────────────────────────

    @staticmethod
    async def login_student(
        db: AsyncSession,
        prn: str,
        password: str,
        device_uuid: str,
        platform: str = "android",
    ) -> StudentLoginData:
        """
        Authenticate a student by PRN + password, then validate/register device.

        Flow:
          1. Look up student by PRN
          2. Verify password (bcrypt, constant-time)
          3. Check account is active
          4. Validate or register device
          5. Generate JWT access + refresh tokens
          6. Return login payload

        Raises:
            InvalidCredentialsError: wrong PRN or password
            AccountDisabledError: is_active == False
            DeviceMismatchError: device UUID mismatch
        """
        # 1. Lookup student
        result = await db.execute(
            select(Student).where(Student.prn == prn)
        )
        student = result.scalar_one_or_none()

        if student is None:
            logger.warning("Login failed: student not found", extra={"prn": prn})
            raise InvalidCredentialsError()

        # 2. Verify password
        if not verify_password(password, student.password_hash):
            logger.warning(
                "Login failed: invalid password",
                extra={"prn": prn, "student_id": str(student.id)},
            )
            raise InvalidCredentialsError()

        # 3. Check active
        if not student.is_active:
            logger.warning(
                "Login failed: account disabled",
                extra={"student_id": str(student.id)},
            )
            raise AccountDisabledError()

        # 4. Device validation/registration
        await AuthService._validate_or_register_device(
            db=db,
            student_id=student.id,
            device_uuid=device_uuid,
            platform=platform,
        )

        # 5. Generate tokens
        access_token = create_access_token(
            user_id=student.id, role="STUDENT"
        )
        refresh_token = create_refresh_token(
            user_id=student.id, role="STUDENT"
        )

        logger.info(
            "Student login successful",
            extra={"student_id": str(student.id), "prn": prn},
        )
        
        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(
            db=db,
            action_type="LOGIN",
            actor_id=student.id,
            actor_role="STUDENT",
            details={"platform": platform, "device_uuid_hash": device_uuid[:8] + "..."}
        )

        # 6. Return response data
        return StudentLoginData(
            access_token=access_token,
            refresh_token=refresh_token,
            student=StudentInfo.model_validate(student),
        )

    # ── Faculty Login ──────────────────────────────────

    @staticmethod
    async def login_faculty(
        db: AsyncSession,
        faculty_code: str,
        password: str,
    ) -> FacultyLoginData:
        """
        Authenticate faculty by faculty_code + password.

        Flow:
          1. Look up faculty by code
          2. Verify password
          3. Check account is active
          4. Generate JWT tokens
          5. Return login payload

        Raises:
            InvalidCredentialsError: wrong code or password
            AccountDisabledError: is_active == False
        """
        result = await db.execute(
            select(Faculty).where(Faculty.faculty_code == faculty_code)
        )
        faculty = result.scalar_one_or_none()

        if faculty is None:
            logger.warning(
                "Login failed: faculty not found",
                extra={"faculty_code": faculty_code},
            )
            raise InvalidCredentialsError()

        if not verify_password(password, faculty.password_hash):
            logger.warning(
                "Login failed: invalid password",
                extra={"faculty_code": faculty_code},
            )
            raise InvalidCredentialsError()

        if not faculty.is_active:
            logger.warning(
                "Login failed: account disabled",
                extra={"faculty_id": str(faculty.id)},
            )
            raise AccountDisabledError()

        access_token = create_access_token(
            user_id=faculty.id, role="FACULTY"
        )
        refresh_token = create_refresh_token(
            user_id=faculty.id, role="FACULTY"
        )

        logger.info(
            "Faculty login successful",
            extra={"faculty_id": str(faculty.id), "faculty_code": faculty_code},
        )
        
        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(
            db=db,
            action_type="LOGIN",
            actor_id=faculty.id,
            actor_role="FACULTY"
        )

        return FacultyLoginData(
            access_token=access_token,
            refresh_token=refresh_token,
            faculty=FacultyInfo.model_validate(faculty),
        )

    # ── Admin Login ────────────────────────────────────

    @staticmethod
    async def login_admin(
        db: AsyncSession,
        username: str,
        password: str,
    ) -> AdminLoginData:
        """
        Authenticate admin by username + password.

        Flow:
          1. Look up admin by username
          2. Verify password (bcrypt, constant-time)
          3. Check account is active
          4. Generate JWT access + refresh tokens with ADMIN role
          5. Return login payload

        Raises:
            InvalidCredentialsError: wrong username or password
            AccountDisabledError: is_active == False
        """
        result = await db.execute(
            select(Admin).where(Admin.username == username)
        )
        admin = result.scalar_one_or_none()

        if admin is None:
            logger.warning(
                "Login failed: admin not found",
                extra={"username": username},
            )
            raise InvalidCredentialsError()

        if not verify_password(password, admin.password_hash):
            logger.warning(
                "Login failed: invalid password",
                extra={"username": username},
            )
            raise InvalidCredentialsError()

        if not admin.is_active:
            logger.warning(
                "Login failed: admin account disabled",
                extra={"admin_id": str(admin.id)},
            )
            raise AccountDisabledError()

        access_token = create_access_token(
            user_id=admin.id, role="ADMIN"
        )
        refresh_token = create_refresh_token(
            user_id=admin.id, role="ADMIN"
        )

        logger.info(
            "Admin login successful",
            extra={"admin_id": str(admin.id), "username": username},
        )
        
        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(
            db=db,
            action_type="LOGIN",
            actor_id=admin.id,
            actor_role="ADMIN"
        )

        return AdminLoginData(
            access_token=access_token,
            refresh_token=refresh_token,
            admin=AdminInfo.model_validate(admin),
        )

    # ── Token Refresh ──────────────────────────────────

    @staticmethod
    async def refresh_access_token(
        db: AsyncSession,
        refresh_token_str: str,
    ) -> RefreshData:
        """
        Validate a refresh token and issue a new access token.

        The refresh token itself is NOT rotated in the MVP (per auth_module.md §20.3).

        Raises:
            TokenExpiredError: refresh token expired
            InvalidTokenError: malformed or invalid refresh token
            UserNotFoundError: user referenced by token no longer exists
        """
        try:
            payload = decode_refresh_token(refresh_token_str)
        except JWTError as e:
            error_msg = str(e).lower()
            if "expired" in error_msg:
                raise TokenExpiredError(message="Refresh token has expired")
            raise InvalidTokenError(message="Invalid refresh token")

        user_id = payload.get("sub")
        role = payload.get("role")

        if not user_id or not role:
            raise InvalidTokenError()

        # Verify user still exists and is active
        if role == "STUDENT":
            result = await db.execute(
                select(Student).where(Student.id == UUID(user_id))
            )
            user = result.scalar_one_or_none()
        elif role == "FACULTY":
            result = await db.execute(
                select(Faculty).where(Faculty.id == UUID(user_id))
            )
            user = result.scalar_one_or_none()
        elif role == "ADMIN":
            result = await db.execute(
                select(Admin).where(Admin.id == UUID(user_id))
            )
            user = result.scalar_one_or_none()
        else:
            raise InvalidTokenError(message="Unknown role in token")

        if user is None:
            raise UserNotFoundError()

        if not user.is_active:
            raise AccountDisabledError()

        # Issue new access token
        new_access_token = create_access_token(
            user_id=UUID(user_id), role=role
        )

        logger.info(
            "Token refreshed",
            extra={"user_id": user_id, "role": role},
        )

        return RefreshData(access_token=new_access_token)

    # ── Get Current User ───────────────────────────────

    @staticmethod
    async def get_current_user_data(
        db: AsyncSession,
        user_id: UUID,
        role: str,
    ) -> CurrentUserData:
        """
        Resolve the current authenticated user from token claims.

        Returns:
            CurrentUserData with id, identifier, full_name, email, role.

        Raises:
            UserNotFoundError: user no longer exists
        """
        if role == "STUDENT":
            result = await db.execute(
                select(Student).where(Student.id == user_id)
            )
            user = result.scalar_one_or_none()
            if user is None:
                raise UserNotFoundError()
            return CurrentUserData(
                id=user.id,
                identifier=user.prn,
                full_name=user.full_name,
                email=user.email,
                role="STUDENT",
            )

        elif role == "FACULTY":
            result = await db.execute(
                select(Faculty).where(Faculty.id == user_id)
            )
            user = result.scalar_one_or_none()
            if user is None:
                raise UserNotFoundError()
            return CurrentUserData(
                id=user.id,
                identifier=user.faculty_code,
                full_name=user.full_name,
                email=user.email,
                role="FACULTY",
            )

        elif role == "ADMIN":
            result = await db.execute(
                select(Admin).where(Admin.id == user_id)
            )
            user = result.scalar_one_or_none()
            if user is None:
                raise UserNotFoundError()
            return CurrentUserData(
                id=user.id,
                identifier=user.username,
                full_name=user.username,
                email=None,
                role="ADMIN",
            )

        raise InvalidTokenError(message="Unknown role")

    # ── Device Binding (private) ───────────────────────

    @staticmethod
    async def _validate_or_register_device(
        db: AsyncSession,
        student_id: UUID,
        device_uuid: str,
        platform: str,
    ) -> None:
        """
        Device binding logic:
          - If no active device exists → register this device (first login)
          - If active device exists and matches → update last_used_at
          - If active device exists but mismatches → reject with DEVICE_MISMATCH

        This implements the auth_module.md §10.3 / §10.4 flows.
        """
        # Find existing active device for this student
        result = await db.execute(
            select(DeviceRegistry).where(
                DeviceRegistry.student_id == student_id,
                DeviceRegistry.is_active == True,  # noqa: E712
            )
        )
        active_device = result.scalar_one_or_none()

        if active_device is None:
            # First login — register device
            new_device = DeviceRegistry(
                student_id=student_id,
                device_uuid=device_uuid,
                platform=platform,
                is_active=True,
            )
            db.add(new_device)
            await db.flush()

            logger.info(
                "Device registered (first login)",
                extra={
                    "student_id": str(student_id),
                    "platform": platform,
                },
            )
            return

        # Existing device — validate UUID match
        if active_device.device_uuid != device_uuid:
            logger.warning(
                "Device mismatch detected",
                extra={
                    "student_id": str(student_id),
                    "expected_device": active_device.device_uuid[:8] + "...",
                    "received_device": device_uuid[:8] + "...",
                },
            )
            
            from app.core.config import get_settings
            settings = get_settings()
            
            if settings.DEBUG_ALLOW_DEVICE_MISMATCH:
                logger.warning(
                    "Bypassing DEVICE_MISMATCH rejection in auth login due to DEBUG_ALLOW_DEVICE_MISMATCH setting.",
                    extra={"student_id": str(student_id)}
                )
            else:
                raise DeviceMismatchError()

        # Device matches — update last_used_at
        active_device.last_used_at = datetime.now(timezone.utc)
        await db.flush()
