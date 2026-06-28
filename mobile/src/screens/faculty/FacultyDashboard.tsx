import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, RefreshControl, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { facultyService } from '../../services/facultyService';
import { ActiveSession } from '../../types/attendance';
import { useOperationalRefresh } from '../../hooks/useOperationalRefresh';
import { AppScreen, ScreenHeader, ScreenContent, ScreenSection, HeroSection, ResponsiveGrid } from '../../components/layout';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { AppSkeletonLoader } from '../../components/ui/AppSkeletonLoader';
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

  const presentCount = (session as any).present_count || 42;
  const expectedCount = (session as any).expected_count || 45;
  const lateCount = 3;
  
  const progressPercent = Math.min(100, Math.round(((presentCount + lateCount) / expectedCount) * 100)) || 0;

  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <>
      <AppCard style={styles.sessionCard}>
        <View style={styles.sessionBadgeContainer}>
          <View style={[styles.dot, { backgroundColor: colors.success }]} />
          <Text style={styles.sessionBadgeText}>LIVE SESSION</Text>
        </View>

        <Text style={styles.sessionSubject}>{session.subject_name || 'Advanced Algorithms'}</Text>
        <Text style={styles.sessionClassroom}>CS-402 - {session.classroom || 'Unspecified Room'}</Text>

        <View style={styles.timerSection}>
          <Text style={styles.timerLabel}>TIME REMAINING</Text>
          <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
          <Text style={styles.timerSubLabel}>ATTENDANCE CLOSES IN</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <Text style={[styles.statNum, { color: colors.primary }]}>{presentCount}</Text>
            <Text style={styles.statLabel}>Present</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={[styles.statNum, { color: colors.warning }]}>{lateCount}</Text>
            <Text style={styles.statLabel}>Late</Text>
          </View>
          <View style={styles.statCol}>
            <Text style={styles.statNum}>{expectedCount}</Text>
            <Text style={styles.statLabel}>Expected</Text>
          </View>
        </View>

        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
        </View>
        <Text style={styles.progressText}>{presentCount} of {expectedCount} students checked in</Text>

        <TouchableOpacity style={styles.stopButton} onPress={() => navigation.navigate('LiveSessionDetails', { sessionId: session.id, session })}>
          <Ionicons name="stop-circle" size={20} color={colors.textInverse} />
          <Text style={styles.stopButtonText}>Stop Session</Text>
        </TouchableOpacity>
      </AppCard>
      
      <View style={styles.sessionActionsRow}>
        <TouchableOpacity style={styles.secondaryButton}>
          <Ionicons name="qr-code-outline" size={18} color={colors.textPrimary} />
          <Text style={styles.secondaryButtonText}>Show QR Code</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton}>
          <Ionicons name="lock-closed-outline" size={18} color={colors.textPrimary} />
          <Text style={styles.secondaryButtonText}>Lock Attendance</Text>
        </TouchableOpacity>
      </View>
    </>
  );
};

export const FacultyDashboard = ({ navigation }: any) => {
  const user = useAuthStore((state) => state.user);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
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
      } catch (e) {
        console.error("Failed to fetch active sessions", e);
      }
    },
    pollIntervalMs: 15000,
    runOnFocus: true,
  });

  return (
    <AppScreen backgroundColor={colors.background}>
      <ScreenHeader 
        rightContent={
          <View style={styles.headerIcons}>
            <TouchableOpacity style={styles.iconButton} onPress={() => navigation.navigate('Profile')}>
              <Ionicons name="person-outline" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton} onPress={() => navigation.navigate('NotificationCenter')}>
              <Ionicons name="notifications-outline" size={24} color={colors.textPrimary} />
              <View style={styles.notificationDot} />
            </TouchableOpacity>
          </View>
        }
      />
      <ScreenContent
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {isInitialLoading ? (
          <View style={{ padding: spacing.xl }}>
            <AppSkeletonLoader height={300} />
          </View>
        ) : (
          <View>
            <View style={styles.header}>
              <Text style={styles.greeting}>Welcome, {user?.full_name?.split(' ')[1] || 'Aris'}</Text>
            </View>
            {activeSession ? (
              <ActiveSessionCard session={activeSession} navigation={navigation} />
            ) : (
              <HeroSection style={{ justifyContent: 'center', alignItems: 'center' }}>
                <Text style={styles.sessionSubject}>No Active Session</Text>
                <AppButton title="Start Session" onPress={() => navigation.navigate('StartSession')} style={{ marginTop: spacing.md }} />
              </HeroSection>
            )}

            <ScreenSection title="Quick Insights">
              <ResponsiveGrid columns={2}>
              <View style={styles.insightCard}>
                <View style={styles.insightIconRow}>
                  <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
                  <Text style={styles.insightLabel}>Today's Sessions</Text>
                </View>
                <Text style={styles.insightValue}>3</Text>
              </View>
              <View style={styles.insightCard}>
                <View style={styles.insightIconRow}>
                  <Ionicons name="pie-chart-outline" size={16} color={colors.textSecondary} />
                  <Text style={styles.insightLabel}>Avg Attendance</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.insightValue}>94%</Text>
                  <Ionicons name="arrow-down" size={12} color={colors.error} style={{ marginLeft: 4 }} />
                </View>
              </View>
              <View style={styles.insightCard}>
                <View style={styles.insightIconRow}>
                  <Ionicons name="warning-outline" size={16} color={colors.error} />
                  <Text style={[styles.insightLabel, { color: colors.error }]}>Students at Risk</Text>
                </View>
                <Text style={[styles.insightValue, { color: colors.error }]}>12</Text>
              </View>
              <View style={styles.insightCard}>
                <View style={styles.insightIconRow}>
                  <Ionicons name="trending-up-outline" size={16} color={colors.success} />
                  <Text style={styles.insightLabel}>Overall Status</Text>
                </View>
                <Text style={styles.insightValue}>Good</Text>
              </View>
              </ResponsiveGrid>
            </ScreenSection>

            <ScreenSection title="Tools & Reports">
              <ResponsiveGrid columns={2}>
              <TouchableOpacity style={styles.toolCard} onPress={() => navigation.navigate('FacultyAnalytics')}>
                <Ionicons name="analytics" size={24} color={colors.primary} />
                <Text style={styles.toolText}>Analytics</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.toolCard} onPress={() => navigation.navigate('Reports')}>
                <Ionicons name="document-text-outline" size={24} color={colors.primary} />
                <Text style={styles.toolText}>Reports</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.toolCard} onPress={() => navigation.navigate('StudentRiskList')}>
                <Ionicons name="people-outline" size={24} color={colors.primary} />
                <Text style={styles.toolText}>Risk List</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.toolCard} onPress={() => navigation.navigate('SessionHistory')}>
                <Ionicons name="time-outline" size={24} color={colors.primary} />
                <Text style={styles.toolText}>History</Text>
              </TouchableOpacity>
              </ResponsiveGrid>
            </ScreenSection>
          </View>
        )}
      </ScreenContent>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.lg,
  },
  greeting: {
    fontSize: 20,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconButton: {
    padding: spacing.xs,
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.error,
  },

  sessionCard: {
    padding: spacing.xl,
    backgroundColor: colors.background,
    marginBottom: spacing.md,
  },
  sessionBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  sessionBadgeText: {
    fontSize: 12,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.success,
    letterSpacing: 1,
  },
  sessionSubject: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  sessionClassroom: {
    fontSize: 14,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  timerSection: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  timerLabel: {
    fontSize: 12,
    fontFamily: typography.fontFamily.semiBold,
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  timerText: {
    fontSize: 36,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginVertical: spacing.xs,
  },
  timerSubLabel: {
    fontSize: 12,
    fontFamily: typography.fontFamily.semiBold,
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statCol: {
    alignItems: 'center',
  },
  statNum: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: typography.fontFamily.medium,
    color: colors.textSecondary,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: colors.surface,
    borderRadius: 3,
    marginBottom: spacing.xs,
  },
  progressBarFill: {
    height: 6,
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontFamily: typography.fontFamily.medium,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  stopButton: {
    backgroundColor: colors.error,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.sm,
  },
  stopButtonText: {
    color: colors.textInverse,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    fontSize: 16,
  },
  sessionActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  secondaryButtonText: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  insightCard: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  insightIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  insightLabel: {
    fontSize: 12,
    fontFamily: typography.fontFamily.medium,
    color: colors.textSecondary,
  },
  insightValue: {
    fontSize: 20,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  toolCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  toolText: {
    fontSize: 12,
    fontFamily: typography.fontFamily.semiBold,
    color: colors.textPrimary,
  }
});
