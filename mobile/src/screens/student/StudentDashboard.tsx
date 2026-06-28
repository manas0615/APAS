import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, RefreshControl, Platform, TouchableOpacity, ScrollView } from 'react-native';
import { useOperationalRefresh } from '../../hooks/useOperationalRefresh';
import { useAuthStore } from '../../store/authStore';
import { studentService } from '../../services/studentService';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { analyticsService } from '../../services/analyticsService';
import { ActiveSession } from '../../types/attendance';
import { AppScreen } from '../../components/layout/AppScreen'; // Note: I haven't modified AppScreen yet, I'll use it as is or fix imports
import { ScreenHeader, ScreenContent, BottomActionArea, ResponsiveGrid, HeroSection } from '../../components/layout';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { AppSkeletonLoader } from '../../components/ui/AppSkeletonLoader';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { Ionicons } from '@expo/vector-icons';

const DashboardSkeleton = () => {
  const styles = useStyles(getStyles);
  return (
    <View style={styles.skeletonContainer}>
      <AppSkeletonLoader height={180} style={{ marginBottom: spacing.lg }} />
      <View style={styles.statsGrid}>
        <AppSkeletonLoader height={100} style={{ flex: 1, marginRight: spacing.sm }} />
        <AppSkeletonLoader height={100} style={{ flex: 1, marginLeft: spacing.sm }} />
      </View>
    </View>
  );
};

export const StudentDashboard = ({ navigation }: any) => {
  const user = useAuthStore((state) => state.user);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [riskStatus, setRiskStatus] = useState<string>('NORMAL');
  const [attendancePercentage, setAttendancePercentage] = useState<string>('0%');
  const [timeLeft, setTimeLeft] = useState<number>(0);
  
  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  const insets = useSafeAreaInsets();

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

  const activeSession = activeSessions.length > 0 ? activeSessions[0] : null;

  useEffect(() => {
    if (!activeSession) return;
    
    const rawExpiry = activeSession.expires_at || '';
    const rawServer = activeSession.server_time || '';
    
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
  }, [activeSession]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <AppScreen backgroundColor={colors.background}>
      <ScreenHeader 
        rightContent={
          <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.topIcon}>
            <Ionicons name="person-outline" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        }
      />
      
      <ScreenContent 
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {isInitialLoading ? (
          <DashboardSkeleton />
        ) : (
          <View>
            
            {activeSession ? (
              <>
                <View style={styles.header}>
                  <Text style={styles.greeting}>Attendance Open</Text>
                  <Text style={styles.subtitle}>{Math.floor(timeLeft / 60)} minutes remaining for {activeSession.subject_name}</Text>
                </View>

                <TouchableOpacity 
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('AttendanceScanning', { 
                    sessionId: activeSession.id, 
                    subjectName: activeSession.subject_name,
                    facultyName: activeSession.faculty_name,
                    classroom: activeSession.classroom
                  })}
                >
                  <HeroSection>
                    <View style={styles.sessionBadgeContainer}>
                      <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                      <Text style={styles.sessionBadgeText}>ATTENDANCE OPEN</Text>
                      <Text style={styles.sessionTimer}>{formatTime(timeLeft)}</Text>
                    </View>
                    
                    <Text style={styles.sessionSubject}>{activeSession.subject_name}</Text>
                    <Text style={styles.sessionFaculty}>{activeSession.subject_name} • Prof. {activeSession.faculty_name}</Text>
                    
                    <View style={styles.locationContainer}>
                      <View style={styles.locationIcon}>
                        <Ionicons name="location-outline" size={16} color={colors.primary} />
                      </View>
                      <Text style={styles.sessionLocation}>{activeSession.classroom || 'Unspecified Room'}</Text>
                    </View>
                  </HeroSection>
                </TouchableOpacity>

                <AppButton 
                  title={`Scan for ${activeSession.subject_name}`}
                  leftIcon={<Ionicons name="bluetooth" size={24} color={colors.textInverse} />}
                  onPress={() => navigation.navigate('AttendanceScanning', { 
                    sessionId: activeSession.id, 
                    subjectName: activeSession.subject_name,
                    facultyName: activeSession.faculty_name,
                    classroom: activeSession.classroom
                  })} 
                  size="lg"
                  fullWidth
                  style={[styles.scanButton, { marginBottom: spacing.xl, marginTop: spacing.md }]}
                />
              </>
            ) : (
              <View style={styles.header}>
                <Text style={styles.greeting}>Good Morning</Text>
                <Text style={styles.subtitle}>No active classes at the moment.</Text>
                <AppEmptyState
                  title="No Active Classes"
                  description="Check back later when your lecture begins."
                  style={{ marginTop: spacing.md }}
                />
              </View>
            )}

            <ResponsiveGrid columns={2}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>OVERALL ATTENDANCE</Text>
                <View style={styles.statRow}>
                  <Text style={styles.statValue}>{attendancePercentage}</Text>
                  <Text style={[styles.statDesc, { color: colors.success }]}>EXCELLENT</Text>
                </View>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>AT A RISK Today</Text>
                <View style={styles.statRow}>
                  <Text style={styles.statValue}>2</Text>
                  <Text style={styles.statDesc}>SESSIONS</Text>
                </View>
              </View>
            </ResponsiveGrid>

            <ResponsiveGrid columns={2}>
              <TouchableOpacity style={styles.secondaryActionButton} onPress={() => navigation.navigate('StudentAnalytics')}>
                <Ionicons name="stats-chart-outline" size={20} color={colors.primary} />
                <Text style={styles.secondaryActionText}>Analytics</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryActionButton} onPress={() => navigation.navigate('StudentQRScan')}>
                <Ionicons name="qr-code-outline" size={20} color={colors.primary} />
                <Text style={styles.secondaryActionText}>QR Scan</Text>
              </TouchableOpacity>
            </ResponsiveGrid>

          </View>
        )}
      </ScreenContent>

      {/* Global Action */}
      {!isInitialLoading && (
        <BottomActionArea transparent>
          <AppButton 
            title="Scan for Classroom"
            leftIcon={<Ionicons name="bluetooth" size={24} color={colors.textInverse} />}
            onPress={() => navigation.navigate('AttendanceScanning', {})} 
            size="lg"
            fullWidth
            style={styles.scanButton}
          />
        </BottomActionArea>
      )}
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  skeletonContainer: {
    padding: spacing.xl,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
  topIcon: {
    padding: spacing.xs,
  },

  header: {
    marginBottom: spacing.xl,
  },
  greeting: {
    fontSize: 28,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
  sessionCard: {
    padding: spacing.xl,
    backgroundColor: colors.background,
    marginBottom: spacing.xl,
  },
  sessionBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
    marginBottom: spacing.lg,
  },
  sessionBadgeText: {
    fontSize: 12,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
    marginRight: spacing.md,
  },
  sessionTimer: {
    fontSize: 16,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  sessionSubject: {
    fontSize: 22,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  sessionFaculty: {
    fontSize: 14,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  sessionLocation: {
    fontSize: 14,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.md,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textTertiary,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  statValue: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  statDesc: {
    fontSize: 12,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
  },
  secondaryActionsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  secondaryActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  secondaryActionText: {
    fontSize: 14,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
  },
  bottomCTA: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  scanButton: {
    borderRadius: 30, // fully rounded pill
  }
});
