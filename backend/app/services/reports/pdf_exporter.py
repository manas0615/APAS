import io
from typing import Any
from datetime import datetime, timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

def generate_faculty_pdf_report(report_data: Any, faculty_name: str, department: str, period: str) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
    styles = getSampleStyleSheet()
    title_style = styles['Title']
    title_style.fontSize = 18
    
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=10, textColor=colors.gray, spaceAfter=20, alignment=1)
    heading_style = styles['Heading2']
    heading_style.spaceBefore = 15
    heading_style.spaceAfter = 5
    
    elements = []

    # 1. Cover / Metadata
    elements.append(Paragraph("<b>APAS Faculty Attendance Report</b>", title_style))
    elements.append(Paragraph(f"Generated At: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')} UTC", subtitle_style))
    
    meta_data = [
        ["Faculty Name:", faculty_name, "Period:", period],
        ["Department:", department, "", ""]
    ]
    meta_table = Table(meta_data, colWidths=[100, 180, 70, 150])
    meta_table.setStyle(TableStyle([
        ('FONTNAME', (0,0), (-1,-1), 'Helvetica-Bold'),
        ('FONTNAME', (1,0), (1,-1), 'Helvetica'),
        ('FONTNAME', (3,0), (3,-1), 'Helvetica'),
        ('TEXTCOLOR', (0,0), (-1,-1), colors.darkslategray),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 15))

    # 2. Report Summary
    elements.append(Paragraph("Report Summary", heading_style))
    s = report_data.summary
    summary_data = [
        ["Total Sessions", "Expected", "Present", "Late", "Absent", "Attendance %"],
        [str(s.total_sessions), str(s.expected_attendance), str(s.present), str(s.late), str(s.absent), f"{s.attendance_percentage}%"]
    ]
    summary_table = Table(summary_data, colWidths=[90, 80, 70, 70, 70, 90])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#F2F2F7')),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 15))

    # 3. Trend
    elements.append(Paragraph("Attendance Trend", heading_style))
    if report_data.trend:
        t_data = [["Date", "Present", "Late", "Absent", "Percentage"]]
        for t in report_data.trend:
            t_data.append([t.date, str(t.present), str(t.late), str(t.absent), f"{t.attendance_percentage}%"])
        t_table = Table(t_data, colWidths=[100, 80, 80, 80, 100])
        t_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E5E5EA')),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ]))
        elements.append(t_table)
    else:
        elements.append(Paragraph("No trend data available.", styles['Normal']))
    elements.append(Spacer(1, 15))

    # 4. Subject Breakdown
    elements.append(Paragraph("Subject Breakdown", heading_style))
    if report_data.subject_breakdown:
        sub_data = [["Subject", "Expected", "Present", "Late", "Absent", "Percentage"]]
        for sub in report_data.subject_breakdown:
            sub_data.append([sub.subject_name, str(sub.expected), str(sub.present), str(sub.late), str(sub.absent), f"{sub.percentage}%"])
        sub_table = Table(sub_data, colWidths=[120, 70, 70, 70, 70, 80])
        sub_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E5E5EA')),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ]))
        elements.append(sub_table)
    else:
        elements.append(Paragraph("No subjects available.", styles['Normal']))
    elements.append(Spacer(1, 15))

    # 5. Defaulters
    elements.append(Paragraph("Defaulters (< 75%)", heading_style))
    if report_data.defaulters:
        d_data = [["PRN", "Student Name", "Percentage"]]
        for d in report_data.defaulters:
            d_data.append([d.prn, d.full_name, f"{d.attendance_percentage}%"])
        d_table = Table(d_data, colWidths=[120, 250, 100])
        d_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#FFCCCC')),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ]))
        elements.append(d_table)
    else:
        elements.append(Paragraph("No defaulters found.", styles['Normal']))
    elements.append(Spacer(1, 15))

    # 6. Top Performers
    elements.append(Paragraph("Top Performers (> 90%)", heading_style))
    if report_data.top_performers:
        tp_data = [["PRN", "Student Name", "Percentage"]]
        for t in report_data.top_performers:
            tp_data.append([t.prn, t.full_name, f"{t.attendance_percentage}%"])
        tp_table = Table(tp_data, colWidths=[120, 250, 100])
        tp_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#CCFFCC')),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ]))
        elements.append(tp_table)
    else:
        elements.append(Paragraph("No top performers found.", styles['Normal']))

    doc.build(elements)
    return buffer.getvalue()

def generate_student_pdf_report(report_data: Any, student_name: str, prn: str, period: str) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
    styles = getSampleStyleSheet()
    title_style = styles['Title']
    title_style.fontSize = 18
    
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=10, textColor=colors.gray, spaceAfter=20, alignment=1)
    heading_style = styles['Heading2']
    heading_style.spaceBefore = 15
    heading_style.spaceAfter = 5
    
    elements = []

    elements.append(Paragraph("<b>APAS Student Attendance Report</b>", title_style))
    elements.append(Paragraph(f"Generated At: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')} UTC", subtitle_style))
    
    meta_data = [
        ["Student Name:", student_name, "Period:", period],
        ["PRN:", prn, "Risk Status:", report_data.risk_status]
    ]
    meta_table = Table(meta_data, colWidths=[100, 180, 70, 150])
    meta_table.setStyle(TableStyle([
        ('FONTNAME', (0,0), (-1,-1), 'Helvetica-Bold'),
        ('FONTNAME', (1,0), (1,-1), 'Helvetica'),
        ('FONTNAME', (3,0), (3,-1), 'Helvetica'),
        ('TEXTCOLOR', (0,0), (-1,-1), colors.darkslategray),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 15))

    elements.append(Paragraph("Overall Attendance", heading_style))
    s = report_data.summary
    summary_data = [
        ["Total Sessions", "Expected", "Present", "Late", "Absent", "Attendance %"],
        [str(s.total_sessions), str(s.expected_attendance), str(s.present), str(s.late), str(s.absent), f"{s.attendance_percentage}%"]
    ]
    summary_table = Table(summary_data, colWidths=[90, 80, 70, 70, 70, 90])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#F2F2F7')),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 15))

    elements.append(Paragraph("Subject Breakdown", heading_style))
    if report_data.subject_breakdown:
        sub_data = [["Subject", "Expected", "Present", "Late", "Absent", "Percentage"]]
        for sub in report_data.subject_breakdown:
            sub_data.append([sub.subject_name, str(sub.expected), str(sub.present), str(sub.late), str(sub.absent), f"{sub.percentage}%"])
        sub_table = Table(sub_data, colWidths=[120, 70, 70, 70, 70, 80])
        sub_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E5E5EA')),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ]))
        elements.append(sub_table)
    else:
        elements.append(Paragraph("No subjects available.", styles['Normal']))
        
    elements.append(Spacer(1, 15))
    elements.append(Paragraph("Attendance Trend", heading_style))
    if report_data.trend:
        t_data = [["Date", "Present", "Late", "Absent", "Percentage"]]
        for t in report_data.trend:
            t_data.append([t.date, str(t.present), str(t.late), str(t.absent), f"{t.attendance_percentage}%"])
        t_table = Table(t_data, colWidths=[100, 80, 80, 80, 100])
        t_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E5E5EA')),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
        ]))
        elements.append(t_table)
        
    doc.build(elements)
    return buffer.getvalue()
