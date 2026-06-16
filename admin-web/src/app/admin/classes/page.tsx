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
import { Users, GraduationCap, Building2, Plus, Edit, Trash2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { CreateClassModal } from './CreateClassModal';
import { EditClassModal } from './EditClassModal';
import { ViewClassStudentsModal } from './ViewClassStudentsModal';
import { Checkbox } from '@/components/ui/checkbox';

export default function ClassesPage() {
  const queryClient = useQueryClient();
  
  // State
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [academicYearFilter, setAcademicYearFilter] = useState('all');
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  
  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [editClass, setEditClass] = useState<any>(null);
  const [deleteClass, setDeleteClass] = useState<any>(null);
  const [viewStudentsClass, setViewStudentsClass] = useState<any>(null);

  // Queries
  const { data: classesData, isLoading: isLoadingClasses } = useQuery({
    queryKey: ['classes'],
    queryFn: () => adminService.getClasses(),
  });

  const { data: departmentsResponse } = useQuery({
    queryKey: ['departments'],
    queryFn: () => adminService.getDepartments(),
  });

  const departments = departmentsResponse?.data || [];
  const allClasses = classesData?.data || [];

  // Derived state & Filtering
  const deptOptions = departments.map((d: any) => ({ label: d.name, value: d.id }));
  const uniqueSemesters = Array.from(new Set(allClasses.map((c: any) => c.semester))).sort();
  const semesterOptions = uniqueSemesters.map(s => ({ label: `Semester ${s}`, value: String(s) }));
  
  const uniqueAcademicYears = Array.from(new Set(allClasses.map((c: any) => c.academic_year))).sort().reverse();
  const academicYearOptions = uniqueAcademicYears.map(ay => ({ label: ay as string, value: ay as string }));

  let filteredClasses = allClasses.filter((c: any) => {
    const matchesDept = departmentId === 'all' || c.department_id === departmentId;
    const matchesSem = semesterFilter === 'all' || String(c.semester) === semesterFilter;
    const matchesAy = academicYearFilter === 'all' || c.academic_year === academicYearFilter;
    const matchesSearch = search === '' || 
      (c.display_name && c.display_name.toLowerCase().includes(search.toLowerCase())) ||
      c.division.toLowerCase().includes(search.toLowerCase());
    return matchesDept && matchesSem && matchesAy && matchesSearch;
  });

  const total = filteredClasses.length;
  const pageCount = Math.ceil(total / pagination.pageSize);
  
  // Pagination slice
  const paginatedClasses = filteredClasses.slice(
    pagination.pageIndex * pagination.pageSize,
    (pagination.pageIndex + 1) * pagination.pageSize
  );

  // Mutations
  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteClass(id),
    onSuccess: () => {
      toast.success('Class deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      setDeleteClass(null);
    },
    onError: (error: any) => {
      const msg = error.response?.data?.detail || 'Failed to delete class. It may have existing students or sessions.';
      toast.error(msg);
    }
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => adminService.bulkDeleteClasses(ids),
    onSuccess: (res: any) => {
      setRowSelection({});
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success(`Successfully deleted ${res.deleted_count} classes`);
    },
    onError: (error: any) => {
      const message = error.response?.data?.detail || 'Failed to bulk delete classes';
      toast.error(message);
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
    { 
      accessorKey: 'display_name', 
      header: 'Class Name',
      cell: ({ row }: any) => {
        return <div className="font-medium">{row.original.display_name || `Semester ${row.original.semester} - ${row.original.division} (${row.original.academic_year})`}</div>;
      }
    },
    {
      accessorKey: 'department_id',
      header: 'Department',
      cell: ({ row }: any) => {
        const dept = departments.find((d: any) => d.id === row.original.department_id);
        return <div>{dept ? dept.name : 'Unknown'}</div>;
      }
    },
    { accessorKey: 'semester', header: 'Semester' },
    { accessorKey: 'division', header: 'Division' },
    { accessorKey: 'academic_year', header: 'Academic Year' },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => (
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2 text-indigo-600 border-indigo-200 hover:bg-indigo-50"
            onClick={() => setViewStudentsClass(row.original)}
            title="View Students"
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2 text-blue-600 border-blue-200 hover:bg-blue-50"
            onClick={() => setEditClass(row.original)}
            title="Edit Class"
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2 text-red-600 border-red-200 hover:bg-red-50"
            onClick={() => setDeleteClass(row.original)}
            title="Delete Class"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  // Stats
  const activeClasses = allClasses.length; // Classes don't have an is_active flag in DB currently, assume all are active
  const currentAcademicYear = uniqueAcademicYears.length > 0 ? uniqueAcademicYears[0] : '-';
  const currentYearClasses = allClasses.filter((c: any) => c.academic_year === currentAcademicYear).length;
  const coveredDepts = new Set(allClasses.map((c: any) => c.department_id)).size;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Classes</h2>
          <p className="text-muted-foreground">Manage academic classes and divisions.</p>
        </div>
        <div className="flex items-center gap-2">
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
          {filteredClasses.length > 0 && Object.keys(rowSelection).filter(k => rowSelection[k]).length === 0 && (
            <Button variant="secondary" onClick={() => {
              const newSelection: Record<string, boolean> = {};
              filteredClasses.forEach((c: any) => {
                if (c.id) newSelection[c.id] = true;
              });
              setRowSelection(newSelection);
            }}>
              Select All
            </Button>
          )}
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Class
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Total Classes</CardTitle>
            <GraduationCap className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{allClasses.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Active Classes</CardTitle>
            <GraduationCap className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeClasses}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Current Academic Year</CardTitle>
            <Users className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentYearClasses}</div>
            <p className="text-xs text-muted-foreground">{String(currentAcademicYear)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Departments Covered</CardTitle>
            <Building2 className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{coveredDepts}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <SearchBar 
              value={search} 
              onChange={(val) => { setSearch(val); setPagination({ ...pagination, pageIndex: 0 }); }} 
              placeholder="Search classes..." 
              className="w-full md:w-72"
            />
            <div className="flex flex-wrap gap-2">
              <FilterBar
                placeholder="Department"
                value={departmentId}
                onChange={(val) => { setDepartmentId(val); setPagination({ ...pagination, pageIndex: 0 }); }}
                options={deptOptions}
              />
              <FilterBar
                placeholder="Semester"
                value={semesterFilter}
                onChange={(val) => { setSemesterFilter(val); setPagination({ ...pagination, pageIndex: 0 }); }}
                options={semesterOptions}
              />
              <FilterBar
                placeholder="Academic Year"
                value={academicYearFilter}
                onChange={(val) => { setAcademicYearFilter(val); setPagination({ ...pagination, pageIndex: 0 }); }}
                options={academicYearOptions}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={paginatedClasses}
            pageCount={pageCount}
            pagination={pagination}
            onPaginationChange={setPagination}
            isLoading={isLoadingClasses}
            rowSelection={rowSelection}
            onRowSelectionChange={setRowSelection}
            getRowId={(row: any) => row.id}
          />
        </CardContent>
      </Card>

      <CreateClassModal 
        isOpen={isCreateOpen} 
        onClose={() => setIsCreateOpen(false)} 
        departments={departments}
      />
      
      {editClass && (
        <EditClassModal
          isOpen={true}
          onClose={() => setEditClass(null)}
          classData={editClass}
          departments={departments}
        />
      )}

      {viewStudentsClass && (
        <ViewClassStudentsModal
          isOpen={true}
          onClose={() => setViewStudentsClass(null)}
          classId={viewStudentsClass.id}
          className={viewStudentsClass.display_name || `Semester ${viewStudentsClass.semester} - ${viewStudentsClass.division}`}
        />
      )}

      <ConfirmationDialog
        isOpen={!!deleteClass}
        onClose={() => setDeleteClass(null)}
        onConfirm={() => deleteClass && deleteMutation.mutate(deleteClass.id)}
        title="Delete Class"
        description={`Are you sure you want to delete the class "${deleteClass?.display_name || 'this class'}"? This action cannot be undone and will fail if the class has students or attendance sessions.`}
        confirmText="Delete"
        variant="destructive"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmationDialog
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        onConfirm={() => {
          const selectedIds = Object.keys(rowSelection).filter(k => rowSelection[k]);
          bulkDeleteMutation.mutate(selectedIds);
          setIsBulkDeleteOpen(false);
        }}
        title="Bulk Delete Classes"
        description={`Are you sure you want to permanently delete ${Object.keys(rowSelection).filter(k => rowSelection[k]).length} selected classes? This action cannot be undone and will erase all related records.`}
        confirmText="Delete Selected"
        variant="destructive"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  );
}
