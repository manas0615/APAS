import { apiClient } from '../api/client';
import { AttendanceOverview, AttendanceHistoryItem, ActiveSession } from '../types/attendance';

export const studentService = {
  
  getHistory: async (): Promise<AttendanceHistoryItem[]> => {
    const res = await apiClient.get('/attendance/history');
    return res.data.data;
  },

  getActiveSessions: async (): Promise<ActiveSession[]> => {
    const res = await apiClient.get('/attendance/sessions/active');
    return res.data.data;
  },

  markAttendance: async (payload: {
    session_id: string;
    attendance_token: string;
    attendance_method: string;
    device_uuid: string;
  }): Promise<any> => {
    const res = await apiClient.post('/attendance/mark', payload);
    return res.data;
  }
};
