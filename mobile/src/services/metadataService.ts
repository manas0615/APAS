import { apiClient } from '../api/client';
import { DepartmentListResponse, ClassListResponse } from '../types/metadata';

export const metadataService = {
  getDepartments: async (): Promise<DepartmentListResponse> => {
    const response = await apiClient.get<DepartmentListResponse>('/metadata/departments');
    return response.data;
  },

  getClasses: async (departmentId?: string): Promise<ClassListResponse> => {
    const url = departmentId 
      ? `/metadata/classes?department_id=${departmentId}`
      : '/metadata/classes';
    const response = await apiClient.get<ClassListResponse>(url);
    return response.data;
  }
};
