import { apiClient } from '@/lib/api/client';

export const adminService = {
  getDashboardStats: async (): Promise<any> => {
    const response = await apiClient.get('/api/v1/admin/dashboard/stats');
    return response.data;
  },

  // Students
  getStudents: async (params: any): Promise<any> => {
    const cleanParams = Object.fromEntries(Object.entries(params).filter((entry) => entry[1] !== undefined));
    const response = await apiClient.get('/api/v1/admin/students', { params: cleanParams });
    return response.data;
  },
  createStudent: async (data: any): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/students', data);
    return response.data;
  },
  updateStudent: async (id: string, data: any): Promise<any> => {
    const response = await apiClient.put(`/api/v1/admin/students/${id}`, data);
    return response.data;
  },
  deleteStudent: async (id: string): Promise<any> => {
    const response = await apiClient.delete(`/api/v1/admin/students/${id}`);
    return response.data;
  },
  resetStudentPassword: async (id: string): Promise<any> => {
    const response = await apiClient.post(`/api/v1/admin/students/${id}/reset-password`);
    return response.data;
  },
  bulkResetStudents: async (userIds: string[]): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/students/bulk-reset', { user_ids: userIds });
    return response.data;
  },
  bulkDeleteStudents: async (ids: string[]): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/students/bulk-delete', { ids });
    return response.data;
  },
  importStudents: async (file: File): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/api/v1/admin/students/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    return response.data;
  },

  getFaculty: async (params: any): Promise<any> => {
    const cleanParams = Object.fromEntries(Object.entries(params).filter((entry) => entry[1] !== undefined));
    const response = await apiClient.get('/api/v1/admin/faculty', { params: cleanParams });
    return response.data;
  },
  createFaculty: async (data: any): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/faculty', data);
    return response.data;
  },
  updateFaculty: async (id: string, data: any): Promise<any> => {
    const response = await apiClient.put(`/api/v1/admin/faculty/${id}`, data);
    return response.data;
  },
  deleteFaculty: async (id: string): Promise<any> => {
    const response = await apiClient.delete(`/api/v1/admin/faculty/${id}`);
    return response.data;
  },
  resetFacultyPassword: async (id: string): Promise<any> => {
    const response = await apiClient.post(`/api/v1/admin/faculty/${id}/reset-password`);
    return response.data;
  },
  bulkResetFaculty: async (userIds: string[]): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/faculty/bulk-reset', { user_ids: userIds });
    return response.data;
  },
  bulkDeleteFaculty: async (ids: string[]): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/faculty/bulk-delete', { ids });
    return response.data;
  },
  importFaculty: async (file: File): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/api/v1/admin/faculty/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    return response.data;
  },

  // Subjects
  getSubjects: async (params: any): Promise<any> => {
    const cleanParams = Object.fromEntries(Object.entries(params).filter((entry) => entry[1] !== undefined));
    const response = await apiClient.get('/api/v1/admin/subjects', { params: cleanParams });
    return response.data;
  },
  createSubject: async (data: any): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/subjects', data);
    return response.data;
  },
  updateSubject: async (id: string, data: any): Promise<any> => {
    const response = await apiClient.put(`/api/v1/admin/subjects/${id}`, data);
    return response.data;
  },
  deleteSubject: async (id: string): Promise<any> => {
    const response = await apiClient.delete(`/api/v1/admin/subjects/${id}`);
    return response.data;
  },
  bulkDeleteSubjects: async (ids: string[]): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/subjects/bulk-delete', { ids });
    return response.data;
  },

  // Faculty Subjects
  getFacultySubjects: async (facultyId: string): Promise<any> => {
    const response = await apiClient.get(`/api/v1/admin/faculty/${facultyId}/subjects`);
    return response.data;
  },
  assignFacultySubject: async (facultyId: string, subjectId: string): Promise<any> => {
    const response = await apiClient.post(`/api/v1/admin/faculty/${facultyId}/subjects`, { subject_id: subjectId });
    return response.data;
  },
  removeFacultySubject: async (facultyId: string, subjectId: string): Promise<any> => {
    const response = await apiClient.delete(`/api/v1/admin/faculty/${facultyId}/subjects/${subjectId}`);
    return response.data;
  },

  // Metadata
  getDepartments: async (): Promise<any> => {
    const response = await apiClient.get('/api/v1/metadata/departments');
    return response.data;
  },
  getClasses: async (): Promise<any> => {
    const response = await apiClient.get('/api/v1/admin/classes');
    return response.data;
  },
  createClass: async (data: any): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/classes', data);
    return response.data;
  },
  updateClass: async (id: string, data: any): Promise<any> => {
    const response = await apiClient.put(`/api/v1/admin/classes/${id}`, data);
    return response.data;
  },
  deleteClass: async (id: string): Promise<any> => {
    const response = await apiClient.delete(`/api/v1/admin/classes/${id}`);
    return response.data;
  },
  bulkDeleteClasses: async (ids: string[]): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/classes/bulk-delete', { ids });
    return response.data;
  },
  getClassStudents: async (classId: string): Promise<any> => {
    const response = await apiClient.get(`/api/v1/admin/students`, { params: { class_id: classId } });
    return response.data;
  },
  
  // Devices
  getDevices: async (params: any): Promise<any> => {
    const cleanParams = Object.fromEntries(Object.entries(params).filter((entry) => entry[1] !== undefined));
    const response = await apiClient.get('/api/v1/admin/devices', { params: cleanParams });
    return response.data;
  },
  revokeDevice: async (id: string): Promise<any> => {
    const response = await apiClient.post(`/api/v1/admin/devices/${id}/revoke`);
    return response.data;
  },
  restoreDevice: async (id: string): Promise<any> => {
    const response = await apiClient.post(`/api/v1/admin/devices/${id}/restore`);
    return response.data;
  },

  // Sessions
  getSessionsHistory: async (params: any): Promise<any> => {
    const cleanParams = Object.fromEntries(Object.entries(params).filter((entry) => entry[1] !== undefined));
    const response = await apiClient.get('/api/v1/admin/sessions/history', { params: cleanParams });
    return response.data;
  },
  getSessionDetails: async (id: string): Promise<any> => {
    const response = await apiClient.get(`/api/v1/admin/sessions/${id}`);
    return response.data;
  },
  bulkDeleteSessions: async (ids: string[]): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/sessions/bulk-delete', { ids });
    return response.data;
  },
  getSessionLive: async (id: string): Promise<any> => {
    const response = await apiClient.get(`/api/v1/attendance/sessions/${id}/live`);
    return response.data;
  },
  getSessionAbsent: async (id: string): Promise<any> => {
    const response = await apiClient.get(`/api/v1/attendance/sessions/${id}/absent`);
    return response.data;
  },
  getSessionFraudLogs: async (id: string): Promise<any> => {
    const response = await apiClient.get(`/api/v1/attendance/sessions/${id}/fraud-logs`);
    return response.data;
  },

  // Audit Logs
  getAuditLogs: async (params: any): Promise<any> => {
    const cleanParams = Object.fromEntries(Object.entries(params).filter((entry) => entry[1] !== undefined));
    const response = await apiClient.get('/api/v1/admin/audit-logs', { params: cleanParams });
    return response.data;
  },

  // System
  factoryReset: async (password: string): Promise<any> => {
    const response = await apiClient.post('/api/v1/admin/system/factory-reset', { password });
    return response.data;
  }
};

export default adminService;
