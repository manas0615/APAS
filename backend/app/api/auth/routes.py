"""
APAS Backend — Authentication API Routes

Endpoints:
  POST /auth/student/login    — Student login with device binding
  POST /auth/faculty/login    — Faculty login
  POST /auth/admin/login      — Admin login
  POST /auth/refresh           — Refresh access token
  POST /auth/logout            — Logout (client-side token discard)
  GET  /auth/me                — Get current authenticated user info
"""

from typing import Tuple
from uuid import UUID

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.rate_limit import limiter

from app.api.auth.dependencies import get_current_user
from app.db.session import get_db
from app.schemas.auth import (
    AdminLoginRequest,
    AdminLoginResponse,
    ChangePasswordRequest,
    UpdateProfileRequest,
    FacultyLoginRequest,
    FacultyLoginResponse,
    MeResponse,
    RefreshResponse,
    RefreshTokenRequest,
    LogoutRequest,
    StudentLoginRequest,
    StudentLoginResponse,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


# ── POST /auth/student/login ──────────────────────────

@router.post(
    "/student/login",
    response_model=StudentLoginResponse,
    summary="Student Login",
    description="Authenticate a student by PRN + password with device binding.",
)
@limiter.limit("5/minute")
async def student_login(
    request: Request,
    body: StudentLoginRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Student login flow:
      1. Validate PRN + password
      2. Check account active
      3. Register device (first login) or validate device UUID
      4. Return JWT access + refresh tokens
    """
    data = await AuthService.login_student(
        db=db,
        prn=body.prn,
        password=body.password,
        device_uuid=body.device_uuid,
        platform=body.platform,
    )
    return StudentLoginResponse(data=data)


# ── POST /auth/faculty/login ──────────────────────────

@router.post(
    "/faculty/login",
    response_model=FacultyLoginResponse,
    summary="Faculty Login",
    description="Authenticate faculty by faculty code + password.",
)
@limiter.limit("5/minute")
async def faculty_login(
    request: Request,
    body: FacultyLoginRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Faculty login flow:
      1. Validate faculty_code + password
      2. Check account active
      3. Return JWT access + refresh tokens
    """
    data = await AuthService.login_faculty(
        db=db,
        faculty_code=body.faculty_code,
        password=body.password,
    )
    return FacultyLoginResponse(data=data)


# ── POST /auth/admin/login ──────────────────────────

@router.post(
    "/admin/login",
    response_model=AdminLoginResponse,
    summary="Admin Login",
    description="Authenticate an admin by username + password.",
)
@limiter.limit("5/minute")
async def admin_login(
    request: Request,
    body: AdminLoginRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Admin login flow:
      1. Validate username + password
      2. Check account active
      3. Return JWT access + refresh tokens with ADMIN role
    """
    data = await AuthService.login_admin(
        db=db,
        username=body.username,
        password=body.password,
    )
    return AdminLoginResponse(data=data)


# ── POST /auth/refresh ────────────────────────────────

@router.post(
    "/refresh",
    response_model=RefreshResponse,
    summary="Refresh Access Token",
    description="Exchange a valid refresh token for a new access token.",
)
@limiter.limit("10/minute")
async def refresh_token(
    request: Request,
    body: RefreshTokenRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Token refresh flow:
      1. Validate refresh token signature + expiry
      2. Verify user still exists and is active
      3. Issue new access token
    """
    data = await AuthService.refresh_access_token(
        db=db,
        refresh_token_str=body.refresh_token,
    )
    return RefreshResponse(data=data)


# ── POST /auth/logout ─────────────────────────────────

from fastapi.security import HTTPAuthorizationCredentials
from app.api.auth.dependencies import bearer_scheme
from app.core.security import decode_access_token
from app.models.token_blocklist import TokenBlocklist
from datetime import datetime, timezone
from jose import JWTError
from app.core.security import decode_refresh_token

@router.post(
    "/logout",
    summary="Logout",
    description="Logout the current user and revoke the access token.",
)
async def logout(
    request: Request,
    body: LogoutRequest,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
):
    if credentials:
        try:
            payload = decode_access_token(credentials.credentials)
            jti = payload.get("jti")
            exp = payload.get("exp")
            user_id = payload.get("sub")
            role = payload.get("role", "UNKNOWN")
            if jti and exp:
                expires_at = datetime.fromtimestamp(exp, tz=timezone.utc)
                block = TokenBlocklist(jti=jti, expires_at=expires_at)
                db.add(block)
                
                # Log the logout audit
                if user_id:
                    from app.services.governance_service import GovernanceService
                    import uuid
                    try:
                        actor_id = uuid.UUID(user_id)
                        await GovernanceService.log_audit(db=db, action_type="LOGOUT", actor_id=actor_id, actor_role=role)
                    except ValueError:
                        pass
        except JWTError:
            pass

    if body.refresh_token:
        try:
            payload = decode_refresh_token(body.refresh_token)
            jti = payload.get("jti")
            exp = payload.get("exp")
            if jti and exp:
                expires_at = datetime.fromtimestamp(exp, tz=timezone.utc)
                block = TokenBlocklist(jti=jti, expires_at=expires_at)
                db.add(block)
        except JWTError:
            pass

    await db.commit()

    return {
        "success": True,
        "message": "Logged out successfully",
    }


# ── GET /auth/me ──────────────────────────────────────

@router.get(
    "/me",
    response_model=MeResponse,
    summary="Current User",
    description="Get the profile of the currently authenticated user.",
)
async def get_me(
    current_user: Tuple[UUID, str] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns the authenticated user's profile based on JWT claims.
    Works for STUDENT, FACULTY, and ADMIN roles.
    """
    user_id, role = current_user
    data = await AuthService.get_current_user_data(
        db=db, user_id=user_id, role=role
    )
    return MeResponse(data=data)

# ── PUT /auth/me ──────────────────────────────────────

@router.put(
    "/me",
    summary="Update Profile",
    description="Update the current user's profile.",
)
async def update_me(
    body: UpdateProfileRequest,
    current_user: Tuple[UUID, str] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id, role = current_user
    await AuthService.update_current_user_profile(
        db=db, user_id=user_id, role=role, email=body.email, phone_number=body.phone_number
    )
    return {"success": True, "message": "Profile updated successfully"}

# ── POST /auth/change-password ─────────────────────────

@router.post(
    "/change-password",
    summary="Change Password",
    description="Change the current user's password.",
)
async def change_password(
    body: ChangePasswordRequest,
    current_user: Tuple[UUID, str] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    user_id, role = current_user
    from app.services.auth.password_service import PasswordService
    from app.core.exceptions import InvalidCredentialsError
    try:
        await PasswordService.change_password(
            db=db, user_id=user_id, role=role, current_password=body.current_password, new_password=body.new_password
        )
        await db.commit()
        return {"success": True, "message": "Password changed successfully"}
    except InvalidCredentialsError as e:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=e.message)

# ── POST /auth/forgot-password ─────────────────────────

from app.schemas.auth import PasswordResetRequest, PasswordResetConfirm

@router.post(
    "/forgot-password",
    summary="Forgot Password",
    description="Request a password reset link.",
)
@limiter.limit("5/minute")
async def forgot_password(
    request: Request,
    body: PasswordResetRequest,
    db: AsyncSession = Depends(get_db),
):
    from app.services.auth.password_service import PasswordService
    await PasswordService.request_password_reset(db=db, identifier=body.identifier)
    return {"success": True, "message": "If an account exists, a reset link has been sent."}

# ── POST /auth/reset-password ──────────────────────────

@router.post(
    "/reset-password",
    summary="Reset Password",
    description="Confirm password reset using token.",
)
@limiter.limit("5/minute")
async def reset_password(
    request: Request,
    body: PasswordResetConfirm,
    db: AsyncSession = Depends(get_db),
):
    from app.services.auth.password_service import PasswordService
    from app.core.exceptions import InvalidTokenError, UserNotFoundError
    from fastapi import HTTPException, status
    try:
        await PasswordService.confirm_password_reset(db=db, token=body.token, new_password=body.new_password)
        return {"success": True, "message": "Password has been reset successfully."}
    except (InvalidTokenError, UserNotFoundError) as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=e.message)
