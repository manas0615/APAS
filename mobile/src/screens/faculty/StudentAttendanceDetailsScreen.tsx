import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { AppScreen } from '../../components/layout/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { analyticsService, StudentAnalyticsSummary } from '../../services/analyticsService';
import { AttendanceHistoryItem } from '../../types/attendance';

export const StudentAttendanceDetailsScreen = ({ route }: any) => {
  const { studentId, studentName, rollNumber } = route.params;
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [summary, setSummary] = useState<StudentAnalyticsSummary | null>(null);
  const [history, setHistory] = useState<AttendanceHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryRes, historyRes] = await Promise.all([
          analyticsService.getFacultyStudentDetails(studentId),
          analyticsService.getFacultyStudentHistory(studentId, 0, 50)
        ]);
        setSummary(summaryRes.data);
        setHistory(historyRes.data);
      } catch (e) {
        console.error('Failed to fetch student details', e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [studentId]);

  const getRiskBadgeProps = (perc: number) => {
    if (perc >= 90) return { label: 'Excellent', variant: 'success' as const };
    if (perc >= 75) return { label: 'Normal', variant: 'info' as const };
    if (perc >= 60) return { label: 'Warning', variant: 'warning' as const };
    return { label: 'Critical', variant: 'error' as const };
  };

  if (loading) {
    return (
      <AppScreen backgroundColor={colors.background}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </AppScreen>
    );
  }

  if (!summary) {
    return (
      <AppScreen backgroundColor={colors.background}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: colors.textSecondary }}>Failed to load student data.</Text>
        </View>
      </AppScreen>
    );
  }

  const badge = getRiskBadgeProps(summary.overall_percentage);

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <AppCard style={styles.summaryCard}>
        <Text style={styles.nameText}>
          {rollNumber ? `Roll No ${rollNumber} | ` : ''}{studentName}
        </Text>
        <View style={styles.percRow}>
          <Text style={[styles.percText, summary.overall_percentage < 75 && { color: colors.error }]}>
            {summary.overall_percentage}%
          </Text>
          <AppBadge label={badge.label} variant={badge.variant} />
        </View>
        
        <View style={styles.gridContainer}>
          <View style={styles.gridItem}><Text style={styles.gridLabel}>Expected</Text><Text style={styles.gridValue}>{summary.overall_expected}</Text></View>
          <View style={styles.gridItem}><Text style={styles.gridLabel}>Present</Text><Text style={[styles.gridValue, {color: colors.success}]}>{summary.overall_present}</Text></View>
          <View style={styles.gridItem}><Text style={styles.gridLabel}>Late</Text><Text style={[styles.gridValue, {color: colors.warning}]}>{summary.overall_late}</Text></View>
          <View style={styles.gridItem}><Text style={styles.gridLabel}>Absent</Text><Text style={[styles.gridValue, {color: colors.error}]}>{summary.overall_absent}</Text></View>
        </View>
      </AppCard>

      <Text style={styles.sectionTitle}>Subject Breakdown</Text>
      {summary.subjects.map(sub => (
        <View key={sub.subject_name} style={styles.subjectRow}>
          <View style={{ flex: 1, paddingRight: spacing.md }}>
            <Text style={styles.subjectName} numberOfLines={1}>{sub.subject_name}</Text>
            <Text style={styles.subjectMetrics}>Present: {sub.present_sessions} | Absent: {sub.absent_sessions}</Text>
          </View>
          <Text style={[styles.subjectPerc, sub.attendance_percentage < 75 && { color: colors.error }]}>
            {sub.attendance_percentage}%
          </Text>
        </View>
      ))}

      <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>Attendance Timeline</Text>
    </View>
  );

  const renderHistoryItem = ({ item }: { item: AttendanceHistoryItem }) => {
    return (
      <View style={styles.historyCard}>
        <View style={styles.historyHeader}>
          <Text style={[styles.historySubject, { flex: 1, paddingRight: spacing.sm }]} numberOfLines={1}>{item.subject}</Text>
          <Text style={styles.historyDate}>{new Date(item.date).toLocaleDateString()}</Text>
        </View>
        <View style={styles.historyDetails}>
          <Text style={styles.historyMethod}>Method: {item.method}</Text>
          <AppBadge 
            label={item.status} 
            variant={item.status === 'ON_TIME' ? 'success' : item.status === 'LATE' ? 'warning' : 'error'} 
          />
        </View>
      </View>
    );
  };

  return (
    <AppScreen backgroundColor={colors.background}>
      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        renderItem={renderHistoryItem}
        contentContainerStyle={styles.listContainer}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={<Text style={styles.emptyText}>No attendance records found.</Text>}
      />
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  listContainer: { padding: spacing.xl, paddingBottom: spacing['4xl'] },
  headerContainer: { marginBottom: spacing.md },
  summaryCard: { 
    padding: spacing.xl,
    backgroundColor: colors.background,
    marginBottom: spacing['2xl'] 
  },
  nameText: { fontSize: 24, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.textPrimary, marginBottom: spacing.md },
  percRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xl },
  percText: { fontSize: 40, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.success },
  gridContainer: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.surface, padding: spacing.lg, borderRadius: 16 },
  gridItem: { alignItems: 'center' },
  gridLabel: { fontSize: 12, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.textTertiary, textTransform: 'uppercase', marginBottom: spacing.xs },
  gridValue: { fontSize: 20, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.textPrimary },
  sectionTitle: { fontSize: 20, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.textPrimary, marginBottom: spacing.lg },
  subjectRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.md },
  subjectName: { fontSize: 16, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.textPrimary, marginBottom: spacing.sm },
  subjectMetrics: { fontSize: 14, fontFamily: typography.fontFamily.medium, fontWeight: typography.weights.medium as any, color: colors.textSecondary },
  subjectPerc: { fontSize: 18, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.success },
  historyCard: { 
    padding: spacing.xl,
    backgroundColor: colors.background,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: spacing.lg,
  },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  historySubject: { fontSize: 18, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.textPrimary },
  historyDate: { fontSize: 14, fontFamily: typography.fontFamily.medium, fontWeight: typography.weights.medium as any, color: colors.textSecondary },
  historyDetails: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  historyMethod: { fontSize: 14, fontFamily: typography.fontFamily.medium, fontWeight: typography.weights.medium as any, color: colors.textSecondary },
  emptyText: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing['4xl'], fontFamily: typography.fontFamily.medium, fontSize: 16 },
});
