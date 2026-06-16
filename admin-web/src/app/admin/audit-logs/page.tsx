"use client";

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Download, Search, RefreshCw, ChevronLeft, ChevronRight, FilterX } from 'lucide-react';
import { toast } from 'sonner';

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [actionType, setActionType] = useState<string>('all');
  const [actorId, setActorId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const pageSize = 50;

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['audit-logs', page, actionType, actorId, startDate, endDate],
    queryFn: () => adminService.getAuditLogs({
      skip: (page - 1) * pageSize,
      limit: pageSize,
      ...(actionType !== 'all' && { action_type: actionType }),
      ...(actorId && { actor_id: actorId }),
      ...(startDate && { start_date: new Date(startDate).toISOString() }),
      ...(endDate && { end_date: new Date(endDate).toISOString() })
    }),
    refetchInterval: 30000, // 30 seconds
  });

  const handleExportCSV = () => {
    if (!data?.data || data.data.length === 0) {
      toast.error('No data to export');
      return;
    }
    
    try {
      const headers = ['Date', 'Action', 'Actor ID', 'Actor Role', 'Entity Type', 'Entity ID', 'Details'];
      const rows = data.data.map((log: any) => [
        new Date(log.logged_at).toISOString().replace('T', ' ').substring(0, 19),
        log.action_type,
        log.actor_id || 'SYSTEM',
        log.actor_role || 'SYSTEM',
        log.entity_type || 'N/A',
        log.entity_id || 'N/A',
        JSON.stringify(log.details || {}).replace(/"/g, '""')
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map((r: any) => `"${r.join('","')}"`)
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().replace(/[-:T.]/g, '').substring(0, 14);
      link.download = `audit_logs_${dateStr}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Export downloaded successfully');
    } catch (e) {
      toast.error('Failed to export CSV');
    }
  };

  const clearFilters = () => {
    setActionType('all');
    setActorId('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Audit Logs</h1>
          <p className="text-slate-500">View and export system-wide operational events and governance logs.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={handleExportCSV}>
            <Download className="w-4 h-4 mr-2" />
            Export Page CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters & Search</CardTitle>
          <CardDescription>Narrow down logs by specific criteria to track security events.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Action Type</label>
              <Select value={actionType} onValueChange={(v) => { setActionType(v || 'all'); setPage(1); }}>
                <SelectTrigger>
                  <SelectValue placeholder="All Actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="LOGIN">LOGIN</SelectItem>
                  <SelectItem value="LOGOUT">LOGOUT</SelectItem>
                  <SelectItem value="SESSION_START">SESSION_START</SelectItem>
                  <SelectItem value="SESSION_END">SESSION_END</SelectItem>
                  <SelectItem value="DEVICE_REGISTERED">DEVICE_REGISTERED</SelectItem>
                  <SelectItem value="DEVICE_RESTORED">DEVICE_RESTORED</SelectItem>
                  <SelectItem value="UPDATE_PROFILE">UPDATE_PROFILE</SelectItem>
                  <SelectItem value="BULK_IMPORT">BULK_IMPORT</SelectItem>
                  <SelectItem value="FRAUD_DETECTED">FRAUD_DETECTED</SelectItem>
                  <SelectItem value="PASSWORD_RESET">PASSWORD_RESET</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 lg:col-span-2">
              <label className="text-sm font-medium">Actor ID (UUID)</label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input 
                  placeholder="Paste user UUID..." 
                  className="pl-9"
                  value={actorId}
                  onChange={(e) => { setActorId(e.target.value); setPage(1); }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date</label>
              <Input 
                type="date" 
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">End Date</label>
              <div className="flex gap-2">
                <Input 
                  type="date" 
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
                />
                <Button variant="ghost" size="icon" onClick={clearFilters} title="Clear Filters">
                  <FilterX className="w-4 h-4 text-slate-500" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <div className="rounded-md border overflow-x-auto">
          <Table className="min-w-[800px]">
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="w-[180px]">Timestamp</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Actor Role</TableHead>
                <TableHead>Actor ID</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-slate-500">
                    Loading audit logs...
                  </TableCell>
                </TableRow>
              ) : data?.data?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-slate-500">
                    No audit logs found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                data?.data?.map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-sm font-mono text-slate-600">
                      {new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(log.logged_at))}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        {log.action_type}
                      </span>
                    </TableCell>
                    <TableCell>
                      {log.actor_role ? (
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                          log.actor_role === 'ADMIN' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                          log.actor_role === 'FACULTY' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {log.actor_role}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">SYSTEM</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500 truncate max-w-[120px]" title={log.actor_id}>
                      {log.actor_id ? `${log.actor_id.substring(0, 8)}...` : '-'}
                    </TableCell>
                    <TableCell className="text-xs">
                      {log.entity_type ? (
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-700">{log.entity_type}</span>
                          <span className="font-mono text-slate-500 truncate max-w-[100px]" title={log.entity_id}>{log.entity_id}</span>
                        </div>
                      ) : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[300px] max-h-20 overflow-y-auto">
                        {log.details ? (
                          <pre className="text-[10px] text-slate-600 bg-slate-50 p-2 rounded border break-words whitespace-pre-wrap">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        ) : '-'}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        
        {/* Pagination */}
        {data?.total > 0 && (
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <div className="text-sm text-slate-500">
              Showing <span className="font-medium">{data.skip + 1}</span> to <span className="font-medium">{Math.min(data.skip + data.limit, data.total)}</span> of{' '}
              <span className="font-medium">{data.total}</span> results
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              <div className="text-sm font-medium px-2">Page {page}</div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => p + 1)}
                disabled={page * pageSize >= data.total}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
