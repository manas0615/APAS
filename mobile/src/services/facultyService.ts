import { apiClient } from '../api/client';
import { StudentAttendanceRow, FraudLogOut, SessionSummaryResponse, LiveSessionResponse, ActiveSession, SessionReportData, AbsentStudentOut, StartSessionRequest } from '../types/attendance';

export const facultyService = {
  getActiveSessions: async (): Promise<ActiveSession[]> => {
    const res = await apiClient.get('/attendance/sessions/active');
    return res.data.data;
  },

  getAvailableClasses: async (): Promise<{ id: string, display_name: string, semester: number, division: string }[]> => {
    const res = await apiClient.get('/attendance/classes');
    return res.data.data;
  },

  getMySubjects: async (): Promise<{ id: string, subject_code: string, subject_name: string }[]> => {
    const res = await apiClient.get('/faculty/subjects');
    // Assuming the response maps `FacultySubjectOut` to `subject` inside `data`
    return res.data.data.map((item: any) => item.subject);
  },

  getLiveSession: async (sessionId: string): Promise<LiveSessionResponse> => {
    const res = await apiClient.get(`/attendance/sessions/${sessionId}/live`);
    return res.data.data;
  },

  getFraudLogs: async (sessionId: string): Promise<FraudLogOut[]> => {
    const res = await apiClient.get(`/attendance/sessions/${sessionId}/fraud-logs`);
    return res.data.data;
  },

  getSessionSummary: async (sessionId: string): Promise<SessionSummaryResponse> => {
    const res = await apiClient.get(`/attendance/sessions/${sessionId}/summary`);
    return res.data;
  },

  getSessionReport: async (sessionId: string): Promise<SessionReportData> => {
    const res = await apiClient.get(`/attendance/sessions/${sessionId}/report`);
    return res.data.data;
  },

  getAbsentStudents: async (sessionId: string): Promise<AbsentStudentOut[]> => {
    const res = await apiClient.get(`/attendance/sessions/${sessionId}/absent`);
    return res.data.data;
  },

  startSession: async (payload: StartSessionRequest): Promise<{ id: string; expires_at: string; current_token?: string }> => {
    const res = await apiClient.post('/attendance/sessions/start', payload);
    return res.data.data;
  },

  endSession: async (sessionId: string): Promise<any> => {
    const res = await apiClient.post(`/attendance/sessions/end/${sessionId}`);
    return res.data;
  },

  getSessionToken: async (sessionId: string): Promise<{ session_id: string; token: string; generated_at: string; expires_in_seconds: number }> => {
    const res = await apiClient.get(`/attendance/sessions/${sessionId}/token`);
    return res.data;
  },

  startBroadcast: async (sessionId: string): Promise<any> => {
    const res = await apiClient.post(`/attendance/sessions/${sessionId}/broadcast/start`);
    return res.data;
  },

  stopBroadcast: async (sessionId: string): Promise<any> => {
    const res = await apiClient.post(`/attendance/sessions/${sessionId}/broadcast/stop`);
    return res.data;
  }
};
