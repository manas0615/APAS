
import re

with open('backend/app/services/analytics_service.py', 'r') as f:
    content = f.read()

content = content.replace('from datetime import datetime, timedelta, timezone', 'from datetime import datetime, timedelta, timezone, date')

content = re.sub(r'async def get_institutional_analytics\(db: AsyncSession\) -> InstitutionalAnalytics:', 'async def get_institutional_analytics(db: AsyncSession, start_date: Optional[date] = None, end_date: Optional[date] = None) -> InstitutionalAnalytics:', content)
content = re.sub(r'async def get_department_analytics\(db: AsyncSession\) -> DepartmentAnalyticsResponse:', 'async def get_department_analytics(db: AsyncSession, start_date: Optional[date] = None, end_date: Optional[date] = None) -> DepartmentAnalyticsResponse:', content)
content = re.sub(r'async def get_faculty_analytics\(db: AsyncSession, faculty_id: uuid\.UUID\) -> FacultyAnalytics:', 'async def get_faculty_analytics(db: AsyncSession, faculty_id: uuid.UUID, start_date: Optional[date] = None, end_date: Optional[date] = None) -> FacultyAnalytics:', content)
content = re.sub(r'async def get_faculty_student_stats\(cls, db: AsyncSession, faculty_id: uuid\.UUID, skip: int = 0, limit: int = 100\):', 'async def get_faculty_student_stats(cls, db: AsyncSession, faculty_id: uuid.UUID, skip: int = 0, limit: int = 100, start_date: Optional[date] = None, end_date: Optional[date] = None):', content)
content = re.sub(r'async def get_student_analytics\(db: AsyncSession, student_id: uuid\.UUID, current_user_id: uuid\.UUID = None, role: str = None\) -> StudentAnalyticsSummary:', 'async def get_student_analytics(db: AsyncSession, student_id: uuid.UUID, current_user_id: uuid.UUID = None, role: str = None, start_date: Optional[date] = None, end_date: Optional[date] = None) -> StudentAnalyticsSummary:', content)
content = re.sub(r'async def get_subject_analytics\(db: AsyncSession, role: str = None, faculty_id: uuid\.UUID = None\) -> SubjectAnalyticsResponse:', 'async def get_subject_analytics(db: AsyncSession, role: str = None, faculty_id: uuid.UUID = None, start_date: Optional[date] = None, end_date: Optional[date] = None) -> SubjectAnalyticsResponse:', content)
content = re.sub(r'async def get_classroom_analytics\(db: AsyncSession, role: str = None, faculty_id: uuid\.UUID = None\) -> ClassroomAnalyticsResponse:', 'async def get_classroom_analytics(db: AsyncSession, role: str = None, faculty_id: uuid.UUID = None, start_date: Optional[date] = None, end_date: Optional[date] = None) -> ClassroomAnalyticsResponse:', content)

with open('backend/app/services/analytics_service.py', 'w') as f:
    f.write(content)

