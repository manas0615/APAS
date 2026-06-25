'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Download, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';

export default function ReportsPage() {
  const [facultyId, setFacultyId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [subjectName, setSubjectName] = useState<string>('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  const { data: facultyData, isLoading: isFacultyLoading } = useQuery({
    queryKey: ['facultyList'],
    queryFn: () => adminService.getFaculty({ limit: 500 }), // Max allowed by backend is 500
  });

  const handleExport = async (format: 'pdf' | 'csv') => {
    if (!facultyId) {
      toast.error('Please select a faculty member');
      return;
    }

    if (format === 'pdf') setIsExportingPdf(true);
    else setIsExportingCsv(true);

    try {
      const params = new URLSearchParams();
      params.append('faculty_id', facultyId);
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);
      if (subjectName) params.append('subject_name', subjectName);

      // We have to fetch the file directly to trigger download
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/reports/faculty/export/${format}?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to export report');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `faculty_report_${format}_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast.success(`${format.toUpperCase()} Report downloaded successfully`);
    } catch (error) {
      console.error(error);
      toast.error(`Failed to export ${format.toUpperCase()} report`);
    } finally {
      setIsExportingPdf(false);
      setIsExportingCsv(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Official Reports</h1>
        <p className="text-slate-500 mt-2">Generate formal attendance registers for university compliance.</p>
      </div>

      <Card className="max-w-2xl shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileText className="h-5 w-5 mr-2 text-indigo-500" />
            Generate Faculty Attendance Report
          </CardTitle>
          <CardDescription>
            Select a faculty member and optional filters to download a detailed report of all their conducted sessions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Target Faculty <span className="text-red-500">*</span></label>
              <Select value={facultyId} onValueChange={(v: any) => setFacultyId(v)}>
                <SelectTrigger>
                  <SelectValue placeholder={isFacultyLoading ? "Loading faculty..." : "Select a Faculty Member"} />
                </SelectTrigger>
                <SelectContent>
                  {facultyData?.data?.map((faculty: any) => (
                    <SelectItem key={faculty.id} value={faculty.id}>
                      {faculty.full_name} ({faculty.faculty_code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Start Date (Optional)</label>
                <Input 
                  type="date" 
                  value={startDate} 
                  onChange={(e) => setStartDate(e.target.value)} 
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">End Date (Optional)</label>
                <Input 
                  type="date" 
                  value={endDate} 
                  onChange={(e) => setEndDate(e.target.value)} 
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Subject Name Filter (Optional)</label>
              <Input 
                placeholder="e.g. Data Structures" 
                value={subjectName} 
                onChange={(e) => setSubjectName(e.target.value)} 
              />
              <p className="text-xs text-slate-500">Only include sessions matching this subject.</p>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row gap-3 border-t border-slate-100">
              <Button 
                onClick={() => handleExport('pdf')} 
                disabled={isExportingPdf || isExportingCsv || !facultyId}
                className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700"
              >
                {isExportingPdf ? (
                  <div className="flex items-center"><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div> Exporting...</div>
                ) : (
                  <><FileText className="mr-2 h-4 w-4" /> Download PDF</>
                )}
              </Button>
              <Button 
                onClick={() => handleExport('csv')} 
                disabled={isExportingPdf || isExportingCsv || !facultyId}
                variant="outline"
                className="w-full sm:w-auto"
              >
                {isExportingCsv ? (
                  <div className="flex items-center"><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-900 mr-2"></div> Exporting...</div>
                ) : (
                  <><FileSpreadsheet className="mr-2 h-4 w-4" /> Download CSV</>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
