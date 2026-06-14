import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, RefreshControl, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { facultyService } from '../../services/facultyService';
import { ActiveSession } from '../../types/attendance';
import { useOperationalRefresh } from '../../hooks/useOperationalRefresh';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppSkeletonLoader } from '../../components/ui/AppSkeletonLoader';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { StatCard } from '../../components/analytics/StatCard';
import { SessionStatusBadge } from '../../components/ble/SessionStatusBadge';
import { NotificationBadge } from '../../components/common/NotificationBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';

const ActiveSessionCard = ({ session, navigation }: { session: ActiveSession; navigation: any }) => {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    const rawExpiry = session.expires_at || '';
    const expiryStr = rawExpiry.endsWith('Z') ? rawExpiry : `${rawExpiry}Z`;
    const expiryTime = new Date(expiryStr).getTime();
    
    const updateTime = () => {
      const remaining = Math.max(0, Math.floor((expiryTime - Date.now()) / 1000));
      setTimeLeft(remaining);
    };
    
    updateTime();
    const timerInterval = setInterval(updateTime, 1000);
    return () => clearInterval(timerInterval);
  }, [session.expires_at]);

  const isBroadcasting = session.is_broadcasting;
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  return (
    <AppCard elevation="lg" style={styles.sessionCard}>
      <View style={styles.sessionCardHeader}>
        <SessionStatusBadge status="ACTIVE" />
        <Text style={styles.timerText}>
          ⏱ {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
        </Text>
      </View>

      <View style={styles.sessionDetails}>
        <Text style={styles.sessionSubject}>{session.subject_name}</Text>
        <Text style={styles.sessionClassroom}>📍 {session.classroom || 'TBA'}</Text>
      </View>

      <View style={styles.broadcastStatusContainer}>
        <View
          style={[
            styles.broadcastDot,
            { backgroundColor: isBroadcasting ? colors.bleActive : colors.textTertiary },
          ]}
        />
        <Text
          style={[
            styles.broadcastText,
            { color: isBroadcasting ? colors.bleActive : colors.textSecondary },
          ]}
        >
          {isBroadcasting ? 'Broadcasting BLE Signal' : 'Broadcast Stopped'}
        </Text>
      </View>

      <View style={styles.sessionActions}>
        <AppButton 
          title="Resume Active Session" 
          fullWidth
          onPress={() => navigation.navigate('LiveSessionDetails', { sessionId: session.id, session })} 
        />
      </View>
    </AppCard>
  );
};

const DashboardSkeleton = () => {
  const styles = useStyles(getStyles);
  return (
    <View style={styles.skeletonContainer}>
      <View style={styles.statsGrid}>
        <AppSkeletonLoader height={100} style={{ flex: 1, marginRight: spacing.sm }} />
        <AppSkeletonLoader height={100} style={{ flex: 1, marginLeft: spacing.sm }} />
      </View>
      <AppSkeletonLoader height={250} style={{ marginTop: spacing.xl }} />
    </View>
  );
};

export const FacultyDashboard = ({ navigation }: any) => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [totalSessions, setTotalSessions] = useState(0);
  const [avgAttendance, setAvgAttendance] = useState(0);
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const { isRefreshing, isInitialLoading, onRefresh } = useOperationalRefresh({
    fetchData: async () => {
      try {
        const sessions = await facultyService.getActiveSessions();
        if (sessions.length > 0) {
          setActiveSession(sessions[0]);
        } else {
          setActiveSession(null);
        }

        const analyticsService = (await import('../../services/analyticsService')).analyticsService;
        if (user && user.id) {
          const stats = await analyticsService.getFacultyAnalytics(user.id);
          if (stats) {
            setTotalSessions(stats.sessions_conducted || 0);
            setAvgAttendance(stats.average_attendance_percentage || 0);
          } else {
            setTotalSessions(0);
            setAvgAttendance(0);
          }
        }
      } catch (e) {
        console.error("Failed to fetch active sessions", e);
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
          <Text style={styles.greeting}>Welcome back,</Text>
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
          <View style={styles.statsGrid}>
            <StatCard 
              title="Total Sessions" 
              value={totalSessions.toString()} 
              subtitle="Completed"
              style={{ marginRight: spacing.sm }}
            />
            <StatCard 
              title="Avg Attendance" 
              value={`${avgAttendance.toFixed(1)}%`} 
              subtitle="Overall"
              trend="up"
              trendValue="2%"
              style={{ marginLeft: spacing.sm }}
            />
          </View>

          <View style={styles.quickActions}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
              <AppButton 
                title="Start New Session" 
                variant="primary" 
                onPress={() => navigation.navigate('StartSession')} 
                style={{ flex: 1 }}
              />
              <AppButton 
                title="Operational Analytics" 
                variant="outline" 
                onPress={() => navigation.navigate('FacultyAnalytics')} 
                style={{ flex: 1 }}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
              <AppButton 
                title="Subject Analytics" 
                variant="outline" 
                onPress={() => navigation.navigate('FacultyAnalyticsDashboard')} 
                style={{ flex: 1 }}
              />
              <AppButton 
                title="Early Warnings" 
                variant="outline" 
                onPress={() => navigation.navigate('EarlyWarningCenter')} 
                style={{ flex: 1 }}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
              <AppButton 
                title="Student Risks" 
                variant="outline" 
                onPress={() => navigation.navigate('StudentRiskList')} 
                style={{ flex: 1 }}
              />
              <AppButton 
                title="Session History" 
                variant="outline" 
                onPress={() => navigation.navigate('SessionHistory')} 
                style={{ flex: 1 }}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
              <AppButton 
                title="Advanced Reports" 
                variant="outline" 
                onPress={() => navigation.navigate('Reports')} 
                style={{ flex: 1 }}
              />
            </View>
          </View>

          <View style={styles.operationalArea}>
            <Text style={styles.sectionTitle}>Command Center</Text>
            {activeSession ? (
              <ActiveSessionCard session={activeSession} navigation={navigation} />
            ) : (
              <AppEmptyState
                title="No Active Session"
                description="You don't have any ongoing sessions right now."
              />
            )}
          </View>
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
  },
  statsGrid: {
    flexDirection: 'row',
    marginBottom: spacing.xl,
  },
  quickActions: {
    marginBottom: spacing['2xl'],
  },
  operationalArea: {
    flex: 1,
    marginBottom: spacing['2xl'],
  },
  sectionTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  sessionCard: {
    borderColor: colors.primary,
    borderWidth: 2,
    padding: 0, 
  },
  sessionCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.surfaceDark,
    borderTopLeftRadius: borderRadius.lg - 2,
    borderTopRightRadius: borderRadius.lg - 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  timerText: {
    fontSize: typography.sizes.bodyLarge,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    fontVariant: ['tabular-nums'],
    color: colors.textPrimary,
  },
  sessionDetails: {
    padding: spacing.lg,
  },
  sessionSubject: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sessionClassroom: {
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
  },
  broadcastStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing['4xl'],
    gap: spacing.sm,
  },
  broadcastDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  broadcastText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
  },
  sessionActions: {
    padding: spacing.lg,
    paddingTop: 0,
  },
});
