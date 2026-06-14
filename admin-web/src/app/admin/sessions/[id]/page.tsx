"use client";

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle2, XCircle, AlertTriangle, Clock } from 'lucide-react';
import { DataTable } from '@/components/shared/DataTable';

export default function SessionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;

  const [activeTab, setActiveTab] = useState<'overview' | 'present' | 'absent' | 'fraud'>('overview');

  // Queries
  const { data: reportData, isLoading: isReportLoading } = useQuery({
    queryKey: ['session-report', sessionId],
    queryFn: () => adminService.getSessionDetails(sessionId),
  });

  const { data: liveData, isLoading: isLiveLoading } = useQuery({
    queryKey: ['session-live', sessionId],
    queryFn: () => adminService.getSessionLive(sessionId),
  });

  const { data: absentData, isLoading: isAbsentLoading } = useQuery({
    queryKey: ['session-absent', sessionId],
    queryFn: () => adminService.getSessionAbsent(sessionId),
  });

  const { data: fraudData, isLoading: isFraudLoading } = useQuery({
    queryKey: ['session-fraud', sessionId],
    queryFn: () => adminService.getSessionFraudLogs(sessionId),
  });

  if (isReportLoading) return <div className="p-8 text-center">Loading session details...</div>;

  const report = reportData?.data;
  if (!report) return <div className="p-8 text-center text-red-500">Failed to load session details.</div>;

  const presentStudents = liveData?.data?.students || [];
  const absentStudents = absentData?.data || [];
  const fraudLogs = fraudData?.data || [];

  const tabClasses = (tab: string) => 
    `px-4 py-2 font-medium text-sm rounded-t-lg border-b-2 transition-colors ${
      activeTab === tab 
        ? 'border-blue-600 text-blue-600 bg-blue-50' 
        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
    }`;

  const renderOverview = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-slate-500 font-medium">Expected Students</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{report.expected_count}</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-slate-500 font-medium">Present</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">{report.present_count + report.late_count}</div>
          <div className="text-xs text-slate-500 mt-1">{report.late_count} marked late</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-slate-500 font-medium">Absent</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">{report.absent_count}</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-slate-500 font-medium flex items-center gap-1">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            Fraud Attempts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-600">{report.fraud_attempts}</div>
        </CardContent>
      </Card>
    </div>
  );

  const presentColumns = [
    {
      accessorKey: 'student_name',
      header: 'Student',
      cell: ({ row }: any) => (
        <div>
          <div className="font-medium text-slate-900">{row.original.student_name}</div>
          <div className="text-xs text-slate-500">{row.original.prn} | Roll: {row.original.roll_number || 'N/A'}</div>
        </div>
      )
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: any) => (
        <StatusBadge 
          active={row.original.status === 'ON_TIME'} 
          activeLabel="On Time"
          inactiveLabel="Late"
        />
      )
    },
    {
      accessorKey: 'marked_at',
      header: 'Time',
      cell: ({ row }: any) => new Date(row.original.marked_at).toLocaleTimeString()
    },
    {
      accessorKey: 'method',
      header: 'Method',
      cell: ({ row }: any) => <span className="font-mono text-xs">{row.original.method}</span>
    }
  ];

  const absentColumns = [
    {
      accessorKey: 'student_name',
      header: 'Student',
      cell: ({ row }: any) => (
        <div>
          <div className="font-medium text-slate-900">{row.original.student_name}</div>
          <div className="text-xs text-slate-500">{row.original.prn} | Roll: {row.original.roll_number || 'N/A'}</div>
        </div>
      )
    },
    {
      accessorKey: 'overall_attendance_percentage',
      header: 'Overall Attendance',
      cell: ({ row }: any) => (
        <span className={row.original.overall_attendance_percentage < 75 ? 'text-red-600 font-bold' : ''}>
          {row.original.overall_attendance_percentage.toFixed(1)}%
        </span>
      )
    }
  ];

  const fraudColumns = [
    {
      accessorKey: 'logged_at',
      header: 'Time',
      cell: ({ row }: any) => new Date(row.original.logged_at).toLocaleTimeString()
    },
    {
      accessorKey: 'student_name',
      header: 'Student',
      cell: ({ row }: any) => (
        <div>
          <div className="font-medium text-slate-900">{row.original.student_name || 'Unknown'}</div>
          <div className="text-xs text-slate-500">{row.original.prn || ''} {row.original.roll_number ? `| Roll: ${row.original.roll_number}` : ''}</div>
        </div>
      )
    },
    {
      accessorKey: 'fraud_type',
      header: 'Type',
      cell: ({ row }: any) => (
        <div className="flex items-center gap-1 text-orange-600 font-medium text-sm">
          <AlertTriangle className="w-4 h-4" />
          {row.original.fraud_type}
        </div>
      )
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }: any) => <span className="text-sm text-slate-600">{row.original.description}</span>
    },
    {
      accessorKey: 'attempt_status',
      header: 'Result',
      cell: ({ row }: any) => (
        <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded">
          {row.original.attempt_status}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => router.push('/admin/sessions')} className="p-2">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Session Audit</h1>
          <p className="text-slate-500">Detailed view of attendance and security events.</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <div className="text-sm text-slate-500">Subject</div>
              <div className="font-medium">{report.subject}</div>
            </div>
            <div>
              <div className="text-sm text-slate-500">Faculty</div>
              <div className="font-medium">{report.faculty_name}</div>
            </div>
            <div>
              <div className="text-sm text-slate-500">Academic Context</div>
              <div className="font-medium">{report.department_name || '-'} | Sem {report.semester || '-'} {report.division || ''}</div>
            </div>
            <div>
              <div className="text-sm text-slate-500">Classroom & Time</div>
              <div className="font-medium">{report.classroom || 'N/A'}</div>
              <div className="text-xs text-slate-500">{new Date(report.started_at).toLocaleString()}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="border-b border-slate-200">
        <div className="flex space-x-2">
          <button onClick={() => setActiveTab('overview')} className={tabClasses('overview')}>Overview</button>
          <button onClick={() => setActiveTab('present')} className={tabClasses('present')}>
            <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Present ({report.present_count + report.late_count})</span>
          </button>
          <button onClick={() => setActiveTab('absent')} className={tabClasses('absent')}>
            <span className="flex items-center gap-1"><XCircle className="w-4 h-4" /> Absent ({report.absent_count})</span>
          </button>
          <button onClick={() => setActiveTab('fraud')} className={tabClasses('fraud')}>
            <span className="flex items-center gap-1"><AlertTriangle className="w-4 h-4" /> Fraud Logs ({report.fraud_attempts})</span>
          </button>
        </div>
      </div>

      <div className="pt-4">
        {activeTab === 'overview' && renderOverview()}
        
        {activeTab === 'present' && (
          <Card>
            <CardHeader><CardTitle>Present Students</CardTitle></CardHeader>
            <CardContent>
              {isLiveLoading ? <div>Loading...</div> : (
                <DataTable
                  columns={presentColumns}
                  data={presentStudents}
                  pageCount={1}
                  pagination={{ pageIndex: 0, pageSize: presentStudents.length || 10 }}
                />
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'absent' && (
          <Card>
            <CardHeader><CardTitle>Absent Students</CardTitle></CardHeader>
            <CardContent>
              {isAbsentLoading ? <div>Loading...</div> : (
                <DataTable
                  columns={absentColumns}
                  data={absentStudents}
                  pageCount={1}
                  pagination={{ pageIndex: 0, pageSize: absentStudents.length || 10 }}
                />
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'fraud' && (
          <Card>
            <CardHeader><CardTitle>Fraud Investigation Logs</CardTitle></CardHeader>
            <CardContent>
              {isFraudLoading ? <div>Loading...</div> : (
                <DataTable
                  columns={fraudColumns}
                  data={fraudLogs}
                  pageCount={1}
                  pagination={{ pageIndex: 0, pageSize: fraudLogs.length || 10 }}
                />
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
