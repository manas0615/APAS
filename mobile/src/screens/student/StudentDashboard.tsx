import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, RefreshControl } from 'react-native';
import { useOperationalRefresh } from '../../hooks/useOperationalRefresh';
import { useAuthStore } from '../../store/authStore';
import { studentService } from '../../services/studentService';
import { analyticsService } from '../../services/analyticsService';
import { ActiveSession } from '../../types/attendance';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { AppBadge } from '../../components/ui/AppBadge';
import { AppSkeletonLoader } from '../../components/ui/AppSkeletonLoader';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { StatCard } from '../../components/analytics/StatCard';
import { NotificationBadge } from '../../components/common/NotificationBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';

const SessionCard = ({ session, navigation }: { session: ActiveSession; navigation: any }) => {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    const rawExpiry = session.expires_at || '';
    const rawServer = session.server_time || '';
    
    const parseTime = (timeStr: string) => {
      if (!timeStr) return 0;
      const str = timeStr.endsWith('Z') ? timeStr : `${timeStr}Z`;
      return new Date(str).getTime();
    };

    const expiryTime = parseTime(rawExpiry);
    const serverTime = rawServer ? parseTime(rawServer) : Date.now();
    
    const clockOffset = serverTime - Date.now();
    
    const updateTime = () => {
      const currentSyncTime = Date.now() + clockOffset;
      const remaining = Math.max(0, Math.floor((expiryTime - currentSyncTime) / 1000));
      setTimeLeft(remaining);
    };
    
    updateTime();
    const timerInterval = setInterval(updateTime, 1000);
    return () => clearInterval(timerInterval);
  }, [session.expires_at, session.server_time]);

  const isExpired = timeLeft === 0;
  const state = isExpired ? 'EXPIRED' : session.is_locked ? 'LOCKED' : 'ACTIVE';
  
  const getBadgeVariant = () => {
    if (state === 'ACTIVE') return 'success';
    if (state === 'LOCKED') return 'warning';
    return 'neutral';
  };

  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  return (
    <AppCard style={styles.sessionCard}>
      <View style={styles.sessionHeader}>
        <View style={styles.sessionInfo}>
          <Text style={styles.sessionSubject}>{session.subject_name}</Text>
          <Text style={styles.sessionFaculty}>{session.faculty_name}</Text>
          <Text style={styles.sessionDetail}>📍 {session.classroom || 'TBA'}  •  {session.lecture_type || 'Lecture'}</Text>
        </View>
        <View style={styles.sessionStatus}>
          <AppBadge label={state} variant={getBadgeVariant()} style={{ marginBottom: spacing.xs }} />
          {state === 'ACTIVE' && (
            <View style={styles.timerWrapper}>
              <Text style={styles.timeRemaining}>
                 ⏱ {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
              </Text>
            </View>
          )}
        </View>
      </View>
      {state === 'ACTIVE' && (
        <View style={styles.sessionActions}>
          <AppButton 
            title="Manual Scan Fallback" 
            variant="outline"
            fullWidth
            onPress={() => navigation.navigate('AttendanceScanning', { 
              sessionId: session.id, 
              subjectName: session.subject_name,
              facultyName: session.faculty_name,
              classroom: session.classroom
            })} 
          />
        </View>
      )}
    </AppCard>
  );
};

import { Ionicons } from '@expo/vector-icons';
import { TouchableOpacity } from 'react-native';

const DashboardSkeleton = () => {
  const styles = useStyles(getStyles);
  return (
    <View style={styles.skeletonContainer}>
      <View style={styles.statsGrid}>
        <AppSkeletonLoader height={100} style={{ flex: 1, marginRight: spacing.sm }} />
        <AppSkeletonLoader height={100} style={{ flex: 1, marginLeft: spacing.sm }} />
      </View>
      <AppSkeletonLoader height={200} style={{ marginTop: spacing.xl }} />
    </View>
  );
};

export const StudentDashboard = ({ navigation }: any) => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [riskStatus, setRiskStatus] = useState<string>('NORMAL');
  const [attendancePercentage, setAttendancePercentage] = useState<string>('0%');
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const { isRefreshing, isInitialLoading, onRefresh } = useOperationalRefresh({
    fetchData: async () => {
      try {
        if (!user || !user.id) return;
        const [sessionsData, analyticsData] = await Promise.all([
          studentService.getActiveSessions(),
          analyticsService.getStudentSummary(user.id)
        ]);
        setActiveSessions(sessionsData);
        setRiskStatus(analyticsData.data.risk_status);
        setAttendancePercentage(`${analyticsData.data.overall_percentage}%`);
      } catch (e) {
        console.error("Failed to load dashboard data", e);
      }
    },
    pollIntervalMs: 15000,
    runOnFocus: true,
  });

  return (
    <AppScreen 
      scrollable 
      backgroundColor={colors.background}
      scrollViewProps={{
        refreshControl: <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Student Portal</Text>
          <Text style={styles.name}>{user?.full_name}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <NotificationBadge 
            onPress={() => navigation.navigate('NotificationCenter')} 
            color={colors.textPrimary} 
          />
          <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
            <Ionicons name="person-circle-outline" size={32} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {isInitialLoading ? (
        <DashboardSkeleton />
      ) : (
        <View style={styles.content}>
          {riskStatus === 'CRITICAL' && (
            <View style={{ marginBottom: spacing.md }}>
              <AppBadge label="CRITICAL ATTENDANCE RISK" variant="error" />
            </View>
          )}
          <View style={styles.statsGrid}>
            <StatCard 
              title="Overall Attendance" 
              value={attendancePercentage} 
              style={{ marginRight: spacing.sm }}
            />
            <StatCard 
              title="Classes Today" 
              value={activeSessions.length.toString()} 
              subtitle="Active now"
              style={{ marginLeft: spacing.sm }}
            />
          </View>

          <View style={styles.quickActions}>
            <AppButton 
              title="Scan for Classroom" 
              variant="primary" 
              onPress={() => navigation.navigate('AttendanceScanning', {})} 
              style={{ marginBottom: spacing.md }}
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <AppButton 
                title="Academic Analytics" 
                variant="outline" 
                onPress={() => navigation.navigate('StudentAnalytics')} 
                style={{ flex: 1 }}
              />
              <AppButton 
                title="History" 
                variant="secondary" 
                onPress={() => navigation.navigate('AttendanceHistory')} 
                style={{ flex: 1 }}
              />
            </View>
            <AppButton 
              title="Scan Dynamic QR" 
              variant="outline" 
              onPress={() => navigation.navigate('StudentQRScan')} 
              fullWidth
              style={{ marginTop: spacing.md }}
            />
          </View>

          <Text style={styles.sectionTitle}>Ongoing Classes (Manual Fallback)</Text>
          
          {activeSessions.length === 0 ? (
            <AppEmptyState
              title="No Active Classes"
              description="There are no ongoing classes for your enrolled subjects right now. Check back later when your lecture begins."
            />
          ) : (
            <View style={styles.sessionsContainer}>
              {activeSessions.map(session => (
                <SessionCard key={session.id} session={session} navigation={navigation} />
              ))}
            </View>
          )}
        </View>
      )}
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: spacing['2xl'],
    marginBottom: spacing.xl,
  },
  greeting: {
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
  },
  name: {
    fontSize: typography.sizes.h1,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  skeletonContainer: {
    marginTop: spacing.md,
  },
  content: {
    flex: 1,
    paddingBottom: spacing['4xl'],
  },
  statsGrid: {
    flexDirection: 'row',
    marginBottom: spacing.xl,
  },
  quickActions: {
    marginBottom: spacing['2xl'],
  },
  sectionTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  sessionsContainer: {
    gap: spacing.md,
  },
  sessionCard: {
    marginBottom: spacing.md,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sessionInfo: {
    flex: 1,
    paddingRight: spacing.md,
  },
  sessionSubject: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sessionFaculty: {
    fontSize: typography.sizes.body,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sessionDetail: {
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
  },
  sessionStatus: {
    alignItems: 'flex-end',
  },
  timerWrapper: {
    backgroundColor: colors.surfaceDark,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.md,
    marginTop: 4,
  },
  timeRemaining: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  sessionActions: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
