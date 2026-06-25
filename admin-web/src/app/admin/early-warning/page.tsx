'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { earlyWarningService, EarlyWarningAlert } from '@/services/earlyWarningService';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, AlertTriangle, Info, CheckCircle2, Search, ExternalLink, Activity } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function EarlyWarningPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<'active' | 'resolved' | 'all'>('active');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: alerts, isLoading } = useQuery({
    queryKey: ['early_warnings', statusFilter, severityFilter],
    queryFn: () => earlyWarningService.getAlerts({
      status: statusFilter === 'all' ? undefined : statusFilter,
      severity: severityFilter === 'all' ? undefined : severityFilter,
    }),
  });

  const resolveMutation = useMutation({
    mutationFn: (alertId: string) => earlyWarningService.resolveAlert(alertId, '00000000-0000-0000-0000-000000000000'), // Assuming dummy admin id, the backend extracts it from current_user
    onSuccess: () => {
      toast.success('Alert marked as resolved');
      queryClient.invalidateQueries({ queryKey: ['early_warnings'] });
    },
    onError: () => {
      toast.error('Failed to resolve alert');
    }
  });

  const filteredAlerts = alerts?.filter(alert => 
    !searchQuery || alert.alert_type.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const handleBulkResolve = () => {
    const activeAlerts = filteredAlerts.filter(a => !a.is_resolved);
    if (activeAlerts.length === 0) return;
    
    toast.promise(
      Promise.all(activeAlerts.map(a => earlyWarningService.resolveAlert(a.id, '00000000-0000-0000-0000-000000000000'))),
      {
        loading: 'Resolving alerts...',
        success: () => {
          queryClient.invalidateQueries({ queryKey: ['early_warnings'] });
          return 'All active alerts resolved!';
        },
        error: 'Failed to resolve some alerts'
      }
    );
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity?.toUpperCase()) {
      case 'CRITICAL':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800"><AlertCircle className="w-3 h-3 mr-1" /> Critical</span>;
      case 'HIGH':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800"><AlertTriangle className="w-3 h-3 mr-1" /> High</span>;
      case 'MEDIUM':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800"><Info className="w-3 h-3 mr-1" /> Medium</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"><Info className="w-3 h-3 mr-1" /> Low</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Early Warning Dashboard</h1>
        <p className="text-slate-500 mt-2">Identify and triage students at risk.</p>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
            <Input
              placeholder="Search alerts..."
              className="pl-9 w-[250px]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
          <Select value={severityFilter} onValueChange={(v: any) => setSeverityFilter(v)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severity</SelectItem>
              <SelectItem value="CRITICAL">Critical</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="LOW">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={handleBulkResolve} variant="outline" className="bg-slate-50">
          <CheckCircle2 className="mr-2 h-4 w-4 text-green-600" />
          Bulk Resolve Active
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Alerts</CardTitle>
          <CardDescription>Review and resolve predictive alerts triggered by the APAS engine.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAlerts.length === 0 ? (
                <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                  <p>No alerts found matching your criteria.</p>
                </div>
              ) : (
                filteredAlerts.map((alert: EarlyWarningAlert) => (
                  <div key={alert.id} className={`p-4 rounded-lg border ${alert.is_resolved ? 'bg-slate-50 border-slate-200 opacity-75' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-3">
                          {getSeverityBadge(alert.severity)}
                          <span className="font-semibold text-slate-900">{alert.alert_type.replace('_', ' ')}</span>
                          {alert.is_resolved && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600">
                              Resolved
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-500 mt-2">
                          <span className="font-medium text-slate-700">Details: </span> 
                          {JSON.stringify(alert.details)}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Generated: {new Date(alert.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex flex-col space-y-2">
                        {!alert.is_resolved && (
                          <Button 
                            size="sm" 
                            variant="default"
                            onClick={() => resolveMutation.mutate(alert.id)}
                            disabled={resolveMutation.isPending}
                          >
                            Mark as Resolved
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => window.location.href=`/admin/students/${alert.student_id}`}>
                          <ExternalLink className="mr-2 h-3 w-3" /> View Student
                        </Button>
                        <Button size="sm" variant="outline" className="text-indigo-600 border-indigo-200 hover:bg-indigo-50">
                          <Activity className="mr-2 h-3 w-3" /> Attendance History
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
