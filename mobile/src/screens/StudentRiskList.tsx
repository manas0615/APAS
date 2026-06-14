import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity } from 'react-native';
import { AppScreen } from '../components/ui/AppScreen';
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
      <TouchableOpacity onPress={() => navigation.navigate('StudentAttendanceDetails', { studentId: item.studentId, studentName: item.studentName })}>
        <AppCard style={styles.card}>
          <View style={styles.header}>
            <View>
              <Text style={styles.name}>{item.studentName}</Text>
              <Text style={styles.prn}>{item.studentRollNumber}</Text>
            </View>
            <AppBadge label={badge.label} variant={badge.variant} />
          </View>
          
          <View style={styles.metricsContainer}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Attendance</Text>
              <Text style={[styles.metricValue, item.overallAttendanceRate < 75 ? { color: colors.error } : {}]}>
                {item.overallAttendanceRate}%
              </Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Risk Score</Text>
              <Text style={styles.metricValue}>{item.riskScore}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Active Alerts</Text>
              <Text style={styles.metricValue}>{item.activeAlertsCount}</Text>
            </View>
          </View>
          
          {item.consecutiveAbsences > 0 && (
            <View style={styles.warningBanner}>
              <Ionicons name="warning" size={16} color={colors.warning} style={{ marginRight: spacing.xs }} />
              <Text style={styles.warningText}>{item.consecutiveAbsences} consecutive absences</Text>
            </View>
          )}
        </AppCard>
      </TouchableOpacity>
    );
  };

  return (
    <AppScreen backgroundColor={colors.background}>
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
  listContainer: { padding: spacing.md, paddingBottom: spacing['4xl'] },
  card: { marginBottom: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  name: { fontSize: typography.sizes.bodyLarge, fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary },
  prn: { fontSize: typography.sizes.caption, color: colors.textSecondary },
  metricsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm, backgroundColor: colors.background, padding: spacing.sm, borderRadius: 8 },
  metric: { alignItems: 'center' },
  metricLabel: { fontSize: typography.sizes.caption, color: colors.textTertiary, marginBottom: 2 },
  metricValue: { fontSize: typography.sizes.bodyLarge, fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary },
  warningBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceDark, padding: spacing.sm, borderRadius: 4, marginTop: spacing.xs },
  warningText: { fontSize: typography.sizes.caption, color: colors.warning, fontFamily: typography.fontFamily.medium },
  emptyText: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.xl },
});
