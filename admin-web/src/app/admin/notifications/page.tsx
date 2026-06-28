"use client";

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataTable } from '@/components/shared/DataTable';
import { SearchBar } from '@/components/shared/SearchBar';
import { FilterBar } from '@/components/shared/FilterBar';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, AlertCircle, Info, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/useDebounce';
import { apiClient } from '@/lib/api/client';

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  
  // State
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [readFilter, setReadFilter] = useState('all');
  
  const debouncedSearch = useDebounce(search, 500);

  // Queries
  const { data: notificationsData, isLoading } = useQuery({
    queryKey: ['admin_notifications', pagination, debouncedSearch, typeFilter, severityFilter, readFilter],
    queryFn: async () => {
      const res = await apiClient.get('/api/v1/admin/notifications', {
        params: {
          skip: pagination.pageIndex * pagination.pageSize,
          limit: pagination.pageSize,
          search: debouncedSearch || undefined,
          type_filter: typeFilter !== 'all' ? typeFilter : undefined,
          severity_filter: severityFilter !== 'all' ? severityFilter : undefined,
          is_read: readFilter !== 'all' ? readFilter === 'read' : undefined,
        }
      });
      return res.data;
    },
  });

  const typeOptions = [
    { label: 'Early Warning', value: 'EARLY_WARNING' },
    { label: 'Fraud Alert', value: 'FRAUD_ALERT' },
    { label: 'System', value: 'SYSTEM' },
    { label: 'Device Revoked', value: 'DEVICE_REVOKED' },
  ];

  const severityOptions = [
    { label: 'Critical', value: 'CRITICAL' },
    { label: 'Warning', value: 'WARNING' },
    { label: 'Info', value: 'INFO' }
  ];

  const readOptions = [
    { label: 'Unread', value: 'unread' },
    { label: 'Read', value: 'read' }
  ];

  const notifications = notificationsData?.data || [];
  const total = notificationsData?.total || 0;
  const pageCount = Math.ceil(total / pagination.pageSize);

  const markAllReadMutation = useMutation({
    mutationFn: () => apiClient.post('/api/v1/notifications/read_all'),
    onSuccess: () => {
      toast.success('All notifications marked as read');
      queryClient.invalidateQueries({ queryKey: ['admin_notifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin_unread_count'] });
    }
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => apiClient.post(`/api/v1/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_notifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin_unread_count'] });
    }
  });

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return <ShieldAlert className="h-5 w-5 text-red-600" />;
      case 'WARNING': return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      default: return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return <Badge variant="destructive">CRITICAL</Badge>;
      case 'WARNING': return <Badge variant="secondary" className="bg-amber-500 text-white">WARNING</Badge>;
      default: return <Badge variant="default" className="bg-blue-500">INFO</Badge>;
    }
  };

  // Columns
  const columns = [
    {
      accessorKey: 'title',
      header: 'Notification',
      cell: ({ row }: any) => {
        const n = row.original;
        return (
          <div className="flex items-start gap-3">
            <div className="mt-1">{getSeverityIcon(n.severity)}</div>
            <div>
              <div className={`font-medium ${!n.is_read ? 'text-slate-900 font-bold' : 'text-slate-700'}`}>{n.title}</div>
              <div className="text-sm text-slate-500 line-clamp-1">{n.message}</div>
              <div className="text-xs text-slate-400 mt-1">{new Date(n.created_at).toLocaleString()}</div>
            </div>
          </div>
        );
      }
    },
    {
      accessorKey: 'notification_type',
      header: 'Type',
      cell: ({ row }: any) => <span className="text-sm text-slate-600">{row.original.notification_type}</span>
    },
    {
      accessorKey: 'severity',
      header: 'Severity',
      cell: ({ row }: any) => getSeverityBadge(row.original.severity)
    },
    {
      accessorKey: 'is_read',
      header: 'Status',
      cell: ({ row }: any) => (
        <span className={`text-xs px-2 py-1 rounded-full ${row.original.is_read ? 'bg-slate-100 text-slate-600' : 'bg-blue-100 text-blue-700 font-medium'}`}>
          {row.original.is_read ? 'Read' : 'Unread'}
        </span>
      )
    },
    {
      id: 'actions',
      cell: ({ row }: any) => {
        const n = row.original;
        if (n.is_read) return null;
        return (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => markReadMutation.mutate(n.id)}
            disabled={markReadMutation.isPending}
            className="text-xs text-indigo-600 hover:text-indigo-800"
          >
            Mark Read
          </Button>
        );
      }
    }
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bell className="h-6 w-6 text-indigo-600" />
            Institutional Notifications
          </h1>
          <p className="text-slate-500 mt-1">Platform-wide alerts, early warnings, and system events.</p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => markAllReadMutation.mutate()}
          disabled={markAllReadMutation.isPending || notifications.every((n: any) => n.is_read)}
        >
          Mark All Read
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3 border-b border-slate-100">
          <div className="flex flex-col md:flex-row justify-between gap-4">
            <div className="w-full md:w-1/3">
              <SearchBar 
                value={search} 
                onChange={setSearch} 
                placeholder="Search notifications..." 
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <FilterBar 
                value={typeFilter} 
                onChange={setTypeFilter} 
                options={typeOptions} 
                placeholder="All Types" 
              />
              <FilterBar 
                value={severityFilter} 
                onChange={setSeverityFilter} 
                options={severityOptions} 
                placeholder="All Severities" 
              />
              <FilterBar 
                value={readFilter} 
                onChange={setReadFilter} 
                options={readOptions} 
                placeholder="All Status" 
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable 
            columns={columns} 
            data={notifications} 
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
