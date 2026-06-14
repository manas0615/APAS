import { apiClient } from '@/lib/api/client';
import { 
  InstitutionalAnalytics, 
  DepartmentAnalyticsResponse 
} from '@shared/types/analytics';

export const analyticsService = {
  getInstitutionalMetrics: async (): Promise<InstitutionalAnalytics> => {
    const response = await apiClient.get<InstitutionalAnalytics>('/api/v1/analytics/institutional');
    return response.data;
  },

  getDepartmentMetrics: async (): Promise<DepartmentAnalyticsResponse> => {
    const response = await apiClient.get<DepartmentAnalyticsResponse>('/api/v1/analytics/department');
    return response.data;
  }
};
