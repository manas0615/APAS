import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { AppScreen, ScreenContent } from '../../components/layout';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';
import { analyticsService, StudentAnalyticsSummary } from '../../services/analyticsService';
import { ANALYTICS_CONFIG } from '../../config/analytics';
import { useAuthStore } from '../../store/authStore';

export const StudentAttendanceAnalyticsScreen = () => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [summary, setSummary] = useState<StudentAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const user = useAuthStore((state) => state.user);

  const fetchAnalytics = async () => {
    try {
      if (!user || !user.id) return;
      const res = await analyticsService.getStudentSummary(user.id);
      setSummary(res.data);
    } catch (e) {
      console.error('Failed to fetch student analytics', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAnalytics();
  };

  if (loading && !summary) {
    return (
      <AppScreen backgroundColor={colors.background}>
        <View style={styles.center}>
          <Text style={{ color: colors.textSecondary }}>Loading analytics...</Text>
        </View>
      </AppScreen>
    );
  }

  const isOverallRisk = (summary?.overall_percentage || 0) < ANALYTICS_CONFIG.LOW_ATTENDANCE_THRESHOLD;

  return (
    <AppScreen backgroundColor={colors.background} padded>
      <ScreenContent
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Academic Performance</Text>
        </View>
        
        {/* Overall Summary Card */}
        <AppCard style={styles.overallCard}>
          <View style={styles.overallHeader}>
            <Text style={styles.overallLabel}>Overall Attendance</Text>
            {isOverallRisk && <AppBadge label="Action Required" variant="error" />}
          </View>
          <Text style={[styles.overallPercentage, isOverallRisk && styles.atRiskText]}>
            {summary?.overall_percentage}%
          </Text>
          
          <View style={styles.metricsContainer}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>EXPECTED</Text>
              <Text style={styles.metricValue}>{summary?.overall_expected}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>PRESENT</Text>
              <Text style={[styles.metricValue, { color: colors.success }]}>{summary?.overall_present}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>ABSENT</Text>
              <Text style={[styles.metricValue, { color: colors.error }]}>{summary?.overall_absent}</Text>
            </View>
          </View>
        </AppCard>

        <Text style={styles.sectionTitle}>Subject Breakdown</Text>
        
        {summary?.subjects.map((sub, idx) => {
          const isRisk = sub.attendance_percentage < ANALYTICS_CONFIG.LOW_ATTENDANCE_THRESHOLD;
          return (
            <AppCard key={idx} style={styles.subjectCard}>
              <View style={styles.subjectHeader}>
                <Text style={styles.subjectName}>{sub.subject_name}</Text>
                <Text style={[styles.subjectPercentage, isRisk && styles.atRiskText]}>
                  {sub.attendance_percentage}%
                </Text>
              </View>
              
              <View style={styles.metricsContainer}>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>EXPECTED</Text>
                  <Text style={styles.metricValue}>{sub.expected_sessions}</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>PRESENT</Text>
                  <Text style={[styles.metricValue, { color: colors.success }]}>{sub.present_sessions}</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>LATE</Text>
                  <Text style={[styles.metricValue, { color: colors.warning }]}>{sub.late_sessions}</Text>
                </View>
              </View>
            </AppCard>
          );
        })}

        {summary?.subjects.length === 0 && (
          <Text style={styles.emptyText}>No subjects data available.</Text>
        )}
      </ScreenContent>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: spacing['4xl'],
  },
  header: {
    marginBottom: spacing.xl,
    marginTop: spacing.md,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  overallCard: {
    marginBottom: spacing.md,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  overallHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overallLabel: {
    fontSize: 16,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
  },
  overallPercentage: {
    fontSize: 36,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.primary,
    marginVertical: spacing.md,
  },
  atRiskText: {
    color: colors.error,
  },
  metricsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: 16,
    marginTop: spacing.md,
  },
  metric: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 12,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 20,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  subjectCard: {
    marginBottom: spacing.lg,
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  subjectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  subjectName: {
    fontSize: 18,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    flex: 1,
  },
  subjectPercentage: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.success,
  },
  emptyText: {
    textAlign: 'center',
    fontFamily: typography.fontFamily.medium,
    color: colors.textSecondary,
    marginTop: spacing.lg,
  },
});
