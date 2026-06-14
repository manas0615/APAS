
with open('backend/app/services/analytics_service.py', 'r') as f:
    content = f.read()

old_tot = '''    if student.class_id:
        stmt_tot = select(func.count(AttendanceSession.id)).where(AttendanceSession.class_id == student.class_id)
        tot_sessions = await db.scalar(stmt_tot) or 0'''

new_tot = '''    if student.class_id:
        stmt_tot = select(func.count(AttendanceSession.id)).where(AttendanceSession.class_id == student.class_id)
        if start_date:
            stmt_tot = stmt_tot.where(func.date(AttendanceSession.started_at) >= start_date)
        if end_date:
            stmt_tot = stmt_tot.where(func.date(AttendanceSession.started_at) <= end_date)
        tot_sessions = await db.scalar(stmt_tot) or 0'''

content = content.replace(old_tot, new_tot)

with open('backend/app/services/analytics_service.py', 'w') as f:
    f.write(content)

