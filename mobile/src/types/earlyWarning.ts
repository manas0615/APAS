export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AlertStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'DISMISSED';

export interface EarlyWarningAlert {
  id: string;
  studentId: string;
  studentName: string;
  studentRollNumber: string;
  ruleId: string;
  ruleName: string;
  severity: AlertSeverity;
  status: AlertStatus;
  message: string;
  currentValue: number;
  thresholdValue: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  notes?: string;
}

export interface StudentRiskProfile {
  studentId: string;
  studentName: string;
  studentRollNumber: string;
  overallAttendanceRate: number;
  riskScore: number;
  activeAlertsCount: number;
  consecutiveAbsences: number;
  lastAttendedDate?: string;
  severity: AlertSeverity;
}

export interface AlertFilter {
  status?: AlertStatus[];
  severity?: AlertSeverity[];
  departmentId?: string;
  studentId?: string;
  startDate?: string;
  endDate?: string;
}
