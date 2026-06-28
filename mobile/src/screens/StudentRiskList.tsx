import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity } from 'react-native';
import { AppScreen } from '../components/layout/AppScreen';
import { AppCard } from '../components/ui/AppCard';
import { AppBadge } from '../components/ui/AppBadge';
import { useTheme, useStyles, Colors } from '../theme';
import { spacing, typography } from '../theme/tokens';
import { analyticsService } from '../services/analyticsService';
import { useAuthStore } from '../store/authStore';
import { StudentRiskProfile, AlertSeverity } from '../types/earlyWarning';
import { Ionicons } from '@expo/vector-icons';

export const StudentRiskList = ({ navigation }: any) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [riskProfiles, setRiskProfiles] = useState<StudentRiskProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const user = useAuthStore((state) => state.user);

  const fetchRiskProfiles = async () => {
    try {
      if (!user || !user.id) return;
      const data = await analyticsService.getFacultyStudentStats(user.id, 0, 500);
      const profiles: StudentRiskProfile[] = data.data
        .map(st => {
          let severity: AlertSeverity = 'LOW';
          if (st.attendance_percentage < 60) severity = 'CRITICAL';
          else if (st.attendance_percentage < 75) severity = 'HIGH';
          
          return {
            studentId: st.student_id,
            studentName: st.full_name,
            studentRollNumber: st.prn,
            riskScore: 100 - st.attendance_percentage,
            overallAttendanceRate: st.attendance_percentage,
            consecutiveAbsences: st.absent_sessions,
            activeAlertsCount: severity === 'CRITICAL' || severity === 'HIGH' ? 1 : 0,
            severity,
          };
        })
        .filter(p => p.severity === 'CRITICAL' || p.severity === 'HIGH')
        .sort((a, b) => a.overallAttendanceRate - b.overallAttendanceRate);
      setRiskProfiles(profiles);
    } catch (e) {
      console.error('Failed to fetch risk profiles', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRiskProfiles();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchRiskProfiles();
  };

  const getSeverityBadge = (severity: AlertSeverity) => {
    switch (severity) {
      case 'CRITICAL': return { label: 'Critical', variant: 'error' as const };
      case 'HIGH': return { label: 'High', variant: 'warning' as const };
      case 'MEDIUM': return { label: 'Medium', variant: 'info' as const };
      case 'LOW': return { label: 'Low', variant: 'neutral' as const };
      default: return { label: 'Unknown', variant: 'neutral' as const };
    }
  };

  const renderItem = ({ item }: { item: StudentRiskProfile }) => {
    const badge = getSeverityBadge(item.severity);
    
    return (
      <TouchableOpacity 
        activeOpacity={0.8}
        onPress={() => navigation.navigate('StudentAttendanceDetails', { studentId: item.studentId, studentName: item.studentName })}
      >
        <AppCard style={styles.card}>
          <View style={styles.header}>
            <View style={styles.studentInfo}>
              <Text style={styles.name}>{item.studentName}</Text>
              <Text style={styles.prn}>{item.studentRollNumber}</Text>
            </View>
            <AppBadge label={badge.label} variant={badge.variant} />
          </View>
          
          <View style={styles.metricsContainer}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Attendance</Text>
              <Text style={[styles.metricValue, item.overallAttendanceRate < 75 ? { color: colors.error } : {}]}>
                {item.overallAttendanceRate.toFixed(1)}%
              </Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Risk Score</Text>
              <Text style={styles.metricValue}>{item.riskScore.toFixed(0)}</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Active Alerts</Text>
              <Text style={styles.metricValue}>{item.activeAlertsCount}</Text>
            </View>
          </View>
          
          {item.consecutiveAbsences > 0 && (
            <View style={styles.warningBanner}>
              <Ionicons name="warning" size={16} color={colors.warning} style={{ marginRight: spacing.sm }} />
              <Text style={styles.warningText}>{item.consecutiveAbsences} consecutive absences</Text>
            </View>
          )}
        </AppCard>
      </TouchableOpacity>
    );
  };

  return (
    <AppScreen backgroundColor={colors.background}>
      <View style={styles.headerContainer}>
        <Text style={styles.pageTitle}>At-Risk Students</Text>
        <Text style={styles.pageSubtitle}>Monitor students requiring attention</Text>
      </View>
      
      <FlatList
        data={riskProfiles}
        keyExtractor={item => item.studentId}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={!loading ? <Text style={styles.emptyText}>No at-risk students found.</Text> : null}
      />
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  headerContainer: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  pageTitle: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  pageSubtitle: {
    fontSize: 16,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
  listContainer: { 
    paddingHorizontal: spacing.md, 
    paddingBottom: spacing['4xl'] 
  },
  card: {
    marginBottom: spacing.md,
    borderRadius: 24, // Rounded cards
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start', 
    marginBottom: spacing.lg 
  },
  studentInfo: {
    flex: 1,
  },
  name: { 
    fontSize: 20, 
    fontFamily: typography.fontFamily.bold, 
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  prn: { 
    fontSize: 14, 
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary 
  },
  metricsContainer: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    marginBottom: spacing.md, 
    backgroundColor: colors.surface, 
    padding: spacing.md, 
    borderRadius: 16 
  },
  metric: { 
    alignItems: 'center',
    flex: 1,
  },
  metricDivider: {
    width: 1,
    height: '100%',
    backgroundColor: colors.border,
  },
  metricLabel: { 
    fontSize: 12, 
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textTertiary, 
    textTransform: 'uppercase',
    marginBottom: spacing.xs 
  },
  metricValue: { 
    fontSize: 20, 
    fontFamily: typography.fontFamily.bold, 
    fontWeight: typography.weights.bold,
    color: colors.textPrimary 
  },
  warningBanner: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#FFFBEB', // Light amber background
    padding: spacing.md, 
    borderRadius: 12, 
    marginTop: spacing.xs 
  },
  warningText: { 
    fontSize: 14, 
    color: '#D97706', // Amber 600
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
  },
  emptyText: { 
    textAlign: 'center', 
    color: colors.textSecondary, 
    fontFamily: typography.fontFamily.medium,
    marginTop: spacing['4xl'],
    fontSize: 16,
  },
});
