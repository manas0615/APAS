import { apiClient as api } from '@/lib/api/client';

export interface EnrollmentBucketSubject {
  id: string;
  subject_code: string;
  subject_name: string;
  subject_type: string;
  credits?: number;
}

export interface BulkEnrollmentRequest {
  student_ids: string[];
  subject_ids: string[];
  enrollment_type: string;
  academic_year: string;
  semester_at_enrollment: number;
}

export const getEnrollmentBuckets = async (departmentId?: string, semester?: number) => {
  const params = new URLSearchParams();
  if (departmentId) params.append('department_id', departmentId);
  if (semester) params.append('semester', semester.toString());
  
  const response = await api.get(`/api/v1/admin/enrollment-buckets?${params.toString()}`);
  return response.data.data as EnrollmentBucketSubject[];
};

export const bulkAssignEnrollments = async (data: BulkEnrollmentRequest) => {
  const response = await api.post('/api/v1/admin/enrollments/bulk-assign', data);
  return response.data;
};

export const deactivateEnrollment = async (enrollmentId: string) => {
  await api.delete(`/api/v1/admin/enrollments/${enrollmentId}`);
};

export const activateEnrollment = async (enrollmentId: string) => {
  await api.post(`/api/v1/admin/enrollments/${enrollmentId}/activate`);
};


export const getGlobalEnrollments = async (skip: number = 0, limit: number = 100) => {
  const response = await api.get(`/api/v1/admin/enrollments?skip=${skip}&limit=${limit}`);
  return response.data;
};

