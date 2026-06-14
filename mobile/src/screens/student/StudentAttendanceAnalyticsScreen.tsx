import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { StatCard } from '../../components/analytics/StatCard';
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
    <AppScreen scrollable backgroundColor={colors.background} padded>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.headerTitle}>Academic Performance</Text>
        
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
              <Text style={styles.metricLabel}>Expected</Text>
              <Text style={styles.metricValue}>{summary?.overall_expected}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Present</Text>
              <Text style={[styles.metricValue, { color: colors.success }]}>{summary?.overall_present}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Absent</Text>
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
                  <Text style={styles.metricLabel}>Expected</Text>
                  <Text style={styles.metricValue}>{sub.expected_sessions}</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Present</Text>
                  <Text style={[styles.metricValue, { color: colors.success }]}>{sub.present_sessions}</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Late</Text>
                  <Text style={[styles.metricValue, { color: colors.warning }]}>{sub.late_sessions}</Text>
                </View>
              </View>
            </AppCard>
          );
        })}

        {summary?.subjects.length === 0 && (
          <Text style={styles.emptyText}>No subjects data available.</Text>
        )}
      </ScrollView>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: typography.sizes.display,
    fontFamily: typography.fontFamily.bold,
    color: colors.textPrimary,
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  overallCard: {
    marginBottom: spacing.xl,
    borderWidth: 2,
    borderColor: colors.border,
  },
  overallHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overallLabel: {
    fontSize: typography.sizes.bodyLarge,
    fontFamily: typography.fontFamily.medium,
    color: colors.textSecondary,
  },
  overallPercentage: {
    fontSize: 48,
    fontFamily: typography.fontFamily.bold,
    color: colors.primary,
    marginVertical: spacing.sm,
  },
  atRiskText: {
    color: colors.error,
  },
  metricsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    padding: spacing.sm,
    borderRadius: 8,
    marginTop: spacing.sm,
  },
  metric: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamily.semiBold,
    color: colors.textPrimary,
  },
  sectionTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamily.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  subjectCard: {
    marginBottom: spacing.md,
  },
  subjectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  subjectName: {
    fontSize: typography.sizes.bodyLarge,
    fontFamily: typography.fontFamily.semiBold,
    color: colors.textPrimary,
    flex: 1,
  },
  subjectPercentage: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamily.bold,
    color: colors.success,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: spacing.lg,
  },
});
