import uuid
from datetime import datetime
from typing import Optional, Dict, Any

from pydantic import BaseModel, ConfigDict, Field

class EarlyWarningAlertBase(BaseModel):
    alert_type: str = Field(..., description="DEFAULTER, CONSECUTIVE_ABSENCE, SHARP_DECLINE, CHRONIC_FRAUD")
    severity: str = Field(..., description="LOW, MEDIUM, HIGH, CRITICAL")
    details: Dict[str, Any] = Field(default_factory=dict)
    is_resolved: bool = False

class EarlyWarningAlertResponse(EarlyWarningAlertBase):
    id: uuid.UUID
    student_id: uuid.UUID
    resolved_at: Optional[datetime] = None
    resolved_by: Optional[uuid.UUID] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class AlertResolveRequest(BaseModel):
    admin_id: uuid.UUID

class AlertStatusUpdateRequest(BaseModel):
    status: str
    notes: Optional[str] = None
