import { apiClient } from '@/lib/api/client';
import { 
  InstitutionalAnalytics, 
  DepartmentAnalyticsResponse 
} from '@shared/types/analytics';

export const analyticsService = {
  getInstitutionalMetrics: async (params?: any): Promise<InstitutionalAnalytics> => {
    const response = await apiClient.get<InstitutionalAnalytics>('/api/v1/analytics/institutional', { params });
    return response.data;
  },

  getDepartmentMetrics: async (params?: any): Promise<DepartmentAnalyticsResponse> => {
    const response = await apiClient.get<DepartmentAnalyticsResponse>('/api/v1/analytics/department', { params });
    return response.data;
  },

  getSubjectMetrics: async (params?: any): Promise<any> => {
    const response = await apiClient.get<any>('/api/v1/analytics/subject', { params });
    return response.data;
  }
};
