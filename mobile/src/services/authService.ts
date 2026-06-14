import { apiClient } from '../api/client';
import { User } from '../types/auth';

interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    access_token: string;
    refresh_token: string;
    student?: {
      id: string;
      prn: string;
      full_name: string;
    };
    faculty?: {
      id: string;
      faculty_code: string;
      full_name: string;
    };
    admin?: {
      id: string;
      username: string;
    };
  };
}

export const authService = {
  loginStudent: async (prn: string, password: string, deviceUuid: string) => {
    const response = await apiClient.post<LoginResponse>('/auth/student/login', {
      prn,
      password,
      device_uuid: deviceUuid,
    });
    return response.data;
  },

  loginFaculty: async (facultyCode: string, password: string, deviceUuid: string) => {
    const response = await apiClient.post<LoginResponse>('/auth/faculty/login', {
      faculty_code: facultyCode,
      password,
      device_uuid: deviceUuid,
    });
    return response.data;
  },

  loginAdmin: async (username: string, password: string) => {
    const response = await apiClient.post<LoginResponse>('/auth/admin/login', {
      username,
      password,
    });
    return response.data;
  },

  getMe: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },

  updateMe: async (data: { email?: string; phone_number?: string }) => {
    const response = await apiClient.put('/auth/me', data);
    return response.data;
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    const response = await apiClient.post('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
    return response.data;
  },
};
