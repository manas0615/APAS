import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deactivateEnrollment } from '@/services/enrollmentService';
import { apiClient as api } from '@/lib/api/client';

interface EnrollmentTabProps {
  studentId: string;
}

export default function EnrollmentTab({ studentId }: EnrollmentTabProps) {
  const queryClient = useQueryClient();
  
  const { data: enrollments, isLoading } = useQuery({
    queryKey: ['student-enrollments', studentId],
    queryFn: async () => {
      // In a real implementation this would call a dedicated GET /admin/students/{id}/enrollments endpoint
      // We will mock it here or assume it exists in student service
      const res = await api.get(`/admin/students/${studentId}`);
      return res.data.enrollments || [];
    }
  });

  const revokeMutation = useMutation({
    mutationFn: deactivateEnrollment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-enrollments', studentId] });
    }
  });

  if (isLoading) return <div className="p-4">Loading enrollments...</div>;

  return (
    <div className="p-4">
      <h3 className="text-lg font-bold mb-4">Active Enrollments</h3>
      <div className="border rounded-md overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Year/Sem</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {enrollments?.length === 0 ? (
              <tr><td colSpan={4} className="p-4 text-center text-gray-500">No active enrollments</td></tr>
            ) : enrollments?.map((enr: any) => (
              <tr key={enr.id}>
                <td className="px-4 py-2 text-sm">{enr.subject?.subject_name} ({enr.subject?.subject_code})</td>
                <td className="px-4 py-2 text-sm">
                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                    {enr.enrollment_type}
                  </span>
                </td>
                <td className="px-4 py-2 text-sm">{enr.academic_year} / Sem {enr.semester_at_enrollment}</td>
                <td className="px-4 py-2 text-right text-sm">
                  <button 
                    onClick={() => revokeMutation.mutate(enr.id)}
                    className="text-red-600 hover:text-red-900 font-medium"
                    disabled={revokeMutation.isPending}
                  >
                    Revoke
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
