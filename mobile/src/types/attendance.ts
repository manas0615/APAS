export interface SubjectAttendance {
  subject_name: string;
  percentage: number;
}

export interface AttendanceOverview {
  overall_percentage: number;
  total_classes: number;
  attended_classes: number;
  streak: number;
  subjects: SubjectAttendance[];
}

export interface AttendanceHistoryItem {
  id: string;
  subject: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'ON_TIME' | 'LATE';
  method?: string;
}

export interface ActiveSession {
  id: string;
  faculty_name: string;
  subject_name: string;
  expires_at: string;
  server_time: string;
  status: 'ACTIVE' | 'ENDING';
  is_locked: boolean;
  is_broadcasting: boolean;
  classroom?: string;
  semester?: number;
  division?: string;
  lecture_type?: string;
}

export interface TokenResponse {
  token: string;
  expires_at: string;
}

export interface LiveSessionStats {
  count: number;
  total_students?: number;
}

export interface StudentAttendanceRow {
  id: string;
  student_name: string;
  prn: string;
  roll_number?: string | null;
  marked_at: string;
  method: string;
  status: 'ON_TIME' | 'LATE';
  classroom?: string | null;
}

export interface FraudLogItem {
  id: string;
  student_name: string;
  fraud_type: string;
  timestamp: string;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH';
  attempt_status?: string;
  device_identifier?: string;
}

export interface SessionSummary {
  present_count: number;
  absent_count: number;
  fraud_attempts: number;
  attendance_percentage: number;
}

export interface LiveSessionResponse {
  present_count: number;
  late_count: number;
  expires_at?: string;
  server_time?: string;
  students: StudentAttendanceRow[];
}

export interface SessionReportData {
  session_id: string;
  subject: string;
  faculty_name: string;
  department_name?: string;
  academic_year?: string;
  semester?: number;
  division?: string;
  classroom?: string;
  duration_minutes: number;
  started_at: string;
  ended_at?: string;
  
  expected_count: number;
  present_count: number;
  late_count: number;
  absent_count: number;
  fraud_attempts: number;
  attendance_percentage: number;
  
  earliest_check_in?: string;
  latest_check_in?: string;
  average_check_in_delay_seconds?: number;
  
  device_mismatch_attempts: number;
}

export interface AbsentStudentOut {
  student_id: string;
  student_name: string;
  prn: string;
  roll_number?: string | null;
  overall_attendance_percentage: number;
  last_attendance_date?: string;
}

export interface SessionSummaryResponse {
  present_count: number;
  absent_count: number;
  fraud_attempts: number;
  attendance_percentage: number;
}

export interface FraudLogOut {
  id: string;
  student_id?: string;
  student_name?: string;
  prn?: string;
  roll_number?: string | null;
  fraud_type: string;
  description: string;
  logged_at: string;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH';
  attempt_status?: string;
  device_identifier?: string;
  classroom?: string | null;
}

export interface StartSessionRequest {
  subject_name?: string;
  subject_id?: string;
  department_id: string;
  class_id: string;
  classroom?: string;
  semester?: number;
  division?: string;
  lecture_type: string;
  duration_minutes: number;
  allowed_methods: string;
}
