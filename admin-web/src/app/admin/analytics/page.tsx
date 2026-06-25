'use client';

import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsService } from '@/services/analyticsService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Calendar, Filter, Smartphone, QrCode } from 'lucide-react';

const DATE_PRESETS = [
  { label: 'This Week', value: 'this_week' },
  { label: 'Last 30 Days', value: 'last_30_days' },
  { label: 'This Semester', value: 'this_semester' },
  { label: 'Academic Year', value: 'academic_year' },
];

export default function AnalyticsPage() {
  const [datePreset, setDatePreset] = useState('this_semester');

  // Compute start_date based on preset (rough approximation for demo)
  const queryParams = useMemo(() => {
    let start_date;
    const today = new Date();
    
    if (datePreset === 'this_week') {
      const d = new Date(today);
      d.setDate(d.getDate() - d.getDay()); // Start of week (Sunday)
      start_date = d.toISOString().split('T')[0];
    }
    else if (datePreset === 'last_30_days') {
      const d = new Date(today);
      d.setDate(d.getDate() - 30);
      start_date = d.toISOString().split('T')[0];
    }
    else if (datePreset === 'this_semester') {
      const d = new Date(today);
      d.setDate(d.getDate() - 120);
      start_date = d.toISOString().split('T')[0];
    }
    else if (datePreset === 'academic_year') {
      const d = new Date(today);
      d.setDate(d.getDate() - 365);
      start_date = d.toISOString().split('T')[0];
    }
    
    return { start_date };
  }, [datePreset]);

  const { data: instMetrics, isLoading: instLoading } = useQuery({
    queryKey: ['analytics_inst', queryParams],
    queryFn: () => analyticsService.getInstitutionalMetrics(queryParams),
  });

  const { data: deptMetrics, isLoading: deptLoading } = useQuery({
    queryKey: ['analytics_dept', queryParams],
    queryFn: () => analyticsService.getDepartmentMetrics(queryParams),
  });

  const { data: subMetrics, isLoading: subLoading } = useQuery({
    queryKey: ['analytics_sub', queryParams],
    queryFn: () => analyticsService.getSubjectMetrics(queryParams),
  });

  const isLoading = instLoading || deptLoading || subLoading;

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const qrCount = instMetrics?.qr_count || 0;
  const bleCount = instMetrics?.ble_count || 0;
  const totalMethod = qrCount + bleCount || 1;

  const methodData = [
    { name: 'QR Code', value: qrCount, color: '#3b82f6' },
    { name: 'BLE Beacon', value: bleCount, color: '#10b981' }
  ];

  return (
    <div className="space-y-8 pb-8">
      {/* Header & Filters */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Analytics</h1>
          <p className="text-slate-500 mt-1">Deep dive into institutional attendance metrics.</p>
        </div>

        <div className="flex items-center space-x-3 bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
          <Filter className="h-4 w-4 text-slate-500 ml-2" />
          <Select value={datePreset} onValueChange={(v: any) => setDatePreset(v)}>
            <SelectTrigger className="w-[180px] border-none shadow-none focus:ring-0">
              <SelectValue placeholder="Select Date Range" />
            </SelectTrigger>
            <SelectContent>
              {DATE_PRESETS.map((preset) => (
                <SelectItem key={preset.value} value={preset.value}>
                  {preset.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="hidden">
            <Calendar className="mr-2 h-4 w-4" /> Custom
          </Button>
        </div>
      </div>

      {/* Row 1: Institutional Trends */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Institutional Attendance Trend (Daily)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={instMetrics?.daily_attendance_trend || []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Line type="monotone" dataKey="count" name="Attendance Marks" stroke="#6366f1" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Attendance by Department</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptMetrics?.departments || []} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" domain={[0, 100]} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis dataKey="department_name" type="category" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="attendance_percentage" name="Attendance %" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Fraud & Method Analytics */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Marking Methods</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center">
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={methodData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {methodData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex w-full justify-around mt-4">
              <div className="flex flex-col items-center">
                <div className="flex items-center text-sm font-medium text-slate-700">
                  <QrCode className="h-4 w-4 mr-1 text-blue-500" /> QR Code
                </div>
                <div className="text-xl font-bold mt-1">{Math.round((qrCount / totalMethod) * 100)}%</div>
              </div>
              <div className="flex flex-col items-center">
                <div className="flex items-center text-sm font-medium text-slate-700">
                  <Smartphone className="h-4 w-4 mr-1 text-green-500" /> BLE
                </div>
                <div className="text-xl font-bold mt-1">{Math.round((bleCount / totalMethod) * 100)}%</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm md:col-span-2">
          <CardHeader>
            <CardTitle>Device Registration Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={instMetrics?.device_registration_trend || []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Line type="stepAfter" dataKey="count" name="New Devices" stroke="#f43f5e" strokeWidth={3} dot={true} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Subject Performance */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Subject Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-slate-200 overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 font-semibold text-slate-900">Subject Name</th>
                  <th className="px-6 py-3 font-semibold text-slate-900">Attendance %</th>
                  <th className="px-6 py-3 font-semibold text-slate-900">Total Sessions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {subMetrics?.attendance_by_subject?.slice(0, 10).map((sub: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium text-slate-900">{sub.subject_name}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <span className="w-12 text-slate-700">{sub.attendance_percentage.toFixed(1)}%</span>
                        <div className="w-full max-w-[120px] bg-slate-200 rounded-full h-2 ml-2">
                          <div 
                            className={`h-2 rounded-full ${sub.attendance_percentage < 75 ? 'bg-red-500' : 'bg-emerald-500'}`} 
                            style={{ width: `${sub.attendance_percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500">{sub.session_count}</td>
                  </tr>
                ))}
                {(!subMetrics?.attendance_by_subject || subMetrics.attendance_by_subject.length === 0) && (
                  <tr>
                    <td colSpan={3} className="px-6 py-8 text-center text-slate-500">
                      No subject data available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
