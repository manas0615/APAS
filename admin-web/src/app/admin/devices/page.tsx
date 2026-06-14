"use client";

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { DataTable } from '@/components/shared/DataTable';
import { SearchBar } from '@/components/shared/SearchBar';
import { FilterBar } from '@/components/shared/FilterBar';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Smartphone, ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/useDebounce';

export default function DevicesPage() {
  const queryClient = useQueryClient();
  
  // State
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('all');
  const [classId, setClassId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  
  const debouncedSearch = useDebounce(search, 500);

  // Queries
  const { data: devicesData, isLoading } = useQuery({
    queryKey: ['devices', pagination, debouncedSearch, departmentId, classId, statusFilter],
    queryFn: () => adminService.getDevices({
      skip: pagination.pageIndex * pagination.pageSize,
      limit: pagination.pageSize,
      search: debouncedSearch || undefined,
      department_id: departmentId !== 'all' ? departmentId : undefined,
      class_id: classId !== 'all' ? classId : undefined,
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
  const statusOptions = [
    { label: 'Active', value: 'active' },
    { label: 'Revoked', value: 'revoked' }
  ];

  const devices = devicesData?.data || [];
  const total = devicesData?.total || 0;
  const pageCount = Math.ceil(total / pagination.pageSize);

  // Mutations
  const revokeMutation = useMutation({
    mutationFn: (id: string) => adminService.revokeDevice(id),
    onSuccess: () => {
      toast.success('Device revoked successfully');
      queryClient.invalidateQueries({ queryKey: ['devices'] });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || 'Failed to revoke device');
    }
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) => adminService.restoreDevice(id),
    onSuccess: () => {
      toast.success('Device restored successfully');
      queryClient.invalidateQueries({ queryKey: ['devices'] });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || 'Failed to restore device');
    }
  });

  // Columns
  const columns = [
    {
      accessorKey: 'student_name',
      header: 'Student',
      cell: ({ row }: any) => {
        const d = row.original;
        return (
          <div>
            <div className="font-medium text-slate-900">{d.student_name}</div>
            <div className="text-xs text-slate-500">{d.student_prn} | Roll: {d.roll_number || 'N/A'}</div>
          </div>
        );
      }
    },
    {
      accessorKey: 'academic_context',
      header: 'Academic Context',
      cell: ({ row }: any) => {
        const d = row.original;
        return (
          <div>
            <div className="font-medium text-slate-800">{d.class_name || 'No Class'}</div>
            <div className="text-xs text-slate-500">{d.department_name || 'No Department'}</div>
          </div>
        );
      }
    },
    {
      accessorKey: 'device_info',
      header: 'Device',
      cell: ({ row }: any) => {
        const d = row.original;
        return (
          <div>
            <div className="font-mono text-xs bg-slate-100 p-1 rounded border inline-block">{d.device_uuid}</div>
            <div className="text-xs text-slate-500 mt-1 uppercase">{d.platform}</div>
          </div>
        );
      }
    },
    {
      accessorKey: 'registered_at',
      header: 'Registered',
      cell: ({ row }: any) => {
        const date = new Date(row.original.registered_at);
        return (
          <div className="text-sm">
            {date.toLocaleDateString()} <span className="text-slate-500 text-xs">{date.toLocaleTimeString()}</span>
          </div>
        );
      }
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }: any) => (
        <StatusBadge 
          active={row.original.is_active} 
          activeLabel="Active"
          inactiveLabel="Revoked"
        />
      )
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => {
        const device = row.original;
        const isRevoked = !device.is_active;

        return (
          <div className="flex gap-2">
            {isRevoked ? (
              <Button
                variant="outline"
                size="sm"
                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                onClick={() => restoreMutation.mutate(device.id)}
                disabled={restoreMutation.isPending}
              >
                <ShieldCheck className="w-4 h-4 mr-1" />
                Restore
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                onClick={() => {
                  if (confirm('Are you sure you want to revoke this device? The student will be forced to log out and re-register.')) {
                    revokeMutation.mutate(device.id);
                  }
                }}
                disabled={revokeMutation.isPending}
              >
                <ShieldAlert className="w-4 h-4 mr-1" />
                Revoke
              </Button>
            )}
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Device Registry</h1>
          <p className="text-slate-500">Monitor and manage registered student devices to prevent attendance fraud.</p>
        </div>
        <div className="bg-white p-3 rounded-xl border shadow-sm flex items-center gap-3">
            <div className="bg-blue-50 p-2 rounded-lg">
              <Smartphone className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <div className="text-sm font-medium text-slate-500">Total Devices</div>
              <div className="text-xl font-bold text-slate-900">{total}</div>
            </div>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <CardTitle>Registered Devices</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <SearchBar 
                value={search} 
                onChange={setSearch} 
                placeholder="Search by Name, Roll No, PRN, UUID..." 
                className="w-full sm:w-[300px]"
              />
              <FilterBar 
                options={deptOptions} 
                value={departmentId} 
                onChange={setDepartmentId} 
                placeholder="Department" 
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
            data={devices}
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
