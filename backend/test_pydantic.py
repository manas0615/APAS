import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.schemas.attendance import StartSessionRequest
from uuid import uuid4

payload = {
    "subject_name": "Test",
    "class_id": str(uuid4()),
    "department_id": str(uuid4()),
    "classroom": "10",
    "semester": 6,
    "division": "None"
}

req = StartSessionRequest(**payload)
print("Parsed Request:", req.model_dump())
