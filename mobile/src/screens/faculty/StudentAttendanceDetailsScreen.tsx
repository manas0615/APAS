import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { AppScreen } from '../../components/ui/AppScreen';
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
          <View>
            <Text style={styles.subjectName}>{sub.subject_name}</Text>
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
          <Text style={styles.historySubject}>{item.subject}</Text>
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
  listContainer: { padding: spacing.md, paddingBottom: spacing['4xl'] },
  headerContainer: { marginBottom: spacing.md },
  summaryCard: { marginBottom: spacing.lg },
  nameText: { fontSize: typography.sizes.h2, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginBottom: spacing.sm },
  percRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  percText: { fontSize: typography.sizes.h1, fontFamily: typography.fontFamily.bold, color: colors.success },
  gridContainer: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.background, padding: spacing.sm, borderRadius: 8 },
  gridItem: { alignItems: 'center' },
  gridLabel: { fontSize: typography.sizes.caption, color: colors.textTertiary, marginBottom: 2 },
  gridValue: { fontSize: typography.sizes.bodyLarge, fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary },
  sectionTitle: { fontSize: typography.sizes.h3, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginBottom: spacing.md },
  subjectRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  subjectName: { fontSize: typography.sizes.body, fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary },
  subjectMetrics: { fontSize: typography.sizes.caption, color: colors.textSecondary, marginTop: 2 },
  subjectPerc: { fontSize: typography.sizes.bodyLarge, fontFamily: typography.fontFamily.bold, color: colors.success },
  historyCard: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: borderRadius.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  historySubject: { fontSize: typography.sizes.body, fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary },
  historyDate: { fontSize: typography.sizes.caption, color: colors.textSecondary },
  historyDetails: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  historyMethod: { fontSize: typography.sizes.caption, color: colors.textSecondary },
  emptyText: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.xl },
});
