"""
APAS Backend — Export Service

Handles backend generation of CSV exports for institutional reporting.
"""

import csv
import io
from uuid import UUID
from datetime import datetime, timezone, date
from typing import List, Dict, Any, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.services.analytics_service import AnalyticsService
from app.services.attendance_service import AttendanceService

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle


class ExportService:

    @staticmethod
    async def generate_faculty_students_csv(db: AsyncSession, faculty_id: UUID, start_date: Optional[date] = None, end_date: Optional[date] = None) -> str:
        """
        Generate a CSV string of aggregated student attendance for a faculty.
        """
        # We fetch all students without pagination for the export
        # Limit to 10000 for safety, assuming a faculty won't have more than 10k students.
        data, _ = await AnalyticsService.get_faculty_student_stats(db, faculty_id, skip=0, limit=10000, start_date=start_date, end_date=end_date)

        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(
            db=db,
            action_type="EXPORT_CSV",
            actor_id=faculty_id,
            actor_role="FACULTY",
            entity_type="Analytics",
            details={"export_type": "faculty_students"}
        )

        output = io.StringIO()
        writer = csv.writer(output)

        # Header
        writer.writerow([
            "Roll No",
            "PRN",
            "Student Name",
            "Expected Sessions",
            "Present",
            "Late",
            "Absent",
            "Attendance %"
        ])

        for row in data:
            writer.writerow([
                row.get("roll_number", ""),
                row["prn"],
                row["full_name"],
                row["expected_sessions"],
                row["present_sessions"],
                row["late_sessions"],
                row["absent_sessions"],
                f'{row["attendance_percentage"]}%'
            ])

        return output.getvalue()

    @staticmethod
    async def generate_session_attendance_csv(db: AsyncSession, session_id: UUID, faculty_id: UUID) -> str:
        """
        Generate a CSV string for a specific live session's attendance.
        """
        data = await AttendanceService.get_live_session_stats(db, session_id, faculty_id)

        from app.services.governance_service import GovernanceService
        await GovernanceService.log_audit(
            db=db,
            action_type="EXPORT_CSV",
            actor_id=faculty_id,
            actor_role="FACULTY",
            entity_type="AttendanceSession",
            entity_id=str(session_id),
            details={"export_type": "session_attendance"}
        )

        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow([
            "Roll No",
            "PRN",
            "Student Name",
            "Status",
            "Marked At"
        ])

        for record in data.get("students", []):
            writer.writerow([
                record.get("roll_number", ""),
                record.get("prn"),
                record.get("student_name"),
                record.get("status"),
                record.get("marked_at").isoformat() if record.get("marked_at") else "N/A"
            ])

        return output.getvalue()

    @staticmethod
    def generate_session_csv_report(
        report: Dict[str, Any],
        present_students: List[Dict[str, Any]],
        absent_students: List[Dict[str, Any]],
        fraud_logs: List[Dict[str, Any]]
    ) -> str:
        output = io.StringIO()
        writer = csv.writer(output)

        # 1. Metadata
        writer.writerow(["INSTITUTIONAL ATTENDANCE REPORT"])
        writer.writerow([])
        writer.writerow(["Subject", report.get("subject", "N/A")])
        writer.writerow(["Faculty", report.get("faculty_name", "N/A")])
        writer.writerow(["Department", report.get("department_name") or "Not Assigned"])
        writer.writerow(["Academic Year", report.get("academic_year") or "Not Assigned"])
        writer.writerow(["Semester", report.get("semester") or "Not Assigned"])
        writer.writerow(["Division", report.get("division") or "None"])
        writer.writerow(["Classroom", report.get("classroom", "N/A")])
        writer.writerow(["Session Date", report.get("started_at").strftime("%Y-%m-%d") if report.get("started_at") else "N/A"])
        
        started = report.get("started_at")
        ended = report.get("ended_at")
        writer.writerow(["Start Time", started.strftime("%H:%M:%S") if started else "N/A"])
        writer.writerow(["End Time", ended.strftime("%H:%M:%S") if ended else "N/A"])
        writer.writerow(["Duration (mins)", report.get("duration_minutes", "N/A")])
        writer.writerow([])
        
        # 2. Summary Stats
        writer.writerow(["Total Expected", report.get("expected_count", 0)])
        writer.writerow(["Present", report.get("present_count", 0)])
        writer.writerow(["Late", report.get("late_count", 0)])
        writer.writerow(["Absent", report.get("absent_count", 0)])
        writer.writerow(["Fraud Attempts", report.get("fraud_attempts", 0)])
        writer.writerow(["Attendance %", f"{report.get('attendance_percentage', 0.0):.1f}%"])
        writer.writerow([])



        # 3. Present Roster
        writer.writerow(["PRESENT ROSTER"])
        writer.writerow(["Roll No", "PRN", "Student Name", "Status", "Method", "Timestamp"])
        for p in present_students:
            marked_at_str = p.get('marked_at').strftime("%Y-%m-%d %H:%M:%S") if p.get('marked_at') else "N/A"
            writer.writerow([
                p.get("roll_number", ""),
                p.get("prn", ""),
                p.get("student_name", ""),
                p.get("status", ""),
                p.get("method", ""),
                marked_at_str
            ])
        writer.writerow([])

        # 4. Absent Roster
        writer.writerow(["ABSENT ROSTER"])
        writer.writerow(["Roll No", "PRN", "Student Name"])
        for a in absent_students:
            writer.writerow([
                a.get("roll_number", ""),
                a.get("prn", ""),
                a.get("student_name", "")
            ])
        writer.writerow([])

        # 5. Fraud Logs
        if fraud_logs:
            writer.writerow(["FRAUD ATTEMPTS"])
            writer.writerow(["Roll No", "PRN", "Student Name", "Fraud Type", "Severity", "Timestamp", "Device Identifier"])
            for f in fraud_logs:
                logged_at_str = f.get('logged_at').strftime("%Y-%m-%d %H:%M:%S") if f.get('logged_at') else "N/A"
                writer.writerow([
                    f.get("roll_number", ""),
                    f.get("prn", "Unknown"),
                    f.get("student_name", "Unknown"),
                    f.get("fraud_type", ""),
                    f.get("severity", ""),
                    logged_at_str,
                    f.get("device_identifier", "")
                ])

        return output.getvalue()

    @staticmethod
    def generate_session_pdf_report(
        report: Dict[str, Any],
        present_students: List[Dict[str, Any]],
        absent_students: List[Dict[str, Any]],
        fraud_logs: List[Dict[str, Any]]
    ) -> bytes:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
        
        styles = getSampleStyleSheet()
        title_style = styles['Title']
        title_style.fontSize = 18
        
        subtitle_style = ParagraphStyle(
            'Subtitle',
            parent=styles['Normal'],
            fontSize=10,
            textColor=colors.gray,
            spaceAfter=20,
            alignment=1
        )
        
        heading_style = styles['Heading2']
        heading_style.spaceBefore = 15
        heading_style.spaceAfter = 5
        
        elements = []

        # 1. Header
        elements.append(Paragraph("<b>OFFICIAL INSTITUTIONAL REPORT</b>", title_style))
        elements.append(Paragraph(f"Generated on: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')} UTC", subtitle_style))
        
        # 2. Metadata Table
        started = report.get("started_at")
        ended = report.get("ended_at")
        
        meta_data = [
            ["Subject:", report.get("subject", "N/A"), "Date:", started.strftime("%Y-%m-%d") if started else "N/A"],
            ["Faculty:", report.get("faculty_name", "N/A"), "Time:", f"{started.strftime('%H:%M') if started else ''} - {ended.strftime('%H:%M') if ended else ''}"],
            ["Department:", report.get("department_name") or "Not Assigned", "Duration:", f"{report.get('duration_minutes', 0)} mins"],
            ["Academic Year:", report.get("academic_year") or "Not Assigned", "Classroom:", report.get("classroom", "N/A")],
            ["Semester:", report.get("semester") or "Not Assigned", "Division:", report.get("division") or "None"]
        ]
        
        meta_table = Table(meta_data, colWidths=[80, 200, 60, 150])
        meta_table.setStyle(TableStyle([
            ('FONTNAME', (0,0), (-1,-1), 'Helvetica'),
            ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
            ('FONTNAME', (2,0), (2,-1), 'Helvetica-Bold'),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 6),
            ('TEXTCOLOR', (0,0), (-1,-1), colors.darkslategray),
        ]))
        elements.append(meta_table)
        elements.append(Spacer(1, 10))

        # 3. Summary Grid
        expected = report.get("expected_count", 0)
        summary_data = [
            ["Total Expected", "Present", "Late", "Absent", "Attendance %", "Fraud Flags"],
            [
                str(expected),
                str(report.get("present_count", 0)),
                str(report.get("late_count", 0)),
                str(report.get("absent_count", 0)),
                f"{report.get('attendance_percentage', 0.0):.1f}%",
                str(report.get("fraud_attempts", 0))
            ]
        ]
        
        summary_table = Table(summary_data, colWidths=[90, 80, 80, 80, 90, 90])
        summary_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#F2F2F7')),
            ('TEXTCOLOR', (0,0), (-1,0), colors.black),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('FONTSIZE', (0,0), (-1,-1), 10),
            ('BOTTOMPADDING', (0,0), (-1,0), 8),
            ('TOPPADDING', (0,0), (-1,0), 8),
            ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ]))
        elements.append(summary_table)
        elements.append(Spacer(1, 15))



        # 4. Present Roster
        elements.append(Paragraph("Present Roster", heading_style))
        if present_students:
            p_data = [["Roll No", "PRN", "Student Name", "Status", "Method", "Timestamp"]]
            for p in present_students:
                marked_at_str = p.get('marked_at').strftime("%H:%M:%S") if p.get('marked_at') else "N/A"
                p_data.append([
                    p.get("roll_number", ""),
                    p.get("prn", ""),
                    p.get("student_name", ""),
                    p.get("status", ""),
                    p.get("method", ""),
                    marked_at_str
                ])
            p_table = Table(p_data, colWidths=[50, 70, 160, 60, 80, 80])
            p_table.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E5E5EA')),
                ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                ('FONTSIZE', (0,0), (-1,-1), 9),
                ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
                ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ]))
            elements.append(p_table)
        else:
            elements.append(Paragraph("No students marked present.", styles['Normal']))
            
        elements.append(Spacer(1, 15))

        # 5. Absent Roster
        elements.append(Paragraph("Absent Roster", heading_style))
        if absent_students:
            a_data = [["Roll No", "PRN", "Student Name"]]
            for a in absent_students:
                a_data.append([
                    a.get("roll_number", ""),
                    a.get("prn", ""),
                    a.get("student_name", "")
                ])
            a_table = Table(a_data, colWidths=[60, 100, 390])
            a_table.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E5E5EA')),
                ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                ('FONTSIZE', (0,0), (-1,-1), 9),
                ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
            ]))
            elements.append(a_table)
        else:
            elements.append(Paragraph("No students absent.", styles['Normal']))

        elements.append(Spacer(1, 15))

        # 6. Fraud Logs
        if fraud_logs:
            elements.append(Paragraph("Fraud Attempts", heading_style))
            f_data = [["Roll No", "PRN", "Student Name", "Fraud Type", "Severity", "Timestamp"]]
            for f in fraud_logs:
                logged_at_str = f.get('logged_at').strftime("%H:%M:%S") if f.get('logged_at') else "N/A"
                f_data.append([
                    f.get("roll_number", ""),
                    f.get("prn", "Unknown"),
                    f.get("student_name", "Unknown"),
                    f.get("fraud_type", ""),
                    f.get("severity", ""),
                    logged_at_str
                ])
            f_table = Table(f_data, colWidths=[50, 70, 150, 110, 60, 70])
            f_table.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#FFCCCC')),
                ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                ('FONTSIZE', (0,0), (-1,-1), 9),
                ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
            ]))
            elements.append(f_table)

        doc.build(elements)
        return buffer.getvalue()
