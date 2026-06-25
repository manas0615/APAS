export interface AnalyticsTrendPoint {
  date: string;
  count: number;
}

export interface InstitutionalMetrics {
  total_students: number;
  total_faculty: number;
  total_departments: number;
  total_sessions: number;
  active_sessions: number;
  attendance_today: number;
  attendance_this_week: number;
  attendance_this_month: number;
  fraud_alerts_today: number;
  fraud_alerts_this_week: number;
  fraud_alerts_this_month: number;
  qr_count: number;
  ble_count: number;
  daily_attendance_trend: AnalyticsTrendPoint[];
  weekly_attendance_trend: AnalyticsTrendPoint[];
  monthly_attendance_trend: AnalyticsTrendPoint[];
  device_registration_trend: AnalyticsTrendPoint[];
}

export interface DepartmentMetrics {
  department_id?: string;
  department_name?: string;
  attendance_percentage: number;
  session_count: number;
  student_count: number;
  fraud_count: number;
}

export interface SubjectMetrics {
  subjectId: string;
  subjectName: string;
  attendanceRate: number;
  totalClasses: number;
  trend: AnalyticsTrendPoint[];
}

export interface ClassroomMetrics {
  classroomId: string;
  classroomName: string;
  attendanceRate: number;
  totalClasses: number;
  trend: AnalyticsTrendPoint[];
}

export type InstitutionalAnalytics = InstitutionalMetrics;

export interface DepartmentAnalyticsResponse {
  departments: DepartmentMetrics[];
  highest_attendance_department?: DepartmentMetrics;
  lowest_attendance_department?: DepartmentMetrics;
}
