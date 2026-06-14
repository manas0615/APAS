"use client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { DataTable } from '@/components/shared/DataTable';
import { SearchBar } from '@/components/shared/SearchBar';
import { FilterBar } from '@/components/shared/FilterBar';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, Plus, Edit, Trash2 } from 'lucide-react';
import { CreateSubjectModal } from './CreateSubjectModal';
import { EditSubjectModal } from './EditSubjectModal';
import { toast } from 'sonner';

export default function SubjectsPage() {
  const queryClient = useQueryClient();
  
  // State
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('all');
  
  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editSubject, setEditSubject] = useState<any>(null);
  const [deleteSubject, setDeleteSubject] = useState<any>(null);

  // Queries
  const { data: subjectsData, isLoading: isLoadingSubjects } = useQuery({
    queryKey: ['subjects', pagination, search, departmentId],
    queryFn: () => adminService.getSubjects({
      skip: pagination.pageIndex * pagination.pageSize,
      limit: pagination.pageSize,
      search: search || undefined,
      department_id: departmentId !== 'all' ? departmentId : undefined,
    }),
  });

  const { data: departmentsResponse } = useQuery({
    queryKey: ['departments'],
    queryFn: () => adminService.getDepartments(),
  });

  const departments = departmentsResponse?.data || [];
  const deptOptions = departments.map((d: any) => ({ label: d.name, value: d.id }));

  const subjectsList = subjectsData?.data || [];
  const total = subjectsData?.total || 0;
  const pageCount = Math.ceil(total / pagination.pageSize);

  // Mutations
  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteSubject(id),
    onSuccess: () => {
      toast.success('Subject deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setDeleteSubject(null);
    },
    onError: () => toast.error('Failed to delete subject')
  });

  // Table Columns
  const columns = [
    { accessorKey: 'subject_code', header: 'Subject Code' },
    { accessorKey: 'subject_name', header: 'Subject Name' },
    {
      accessorKey: 'department_id',
      header: 'Department',
      cell: ({ row }: any) => {
        const dept = departments.find((d: any) => d.id === row.original.department_id);
        return dept ? dept.code || dept.name : '-';
      }
    },
    { accessorKey: 'semester', header: 'Semester' },
    { accessorKey: 'credits', header: 'Credits' },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => {
        const sub = row.original;
        return (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setEditSubject(sub)} title="Edit">
              <Edit className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => setDeleteSubject(sub)} title="Delete">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Subject Management</h1>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Subject
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Subjects</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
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
          placeholder="Search by Code or Name..." 
          className="flex-1"
        />
        <FilterBar 
          options={deptOptions} 
          value={departmentId} 
          onChange={(v) => { setDepartmentId(v); setPagination({ ...pagination, pageIndex: 0 }); }} 
          placeholder="Department" 
        />
      </div>

      {/* Data Table */}
      <DataTable 
        columns={columns} 
        data={subjectsList} 
        pageCount={pageCount} 
        pagination={pagination} 
        setPagination={setPagination} 
        isLoading={isLoadingSubjects} 
      />

      {/* Modals */}
      <CreateSubjectModal 
        isOpen={isCreateOpen} 
        onClose={() => setIsCreateOpen(false)} 
        departments={departments}
      />
      
      <EditSubjectModal 
        isOpen={!!editSubject} 
        onClose={() => setEditSubject(null)} 
        subject={editSubject}
        departments={departments}
      />

      <ConfirmationDialog 
        isOpen={!!deleteSubject}
        onClose={() => setDeleteSubject(null)}
        onConfirm={() => deleteSubject && deleteMutation.mutate(deleteSubject.id)}
        title="Delete Subject"
        description={`Are you sure you want to delete ${deleteSubject?.subject_name}? This action cannot be undone.`}
        variant="destructive"
        confirmText="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
