import { apiClient } from '../api/client';

export interface ReportTrendData {
    date: string;
    attendance_percentage: number;
    present: number;
    late: number;
    absent: number;
}

export interface ReportSubjectData {
    subject_name: string;
    expected: number;
    present: number;
    late: number;
    absent: number;
    percentage: number;
}

export interface ReportStudentData {
    student_id: string;
    prn: string;
    full_name: string;
    attendance_percentage: number;
}

export interface ReportSummary {
    total_sessions: number;
    expected_attendance: number;
    present: number;
    late: number;
    absent: number;
    attendance_percentage: number;
}

export interface FacultyReportResponse {
    summary: ReportSummary;
    trend: ReportTrendData[];
    subject_breakdown: ReportSubjectData[];
    defaulters: ReportStudentData[];
    top_performers: ReportStudentData[];
}

export interface StudentReportResponse {
    summary: ReportSummary;
    trend: ReportTrendData[];
    subject_breakdown: ReportSubjectData[];
    risk_status: string;
}

export const reportsService = {
    getFacultyReport: async (reportType: string, startDate?: string, endDate?: string, subjectName?: string): Promise<FacultyReportResponse> => {
        let url = `/reports/faculty?report_type=${reportType}`;
        if (startDate) url += `&start_date=${startDate}`;
        if (endDate) url += `&end_date=${endDate}`;
        if (subjectName) url += `&subject_name=${encodeURIComponent(subjectName)}`;
        const res = await apiClient.get(url);
        return res.data;
    },

    getStudentReport: async (reportType: string, startDate?: string, endDate?: string, subjectName?: string): Promise<StudentReportResponse> => {
        let url = `/reports/student?report_type=${reportType}`;
        if (startDate) url += `&start_date=${startDate}`;
        if (endDate) url += `&end_date=${endDate}`;
        if (subjectName) url += `&subject_name=${encodeURIComponent(subjectName)}`;
        const res = await apiClient.get(url);
        return res.data;
    },
    
    getFacultyPdfUrl: (reportType: string, startDate?: string, endDate?: string, subjectName?: string): string => {
        let url = `${apiClient.defaults.baseURL}/reports/faculty/export/pdf?report_type=${reportType}`;
        if (startDate) url += `&start_date=${startDate}`;
        if (endDate) url += `&end_date=${endDate}`;
        if (subjectName) url += `&subject_name=${encodeURIComponent(subjectName)}`;
        return url;
    },
    
    getFacultyCsvUrl: (reportType: string, startDate?: string, endDate?: string, subjectName?: string): string => {
        let url = `${apiClient.defaults.baseURL}/reports/faculty/export/csv?report_type=${reportType}`;
        if (startDate) url += `&start_date=${startDate}`;
        if (endDate) url += `&end_date=${endDate}`;
        if (subjectName) url += `&subject_name=${encodeURIComponent(subjectName)}`;
        return url;
    },
    
    getStudentPdfUrl: (reportType: string, startDate?: string, endDate?: string, subjectName?: string): string => {
        let url = `${apiClient.defaults.baseURL}/reports/student/export/pdf?report_type=${reportType}`;
        if (startDate) url += `&start_date=${startDate}`;
        if (endDate) url += `&end_date=${endDate}`;
        if (subjectName) url += `&subject_name=${encodeURIComponent(subjectName)}`;
        return url;
    },
    
    getStudentCsvUrl: (reportType: string, startDate?: string, endDate?: string, subjectName?: string): string => {
        let url = `${apiClient.defaults.baseURL}/reports/student/export/csv?report_type=${reportType}`;
        if (startDate) url += `&start_date=${startDate}`;
        if (endDate) url += `&end_date=${endDate}`;
        if (subjectName) url += `&subject_name=${encodeURIComponent(subjectName)}`;
        return url;
    }
};
