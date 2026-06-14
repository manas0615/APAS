import { apiClient } from '../api/client';
import { InstitutionalMetrics, DepartmentMetrics, SubjectMetrics, ClassroomMetrics } from '../types/analytics';

export interface StudentAttendanceStats {
  student_id: string;
  prn: string;
  full_name: string;
  expected_sessions: number;
  present_sessions: number;
  late_sessions: number;
  absent_sessions: number;
  attendance_percentage: number;
  risk_category?: 'Excellent' | 'Normal' | 'Warning' | 'Critical';
}

export interface FacultySubjectStats {
  subject_name: string;
  total_sessions: number;
  average_attendance_percentage: number;
}

export interface SubjectAttendanceDetail {
  subject_name: string;
  expected_sessions: number;
  present_sessions: number;
  late_sessions: number;
  absent_sessions: number;
  attendance_percentage: number;
}

export interface StudentAnalyticsSummary {
  overall_expected: number;
  overall_present: number;
  overall_late: number;
  overall_absent: number;
  overall_percentage: number;
  risk_status: string;
  subjects: SubjectAttendanceDetail[];
}

export interface DepartmentAttendanceStats {
  department_id?: string;
  department_name?: string;
  attendance_percentage: number;
  session_count: number;
  student_count: number;
  fraud_count: number;
}

export interface DepartmentAnalyticsResponse {
  departments: DepartmentAttendanceStats[];
  highest_attendance_department: DepartmentAttendanceStats | null;
  lowest_attendance_department: DepartmentAttendanceStats | null;
}

export interface DeptMetricsResponse {
  departments: DepartmentMetrics[];
}

export interface SubjMetricsResponse {
  attendance_by_subject: SubjectMetrics[];
}

export interface ClassMetricsResponse {
  classrooms: ClassroomMetrics[];
}

export const analyticsService = {
  getFacultyStudentStats: async (facultyId: string, skip: number = 0, limit: number = 50) => {
    const response = await apiClient.get<{ data: StudentAttendanceStats[], total: number }>(
      `/analytics/faculty/${facultyId}/students?skip=${skip}&limit=${limit}`
    );
    return response.data;
  },

  getFacultyAnalytics: async (facultyId: string) => {
    const response = await apiClient.get<any>(
      `/analytics/faculty/${facultyId}`
    );
    return response.data;
  },

  getStudentSummary: async (studentId: string) => {
    const response = await apiClient.get<any>(
      `/analytics/student/${studentId}`
    );
    return response.data;
  },

  getAdminDepartmentStats: async (): Promise<DepartmentAnalyticsResponse> => {
    const response = await apiClient.get<DepartmentAnalyticsResponse>(
      '/analytics/department'
    );
    return response.data;
  },

  getFacultyStudentDetails: async (studentId: string) => {
    const response = await apiClient.get<{ data: StudentAnalyticsSummary }>(
      `/analytics/student/${studentId}`
    );
    return response.data;
  },

  getFacultyStudentHistory: async (studentId: string, skip: number = 0, limit: number = 50) => {
    const response = await apiClient.get<{ data: any[], total: number }>(
      `/attendance/faculty/students/${studentId}/history?skip=${skip}&limit=${limit}`
    );
    return response.data;
  },

  getInstitutionalMetrics: async (): Promise<InstitutionalMetrics> => {
    const response = await apiClient.get<InstitutionalMetrics>('/analytics/institutional');
    return response.data;
  },

  getDepartmentMetrics: async (): Promise<DeptMetricsResponse> => {
    const response = await apiClient.get<DeptMetricsResponse>('/analytics/department');
    return response.data;
  },

  getSubjectMetrics: async (): Promise<SubjMetricsResponse> => {
    const response = await apiClient.get<SubjMetricsResponse>('/analytics/subject');
    return response.data;
  },

  getClassroomMetrics: async (): Promise<ClassMetricsResponse> => {
    const response = await apiClient.get<ClassMetricsResponse>('/analytics/classroom');
    return response.data;
  },
};
