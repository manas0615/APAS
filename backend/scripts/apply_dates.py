
with open('backend/app/services/analytics_service.py', 'r') as f:
    content = f.read()

# For get_faculty_student_stats:
# Replace the stmt_att definition to append filters
old_stmt_att = '''        stmt_att = select(
            AttendanceRecord.student_id, AttendanceRecord.status, func.count(AttendanceRecord.id)
        ).join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id).where(
            AttendanceSession.faculty_id == faculty_id, AttendanceRecord.student_id.in_([s.id for s in students])
        ).group_by(AttendanceRecord.student_id, AttendanceRecord.status)'''

new_stmt_att = '''        stmt_att = select(
            AttendanceRecord.student_id, AttendanceRecord.status, func.count(AttendanceRecord.id)
        ).join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id).where(
            AttendanceSession.faculty_id == faculty_id, AttendanceRecord.student_id.in_([s.id for s in students])
        )
        if start_date:
            stmt_att = stmt_att.where(func.date(AttendanceSession.started_at) >= start_date)
        if end_date:
            stmt_att = stmt_att.where(func.date(AttendanceSession.started_at) <= end_date)
        stmt_att = stmt_att.group_by(AttendanceRecord.student_id, AttendanceRecord.status)'''

content = content.replace(old_stmt_att, new_stmt_att)


# For get_student_analytics:
# The overall query
old_stmt_att_status = '''    stmt_att_status = select(AttendanceRecord.status, func.count(AttendanceRecord.id)).where(AttendanceRecord.student_id == student_id).group_by(AttendanceRecord.status)'''

new_stmt_att_status = '''    stmt_att_status = select(AttendanceRecord.status, func.count(AttendanceRecord.id)).join(AttendanceSession, AttendanceRecord.session_id == AttendanceSession.id).where(AttendanceRecord.student_id == student_id)
    if start_date:
        stmt_att_status = stmt_att_status.where(func.date(AttendanceSession.started_at) >= start_date)
    if end_date:
        stmt_att_status = stmt_att_status.where(func.date(AttendanceSession.started_at) <= end_date)
    stmt_att_status = stmt_att_status.group_by(AttendanceRecord.status)'''

content = content.replace(old_stmt_att_status, new_stmt_att_status)


with open('backend/app/services/analytics_service.py', 'w') as f:
    f.write(content)

