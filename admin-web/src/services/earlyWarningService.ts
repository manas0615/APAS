import { apiClient } from '@/lib/api/client';

export interface EarlyWarningAlert {
  id: string;
  student_id: string;
  alert_type: string;
  severity: string;
  details: Record<string, any>;
  is_resolved: boolean;
  resolved_at?: string;
  resolved_by?: string;
  created_at: string;
}

export const earlyWarningService = {
  getAlerts: async (params?: { status?: 'active' | 'resolved'; severity?: string; department_id?: string; student_id?: string }): Promise<EarlyWarningAlert[]> => {
    const response = await apiClient.get<EarlyWarningAlert[]>('/api/v1/early-warning/alerts', { params });
    return response.data;
  },

  resolveAlert: async (alertId: string, adminId: string): Promise<EarlyWarningAlert> => {
    const response = await apiClient.post<EarlyWarningAlert>(`/api/v1/early-warning/alerts/${alertId}/resolve`, { admin_id: adminId });
    return response.data;
  }
};
