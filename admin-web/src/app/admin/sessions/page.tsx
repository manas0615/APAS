"use client";

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { adminService } from '@/services/adminService';
import { DataTable } from '@/components/shared/DataTable';
import { SearchBar } from '@/components/shared/SearchBar';
import { FilterBar } from '@/components/shared/FilterBar';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, CalendarClock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDebounce } from '@/hooks/useDebounce';

export default function SessionsPage() {
  const router = useRouter();
  
  // State
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('all');
  const [classId, setClassId] = useState('all');
  const [semester, setSemester] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const debouncedSearch = useDebounce(search, 500);

  // Queries
  const { data: sessionsData, isLoading } = useQuery({
    queryKey: ['admin-sessions', pagination, debouncedSearch, departmentId, classId, semester, statusFilter],
    queryFn: () => adminService.getSessionsHistory({
      page: pagination.pageIndex + 1,
      page_size: pagination.pageSize,
      search: debouncedSearch || undefined,
      department_id: departmentId !== 'all' ? departmentId : undefined,
      class_id: classId !== 'all' ? classId : undefined,
      semester: semester !== 'all' ? parseInt(semester) : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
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
  const semOptions = [1,2,3,4,5,6,7,8].map(s => ({ label: `Semester ${s}`, value: s.toString() }));
  const statusOptions = [
    { label: 'Active/Live', value: 'ACTIVE' },
    { label: 'Completed', value: 'COMPLETED' }
  ];

  const sessions = sessionsData?.items || [];
  const total = sessionsData?.total || 0;
  const pageCount = sessionsData?.total_pages || 0;

  // Columns
  const columns = [
    {
      accessorKey: 'subject_name',
      header: 'Subject & Academic Context',
      cell: ({ row }: any) => {
        const d = row.original;
        return (
          <div>
            <div className="font-medium text-slate-900">{d.subject_name}</div>
            <div className="text-xs text-slate-500">
              {d.department_name || 'No Dept'} | Sem {d.semester || '-'} | Div {d.division || '-'}
            </div>
          </div>
        );
      }
    },
    {
      accessorKey: 'classroom',
      header: 'Classroom',
      cell: ({ row }: any) => (
        <span className="text-slate-700 font-medium">
          {row.original.classroom || 'N/A'}
        </span>
      )
    },
    {
      accessorKey: 'timing',
      header: 'Timing',
      cell: ({ row }: any) => {
        const d = row.original;
        const started = new Date(d.started_at);
        const ended = d.ended_at ? new Date(d.ended_at) : null;
        return (
          <div>
            <div className="text-sm font-medium text-slate-800">
              {started.toLocaleDateString()}
            </div>
            <div className="text-xs text-slate-500">
              {started.toLocaleTimeString()} - {ended ? ended.toLocaleTimeString() : 'Active'}
            </div>
          </div>
        );
      }
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: any) => {
        const d = row.original;
        const isActive = !d.ended_at;
        return (
          <StatusBadge 
            active={isActive} 
            activeLabel="Live"
            inactiveLabel="Completed"
          />
        );
      }
    },
    {
      accessorKey: 'attendance',
      header: 'Attendance',
      cell: ({ row }: any) => {
        const d = row.original;
        const present = d.present_count + d.late_count;
        const total = present + d.absent_count;
        return (
          <div>
            <div className="text-sm font-medium text-slate-800">
              {present} / {total}
            </div>
            <div className="text-xs text-slate-500">
              {d.attendance_percentage?.toFixed(1)}% Present
            </div>
          </div>
        );
      }
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => {
        const d = row.original;
        return (
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/admin/sessions/${d.session_id}`)}
          >
            <FileText className="w-4 h-4 mr-1" />
            Audit
          </Button>
        );
      }
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Session Audit Center</h1>
          <p className="text-slate-500">Review attendance sessions and investigate fraud alerts globally.</p>
        </div>
        <div className="bg-white p-3 rounded-xl border shadow-sm flex items-center gap-3">
            <div className="bg-purple-50 p-2 rounded-lg">
              <CalendarClock className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <div className="text-sm font-medium text-slate-500">Total Sessions</div>
              <div className="text-xl font-bold text-slate-900">{total}</div>
            </div>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <CardTitle>Session History</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <SearchBar 
                value={search} 
                onChange={setSearch} 
                placeholder="Search Subject or Faculty..." 
                className="w-full sm:w-[250px]"
              />
              <FilterBar 
                options={deptOptions} 
                value={departmentId} 
                onChange={setDepartmentId} 
                placeholder="Department" 
              />
              <FilterBar 
                options={semOptions} 
                value={semester} 
                onChange={setSemester} 
                placeholder="Semester" 
              />
              <FilterBar 
                options={classOptions} 
                value={classId} 
                onChange={setClassId} 
                placeholder="Class" 
              />
              <FilterBar 
                options={statusOptions} 
                value={statusFilter} 
                onChange={setStatusFilter} 
                placeholder="Status" 
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <DataTable
            columns={columns}
            data={sessions}
            pageCount={pageCount}
            pagination={pagination}
            setPagination={setPagination}
            isLoading={isLoading}
          />
        </CardContent>
      </Card>
    </div>
  );
}
