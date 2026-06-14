import { apiClient } from '@/lib/api/client';
import { LoginRequest, AuthResponse } from '@shared/types/auth';

export const authService = {
  loginAdmin: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/api/v1/auth/admin/login', data);
    return response.data;
  },
  
  getMe: async (): Promise<unknown> => {
    const response = await apiClient.get('/api/v1/auth/me');
    return response.data;
  },

  logout: async (): Promise<void> => {
    try {
      await apiClient.post('/api/v1/auth/logout');
    } catch {
      // ignore
    }
  }
};
