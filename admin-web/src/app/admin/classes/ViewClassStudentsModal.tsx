"use client";

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTable } from '@/components/shared/DataTable';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ViewClassStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  classId: string;
  className: string;
}

export function ViewClassStudentsModal({ isOpen, onClose, classId, className }: ViewClassStudentsModalProps) {
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const { data: studentsData, isLoading } = useQuery({
    queryKey: ['classStudents', classId],
    queryFn: () => adminService.getClassStudents(classId),
    enabled: isOpen && !!classId,
  });

  const students = studentsData?.data || [];
  const total = students.length;
  const pageCount = Math.ceil(total / pagination.pageSize);

  const paginatedStudents = students.slice(
    pagination.pageIndex * pagination.pageSize,
    (pagination.pageIndex + 1) * pagination.pageSize
  );

  const columns = [
    { accessorKey: 'prn', header: 'PRN' },
    { accessorKey: 'full_name', header: 'Name' },
    { accessorKey: 'email', header: 'Email' },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }: any) => <StatusBadge active={row.original.is_active} />,
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Students in {className}</DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-auto mt-4">
          <DataTable
            columns={columns}
            data={paginatedStudents}
            pageCount={pageCount}
            pagination={pagination}
            onPaginationChange={setPagination}
            isLoading={isLoading}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
