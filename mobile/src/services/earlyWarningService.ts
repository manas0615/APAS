import { apiClient } from '../api/client';
import { EarlyWarningAlert, AlertFilter, StudentRiskProfile, AlertStatus } from '../types/earlyWarning';

export const earlyWarningService = {
  getAlerts: async (filters?: AlertFilter) => {
    const response = await apiClient.get<EarlyWarningAlert[]>('/early-warning/alerts', {
      params: filters,
    });
    return response.data;
  },

  updateAlertStatus: async (alertId: string, status: AlertStatus, notes?: string) => {
    const response = await apiClient.put<EarlyWarningAlert>(
      `/early-warning/alerts/${alertId}/status`,
      { status, notes }
    );
    return response.data;
  },

  getStudentRiskList: async () => {
    const response = await apiClient.get<{ data: StudentRiskProfile[] }>('/early-warning/students/risk');
    return response.data.data;
  },

  getStudentAlerts: async (studentId: string) => {
    const response = await apiClient.get<EarlyWarningAlert[]>(
      `/early-warning/alerts`, { params: { student_id: studentId } }
    );
    return response.data;
  },
};
