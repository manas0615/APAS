import { apiClient } from '../api/client';
import { SessionReportData } from '../types/attendance';

export interface SessionHistoryItem {
  id: string;
  subject_name: string;
  department_name?: string;
  academic_year?: string;
  classroom: string;
  start_time: string;
  end_time: string;
  status: string;
  lecture_type: string;
  semester: number;
  division: string;
  stats?: {
    total_present: number;
    total_absent: number;
    total_fraud: number;
  };
}

export interface SessionHistoryResponse {
  items: SessionHistoryItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const attendanceService = {
  getSessionHistory: async (page: number, pageSize: number): Promise<SessionHistoryResponse> => {
    const res = await apiClient.get(`/attendance/sessions/history?page=${page}&page_size=${pageSize}`);
    // Map backend SessionHistoryPaginatedResponse to frontend SessionHistoryResponse
    const data = res.data;
    const items = data.items.map((item: any) => ({
      ...item,
      id: item.session_id || item.id,
      start_time: item.started_at,
      end_time: item.ended_at || item.started_at,
      status: item.ended_at ? 'COMPLETED' : 'ACTIVE',
      lecture_type: 'LECTURE', // Defaulting since backend doesn't return it in history
      stats: {
        total_present: item.present_count || 0,
        total_absent: item.absent_count || 0,
        total_fraud: item.late_count || 0, // Using late_count as a proxy if needed, or 0
      }
    }));
    return { ...data, items };
  },

  getHistoricalSessionDetails: async (sessionId: string): Promise<SessionReportData> => {
    const res = await apiClient.get(`/attendance/sessions/${sessionId}/report`);
    return res.data.data;
  },

  exportSessionPdf: async (sessionId: string) => {
    const res = await apiClient.post(`/attendance/sessions/${sessionId}/export/pdf`);
    return res.data;
  },

  exportSessionCsv: async (sessionId: string) => {
    const res = await apiClient.post(`/attendance/sessions/${sessionId}/export/csv`);
    return res.data;
  }
};
