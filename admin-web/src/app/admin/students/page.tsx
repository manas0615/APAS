"use client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { DataTable } from '@/components/shared/DataTable';
import { SearchBar } from '@/components/shared/SearchBar';
import { FilterBar } from '@/components/shared/FilterBar';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, UserCheck, UserX, Plus, Edit, ShieldAlert, KeyRound, CheckCircle2, Copy, Download, Printer, Trash2, ClipboardList } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { printCredentialSlip } from '@/utils/printCredentialSlip';
import { CreateStudentModal } from './CreateStudentModal';
import { EditStudentModal } from './EditStudentModal';
import { BulkImportModal } from '@/components/shared/BulkImportModal';
import { BulkSuccessModal } from '@/components/shared/BulkSuccessModal';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import BulkEnrollmentModal from './BulkEnrollmentModal';

export default function StudentsPage() {
  const queryClient = useQueryClient();
  
  // State
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('all');
  const [classId, setClassId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<any>(null);
  const [deactivateStudent, setDeactivateStudent] = useState<any>(null);
  const [resetPasswordStudent, setResetPasswordStudent] = useState<any>(null);
  const [resetPasswordSlipData, setResetPasswordSlipData] = useState<{
    name: string;
    prn: string;
    temporaryPassword: string;
  } | null>(null);
  
  // Bulk State
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [isBulkEnrollmentOpen, setIsBulkEnrollmentOpen] = useState(false);
  const [isSelectingAll, setIsSelectingAll] = useState(false);
  const [bulkSuccessData, setBulkSuccessData] = useState<{
    title: string;
    data: any[];
    importedCount?: number;
    failedCount?: number;
    errors?: string[];
  } | null>(null);

  // Queries
  const { data: studentsData, isLoading: isLoadingStudents } = useQuery({
    queryKey: ['students', pagination, search, departmentId, classId, statusFilter],
    queryFn: () => adminService.getStudents({
      skip: pagination.pageIndex * pagination.pageSize,
      limit: pagination.pageSize,
      search: search || undefined,
      department_id: departmentId !== 'all' ? departmentId : undefined,
      class_id: classId !== 'all' ? classId : undefined,
      is_active: statusFilter === 'all' ? undefined : statusFilter === 'active',
    }),
  });

  const { data: departmentsResponse } = useQuery({
    queryKey: ['departments'],
    queryFn: () => adminService.getDepartments(),
  });

  const { data: classesResponse } = useQuery({
    queryKey: ['classes'],
    queryFn: () => adminService.getClasses(),
  });

  const departments = departmentsResponse?.data || [];
  const classes = classesResponse?.data || [];

  const deptOptions = departments.map((d: any) => ({ label: d.name, value: d.id }));
  const classOptions = classes
    .filter((c: any) => departmentId === 'all' || c.department_id === departmentId)
    .map((c: any) => ({ label: c.display_name || `${c.semester} - ${c.division}`, value: c.id }));
  const statusOptions = [
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' }
  ];

  const students = studentsData?.data || [];
  const total = studentsData?.total || 0;
  const pageCount = Math.ceil(total / pagination.pageSize);

  // Mutations
  const deactivateMutation = useMutation({
    mutationFn: (id: string) => adminService.updateStudent(id, { is_active: false }),
    onSuccess: () => {
      toast.success('Student deactivated successfully');
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setDeactivateStudent(null);
    },
    onError: () => toast.error('Failed to deactivate student')
  });

  const activateMutation = useMutation({
    mutationFn: (id: string) => adminService.updateStudent(id, { is_active: true }),
    onSuccess: () => {
      toast.success('Student activated successfully');
      queryClient.invalidateQueries({ queryKey: ['students'] });
    },
    onError: () => toast.error('Failed to activate student')
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (id: string) => adminService.resetStudentPassword(id),
    onSuccess: (data: any) => {
      if (resetPasswordStudent) {
        setResetPasswordSlipData({
          name: resetPasswordStudent.full_name,
          prn: resetPasswordStudent.prn,
          temporaryPassword: data.temporary_password,
        });
      }
      setResetPasswordStudent(null);
      toast.success('Password reset successfully');
    },
    onError: () => {
      toast.error('Failed to reset password');
      setResetPasswordStudent(null);
    }
  });

  const bulkResetMutation = useMutation({
    mutationFn: (userIds: string[]) => adminService.bulkResetStudents(userIds),
    onSuccess: (res: any) => {
      setBulkSuccessData({
        title: 'Bulk Password Reset Successful',
        data: res.data
      });
      setRowSelection({});
      toast.success('Bulk passwords reset successfully');
    },
    onError: () => toast.error('Failed to reset bulk passwords')
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => adminService.bulkDeleteStudents(ids),
    onSuccess: (res) => {
      setRowSelection({});
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success(`Successfully deleted ${res.deleted_count} students`);
    },
    onError: (error: any) => {
      const message = error.response?.data?.detail || 'Failed to bulk delete students';
      toast.error(message);
    }
  });

  const importMutation = useMutation({
    mutationFn: (file: File) => adminService.importStudents(file),
    onSuccess: (res: any) => {
      setIsImportOpen(false);
      setBulkSuccessData({
        title: 'CSV Import Results',
        data: res.data,
        importedCount: res.imported_count,
        failedCount: res.failed_count,
        errors: res.errors
      });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      if (res.failed_count === 0) toast.success('Imported all students successfully');
      else toast.warning(`Imported ${res.imported_count}, Failed ${res.failed_count}`);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'Failed to import CSV');
    }
  });

  // Table Columns
  const columns = [
    {
      id: 'select',
      header: ({ table }: any) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }: any) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    { accessorKey: 'roll_number', header: 'Roll No', cell: ({ row }: any) => row.original.roll_number || '-' },
    { accessorKey: 'full_name', header: 'Name' },
    { accessorKey: 'prn', header: 'PRN' },
    {
      accessorKey: 'department_id',
      header: 'Department',
      cell: ({ row }: any) => {
        const dept = departments.find((d: any) => d.id === row.original.department_id);
        return dept ? dept.code || dept.name : '-';
      }
    },
    {
      accessorKey: 'class_id',
      header: 'Class',
      cell: ({ row }: any) => {
        const cls = classes.find((c: any) => c.id === row.original.class_id);
        return cls ? cls.display_name || `${cls.semester} - ${cls.division}` : '-';
      }
    },
    { accessorKey: 'email', header: 'Email' },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }: any) => <StatusBadge active={row.original.is_active} />
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => {
        const student = row.original;
        return (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setEditStudent(student)} title="Edit">
              <Edit className="h-4 w-4" />
            </Button>
            {student.is_active ? (
              <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => setDeactivateStudent(student)} title="Deactivate">
                <ShieldAlert className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="ghost" size="icon" className="text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50" onClick={() => activateMutation.mutate(student.id)} title="Activate">
                <UserCheck className="h-4 w-4" />
              </Button>
            )}
            <Button variant="ghost" size="icon" className="text-amber-500 hover:text-amber-700 hover:bg-amber-50" onClick={() => setResetPasswordStudent(student)} title="Reset Password">
              <KeyRound className="h-4 w-4" />
            </Button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Student Management</h1>
        <div className="flex items-center gap-2">
          {Object.keys(rowSelection).filter(k => rowSelection[k]).length > 0 && (
            <Button variant="secondary" onClick={() => setIsBulkEnrollmentOpen(true)} className="bg-blue-600 text-white hover:bg-blue-700">
              <ClipboardList className="h-4 w-4 mr-2" />
              Enroll {Object.keys(rowSelection).filter(k => rowSelection[k]).length} Students
            </Button>
          )}
          {Object.keys(rowSelection).filter(k => rowSelection[k]).length > 0 && (
            <Button variant="destructive" onClick={() => {
              const selectedIds = Object.keys(rowSelection).filter(k => rowSelection[k]);
              if (selectedIds.length > 0) {
                bulkResetMutation.mutate(selectedIds);
              }
            }} disabled={bulkResetMutation.isPending}>
              <KeyRound className="h-4 w-4 mr-2" />
              Reset {Object.keys(rowSelection).filter(k => rowSelection[k]).length} Passwords
            </Button>
          )}
          {Object.keys(rowSelection).filter(k => rowSelection[k]).length > 0 && (
            <Button variant="destructive" onClick={() => setIsBulkDeleteOpen(true)}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Selected
            </Button>
          )}
          {Object.keys(rowSelection).filter(k => rowSelection[k]).length > 0 && (
            <Button variant="ghost" className="text-slate-500" onClick={() => setRowSelection({})}>
              Clear
            </Button>
          )}
          {students.length > 0 && Object.keys(rowSelection).filter(k => rowSelection[k]).length === 0 && (
            <Button variant="secondary" onClick={async () => {
              setIsSelectingAll(true);
              try {
                const response = await adminService.getStudents({
                  skip: 0,
                  limit: 500,
                  search: search || undefined,
                  department_id: departmentId !== 'all' ? departmentId : undefined,
                  class_id: classId !== 'all' ? classId : undefined,
                  is_active: statusFilter === 'all' ? undefined : statusFilter === 'active',
                });
                const newSelection: Record<string, boolean> = {};
                response.data.forEach((c: any) => {
                  if (c.id) newSelection[c.id] = true;
                });
                setRowSelection(newSelection);
                toast.success(`Selected all ${response.data.length} students`);
              } catch (e) {
                toast.error('Failed to select all students');
              } finally {
                setIsSelectingAll(false);
              }
            }} disabled={isSelectingAll}>
              {isSelectingAll ? 'Selecting...' : 'Select All'}
            </Button>
          )}
          <Button variant="outline" onClick={() => setIsImportOpen(true)}>
            <Download className="h-4 w-4 mr-2" />
            Import CSV
          </Button>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Student
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{total}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center bg-white p-4 rounded-lg shadow-sm border">
        <SearchBar 
          value={search} 
          onChange={(v) => { setSearch(v); setPagination({ ...pagination, pageIndex: 0 }); }} 
          placeholder="Search by PRN, Name, Email..." 
          className="flex-1"
        />
        <FilterBar 
          options={deptOptions} 
          value={departmentId} 
          onChange={(v) => { setDepartmentId(v); setClassId('all'); setPagination({ ...pagination, pageIndex: 0 }); }} 
          placeholder="Department" 
        />
        <FilterBar 
          options={classOptions} 
          value={classId} 
          onChange={(v) => { setClassId(v); setPagination({ ...pagination, pageIndex: 0 }); }} 
          placeholder="Class" 
        />
        <FilterBar 
          options={statusOptions} 
          value={statusFilter} 
          onChange={(v) => { setStatusFilter(v); setPagination({ ...pagination, pageIndex: 0 }); }} 
          placeholder="Status" 
        />
      </div>

      {/* Data Table */}
      <DataTable 
        columns={columns} 
        data={students} 
        pageCount={pageCount} 
        pagination={pagination} 
        setPagination={setPagination} 
        isLoading={isLoadingStudents}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        getRowId={(row: any) => row.id}
      />

      {/* Modals */}
      <CreateStudentModal 
        isOpen={isCreateOpen} 
        onClose={() => setIsCreateOpen(false)} 
        departments={departments}
        classes={classes}
      />
      
      <EditStudentModal 
        isOpen={!!editStudent} 
        onClose={() => setEditStudent(null)} 
        student={editStudent}
        departments={departments}
        classes={classes}
      />

      <ConfirmationDialog 
        isOpen={!!deactivateStudent}
        onClose={() => setDeactivateStudent(null)}
        onConfirm={() => deactivateStudent && deactivateMutation.mutate(deactivateStudent.id)}
        title="Deactivate Student"
        description={`Are you sure you want to deactivate ${deactivateStudent?.full_name}? They will no longer be able to log in.`}
        variant="destructive"
        confirmText="Deactivate"
        isLoading={deactivateMutation.isPending}
      />
      <ConfirmationDialog
        isOpen={!!resetPasswordStudent}
        onClose={() => setResetPasswordStudent(null)}
        onConfirm={() => {
          if (resetPasswordStudent) {
            resetPasswordMutation.mutate(resetPasswordStudent.id);
          }
        }}
        title="Reset Password"
        description={`Are you sure you want to reset the password for ${resetPasswordStudent?.full_name}? This will generate a new secure password and force them to change it on their next login.`}
        confirmText="Reset Password"
        variant="destructive"
        isLoading={resetPasswordMutation.isPending}
      />

      <ConfirmationDialog
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        onConfirm={() => {
          const selectedIds = Object.keys(rowSelection).filter(k => rowSelection[k]);
          bulkDeleteMutation.mutate(selectedIds);
          setIsBulkDeleteOpen(false);
        }}
        title="Bulk Delete Students"
        description={`Are you sure you want to permanently delete ${Object.keys(rowSelection).filter(k => rowSelection[k]).length} selected students? This action cannot be undone and will erase all their related records.`}
        confirmText="Delete Selected"
        variant="destructive"
        isLoading={bulkDeleteMutation.isPending}
      />

      <Dialog open={!!resetPasswordSlipData} onOpenChange={(open) => !open && setResetPasswordSlipData(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Password Reset Successful</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center space-y-6 py-4">
            <CheckCircle2 className="w-16 h-16 text-emerald-500" />
            <div className="text-center">
              <p className="text-sm text-muted-foreground mt-2">
                A temporary password has been generated.
              </p>
            </div>
            <div className="flex items-center space-x-2 bg-slate-100 p-3 rounded-md w-full">
              <code className="flex-1 text-center text-lg font-mono tracking-wider">{resetPasswordSlipData?.temporaryPassword}</code>
              <Button variant="ghost" size="sm" onClick={() => {
                navigator.clipboard.writeText(resetPasswordSlipData?.temporaryPassword || '');
                toast.success('Password copied to clipboard');
              }}>
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex w-full gap-2 mt-4">
              <Button 
                className="flex-1" 
                variant="outline"
                onClick={() => {
                  if (resetPasswordSlipData) {
                    printCredentialSlip({
                      name: resetPasswordSlipData.name,
                      role: 'Student',
                      identifierLabel: 'PRN',
                      identifier: resetPasswordSlipData.prn,
                      temporaryPassword: resetPasswordSlipData.temporaryPassword
                    });
                    toast.success('Credential slip printed');
                  }
                }}
              >
                <Printer className="w-4 h-4 mr-2" />
                Print Slip
              </Button>
              <Button 
                className="flex-1 bg-blue-600 hover:bg-blue-700" 
                onClick={() => {
                  if (resetPasswordSlipData) {
                    printCredentialSlip({
                      name: resetPasswordSlipData.name,
                      role: 'Student',
                      identifierLabel: 'PRN',
                      identifier: resetPasswordSlipData.prn,
                      temporaryPassword: resetPasswordSlipData.temporaryPassword
                    });
                    toast.success('Credential slip downloaded');
                  }
                }}
              >
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
            </div>
            <p className="text-xs text-amber-600 font-medium text-center bg-amber-50 p-2 rounded w-full">
              Please copy or download this password now. It will not be shown again.
            </p>
            <Button className="w-full" variant="secondary" onClick={() => setResetPasswordSlipData(null)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <BulkImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        title="Import Students"
        isImporting={importMutation.isPending}
        onImport={async (file) => importMutation.mutateAsync(file)}
        onDownloadTemplate={() => {
          const headers = "prn,full_name,email,phone_number,department_name,semester,division,academic_year\n";
          const blob = new Blob([headers], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'students_template.csv';
          a.click();
          URL.revokeObjectURL(url);
        }}
      />

      <BulkSuccessModal
        isOpen={!!bulkSuccessData}
        onClose={() => setBulkSuccessData(null)}
        title={bulkSuccessData?.title || ''}
        data={bulkSuccessData?.data || []}
        role="Student"
        identifierLabel="PRN"
        importedCount={bulkSuccessData?.importedCount}
        failedCount={bulkSuccessData?.failedCount}
        errors={bulkSuccessData?.errors}
      />

      <BulkEnrollmentModal
        isOpen={isBulkEnrollmentOpen}
        onClose={() => setIsBulkEnrollmentOpen(false)}
        selectedStudentIds={Object.keys(rowSelection).filter(k => rowSelection[k])}
        departmentId={departmentId !== 'all' ? departmentId : undefined}
      />
    </div>
  );
}
