"use client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getGlobalEnrollments, deactivateEnrollment, activateEnrollment } from '@/services/enrollmentService';
import { DataTable } from '@/components/shared/DataTable';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ClipboardList, Trash2, CheckCircle, Plus } from 'lucide-react';
import { toast } from 'sonner';
import SingleEnrollmentModal from './SingleEnrollmentModal';

export default function EnrollmentsPage() {
  const queryClient = useQueryClient();
  
  // State
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [deleteEnrollmentId, setDeleteEnrollmentId] = useState<string | null>(null);
  const [activateEnrollmentId, setActivateEnrollmentId] = useState<string | null>(null);
  const [isAddEnrollmentOpen, setIsAddEnrollmentOpen] = useState(false);

  // Queries
  const { data: enrollmentsData, isLoading } = useQuery({
    queryKey: ['global-enrollments', pagination],
    queryFn: () => getGlobalEnrollments(
      pagination.pageIndex * pagination.pageSize,
      pagination.pageSize
    ),
  });

  const enrollmentsList = enrollmentsData?.items || [];
  const total = enrollmentsData?.total || 0;
  const pageCount = Math.ceil(total / pagination.pageSize);

  // Mutations
  const deactivateMutation = useMutation({
    mutationFn: (id: string) => deactivateEnrollment(id),
    onSuccess: () => {
      toast.success('Enrollment deactivated successfully');
      queryClient.invalidateQueries({ queryKey: ['global-enrollments'] });
      setDeleteEnrollmentId(null);
    },
    onError: () => toast.error('Failed to deactivate enrollment')
  });

  const activateMutation = useMutation({
    mutationFn: (id: string) => activateEnrollment(id),
    onSuccess: () => {
      toast.success('Enrollment activated successfully');
      queryClient.invalidateQueries({ queryKey: ['global-enrollments'] });
      setActivateEnrollmentId(null);
    },
    onError: () => toast.error('Failed to activate enrollment')
  });

  // Table Columns
  const columns = [
    {
      accessorKey: 'student_prn',
      header: 'PRN',
    },
    {
      accessorKey: 'student_name',
      header: 'Student Name',
    },
    {
      accessorKey: 'subject_code',
      header: 'Subject Code',
    },
    {
      accessorKey: 'subject_name',
      header: 'Subject Name',
    },
    {
      accessorKey: 'enrollment_type',
      header: 'Type',
      cell: ({ row }: any) => (
        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
          {row.original.enrollment_type}
        </span>
      ),
    },
    {
      accessorKey: 'academic_year',
      header: 'Academic Year',
      cell: ({ row }: any) => `${row.original.academic_year} / Sem ${row.original.semester_at_enrollment}`,
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }: any) => (
        row.original.is_active ? 
          <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">Active</span> :
          <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">Inactive</span>
      ),
    },
    {
      id: 'actions',
      cell: ({ row }: any) => (
        <div className="flex justify-end gap-2">
          {row.original.is_active ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteEnrollmentId(row.original.id)}
              className="flex items-center gap-1 text-red-600 hover:text-red-800 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Deactivate</span>
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActivateEnrollmentId(row.original.id)}
              className="flex items-center gap-1 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
            >
              <CheckCircle className="h-4 w-4" />
              <span className="sr-only">Activate</span>
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <ClipboardList className="h-8 w-8 text-blue-600" />
            Global Enrollments
          </h1>
          <p className="text-slate-500 mt-1">
            View and manage all student enrollments across the institution.
          </p>
        </div>
        <div>
          <Button onClick={() => setIsAddEnrollmentOpen(true)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Add Enrollment
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="bg-slate-50 border-b">
          <CardTitle className="text-lg text-slate-800">Enrollment Directory</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable 
            columns={columns} 
            data={enrollmentsList} 
            pageCount={pageCount}
            pagination={pagination}
            onPaginationChange={setPagination}
            isLoading={isLoading}
          />
        </CardContent>
      </Card>

      <ConfirmationDialog
        isOpen={!!deleteEnrollmentId}
        onClose={() => setDeleteEnrollmentId(null)}
        onConfirm={() => deleteEnrollmentId && deactivateMutation.mutate(deleteEnrollmentId)}
        title="Deactivate Enrollment"
        description="Are you sure you want to deactivate this enrollment? The student will no longer be able to mark attendance for this subject. This action cannot be undone."
        confirmText="Deactivate"
        isLoading={deactivateMutation.isPending}
      />
      <ConfirmationDialog
        isOpen={!!activateEnrollmentId}
        onClose={() => setActivateEnrollmentId(null)}
        onConfirm={() => activateEnrollmentId && activateMutation.mutate(activateEnrollmentId)}
        title="Activate Enrollment"
        description="Are you sure you want to activate this enrollment? The student will be able to mark attendance for this subject again."
        confirmText="Activate"
        isLoading={activateMutation.isPending}
      />
      <SingleEnrollmentModal 
        isOpen={isAddEnrollmentOpen}
        onClose={() => setIsAddEnrollmentOpen(false)}
      />
    </div>
  );
}
