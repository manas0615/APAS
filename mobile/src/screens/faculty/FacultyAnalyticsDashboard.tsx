import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { AppScreen, ScreenContent } from '../../components/layout';
import { AppCard } from '../../components/ui/AppCard';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';
import { analyticsService } from '../../services/analyticsService';
import { SubjectMetrics, ClassroomMetrics } from '../../types/analytics';

export const FacultyAnalyticsDashboard = () => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [subjectData, setSubjectData] = useState<SubjectMetrics[]>([]);
  const [classroomData, setClassroomData] = useState<ClassroomMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [subjRes, classRes] = await Promise.all([
        analyticsService.getSubjectMetrics(),
        analyticsService.getClassroomMetrics()
      ]);
      setSubjectData((subjRes.attendance_by_subject || []).map((s: any) => ({
        subjectId: s.subject_name,
        subjectName: s.subject_name,
        attendanceRate: Number(s.attendance_percentage.toFixed(1)),
        totalClasses: s.session_count,
        trend: []
      })));
      setClassroomData((classRes.classrooms || []).map((c: any) => ({
        classroomId: c.classroom || 'Unknown',
        classroomName: c.classroom || 'Unknown Classroom',
        attendanceRate: Number(c.attendance_percentage.toFixed(1)),
        totalClasses: c.sessions_per_classroom,
        trend: []
      })));
    } catch (e) {
      console.error('Failed to fetch faculty analytics', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  return (
    <AppScreen backgroundColor={colors.background}>
      <ScreenContent
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        <View style={styles.headerBar}>
          <Text style={styles.pageTitle}>Analytics Dashboard</Text>
        </View>

        <Text style={styles.title}>Subject Analytics</Text>
        {subjectData.map(subj => (
          <AppCard key={subj.subjectId} style={styles.card}>
            <View style={styles.header}>
              <Text style={styles.name}>{subj.subjectName}</Text>
              <Text style={styles.rate}>{subj.attendanceRate}%</Text>
            </View>
            <Text style={styles.subtext}>Total Classes: {subj.totalClasses}</Text>
            {subj.trend && subj.trend.length > 0 && (
              <View style={styles.trendContainer}>
                {subj.trend.map((t, idx) => (
                  <View key={idx} style={styles.trendRow}>
                    <Text style={styles.trendDate}>{t.date}</Text>
                    <Text style={styles.trendRate}>{t.count} attendees</Text>
                  </View>
                ))}
              </View>
            )}
          </AppCard>
        ))}

        <Text style={styles.title}>Classroom Analytics</Text>
        {classroomData.map(cls => (
          <AppCard key={cls.classroomId} style={styles.card}>
            <View style={styles.header}>
              <Text style={styles.name}>{cls.classroomName}</Text>
              <Text style={styles.rate}>{cls.attendanceRate}%</Text>
            </View>
            <Text style={styles.subtext}>Total Classes: {cls.totalClasses}</Text>
            {cls.trend && cls.trend.length > 0 && (
              <View style={styles.trendContainer}>
                {cls.trend.map((t, idx) => (
                  <View key={idx} style={styles.trendRow}>
                    <Text style={styles.trendDate}>{t.date}</Text>
                    <Text style={styles.trendRate}>{t.count} attendees</Text>
                  </View>
                ))}
              </View>
            )}
          </AppCard>
        ))}
      </ScreenContent>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: { padding: spacing.md, paddingBottom: spacing['4xl'] },
  headerBar: {
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pageTitle: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold as any,
    color: colors.textPrimary,
  },
  title: { 
    fontSize: 20, 
    fontFamily: typography.fontFamily.bold, 
    color: colors.textPrimary, 
    marginBottom: spacing.md, 
    marginTop: spacing.md 
  },
  card: { 
    marginBottom: spacing.md, 
    padding: spacing.md, 
    borderRadius: 24, 
    backgroundColor: colors.background, 
    shadowColor: colors.textPrimary, 
    shadowOffset: { width: 0, height: 8 }, 
    shadowOpacity: 0.08, 
    shadowRadius: 24,
  },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: spacing.md 
  },
  name: { 
    fontSize: 22, 
    fontFamily: typography.fontFamily.bold, 
    color: colors.textPrimary 
  },
  rate: { 
    fontSize: 22, 
    fontFamily: typography.fontFamily.bold, 
    color: colors.primary 
  },
  subtext: { 
    fontSize: 14, 
    fontFamily: typography.fontFamily.medium,
    color: colors.textSecondary 
  },
  trendContainer: { 
    marginTop: spacing.lg, 
    paddingTop: spacing.md 
  },
  trendRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginBottom: spacing.xs 
  },
  trendDate: { 
    fontSize: 14, 
    fontFamily: typography.fontFamily.medium,
    color: colors.textSecondary 
  },
  trendRate: { 
    fontSize: 14, 
    color: colors.textPrimary, 
    fontFamily: typography.fontFamily.semiBold 
  },
});
