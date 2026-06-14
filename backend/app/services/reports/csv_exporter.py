import io
import csv
from typing import Any

def generate_csv_report(report_data: Any) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    
    writer.writerow(["REPORT SUMMARY"])
    writer.writerow(["Total Sessions", "Expected", "Present", "Late", "Absent", "Attendance %"])
    s = report_data.summary
    writer.writerow([s.total_sessions, s.expected_attendance, s.present, s.late, s.absent, s.attendance_percentage])
    writer.writerow([])
    
    writer.writerow(["ATTENDANCE TREND"])
    writer.writerow(["Date", "Present", "Late", "Absent", "Percentage"])
    for t in report_data.trend:
        writer.writerow([t.date, t.present, t.late, t.absent, t.attendance_percentage])
    writer.writerow([])
    
    writer.writerow(["SUBJECT BREAKDOWN"])
    writer.writerow(["Subject", "Expected", "Present", "Late", "Absent", "Percentage"])
    for sub in report_data.subject_breakdown:
        writer.writerow([sub.subject_name, sub.expected, sub.present, sub.late, sub.absent, sub.percentage])
    writer.writerow([])
    
    if hasattr(report_data, 'defaulters'):
        writer.writerow(["DEFAULTERS"])
        writer.writerow(["PRN", "Name", "Percentage"])
        for d in report_data.defaulters:
            writer.writerow([d.prn, d.full_name, d.attendance_percentage])
        writer.writerow([])
        
        writer.writerow(["TOP PERFORMERS"])
        writer.writerow(["PRN", "Name", "Percentage"])
        for d in report_data.top_performers:
            writer.writerow([d.prn, d.full_name, d.attendance_percentage])
            
    return output.getvalue()
