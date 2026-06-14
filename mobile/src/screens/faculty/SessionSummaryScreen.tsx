import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { facultyService } from '../../services/facultyService';
import { SessionReportData } from '../../types/attendance';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';

export const SessionSummaryScreen = ({ route, navigation }: any) => {
  const { sessionId } = route.params;
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [report, setReport] = useState<SessionReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const data = await facultyService.getSessionReport(sessionId);
        setReport(data);
      } catch (e) {
        console.error('Failed to fetch session report', e);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [sessionId]);

  if (loading || !report) {
    return (
      <AppScreen backgroundColor={colors.background}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </AppScreen>
    );
  }

  const navTo = (screen: string) => {
    navigation.navigate(screen, { sessionId, subjectName: report.subject });
  };

  return (
    <AppScreen backgroundColor={colors.background}>
      <View style={styles.container}>
        <Text style={styles.title}>Session Closed</Text>
        <Text style={styles.subtitle}>{report.subject}</Text>
        <Text style={[styles.subtitle, { marginTop: -16 }]}>
          {report.department_name || 'Not Assigned'} • {report.academic_year || 'Not Assigned'}
        </Text>
        <Text style={[styles.subtitle, { marginTop: -16, fontSize: typography.sizes.body }]}>
          Semester {report.semester || 'N/A'} • Division {report.division || 'None'}
        </Text>

        <View style={styles.grid}>
          <TouchableOpacity style={styles.cardWrapper} onPress={() => navTo('PresentStudents')}>
            <AppCard style={styles.card}>
              <Ionicons name="people" size={24} color={colors.success} />
              <Text style={styles.cardValue}>{report.present_count}</Text>
              <Text style={styles.cardLabel}>Present Students</Text>
            </AppCard>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cardWrapper} onPress={() => navTo('AbsentStudents')}>
            <AppCard style={styles.card}>
              <Ionicons name="person-remove" size={24} color={colors.warning} />
              <Text style={styles.cardValue}>{report.absent_count}</Text>
              <Text style={styles.cardLabel}>Absent Students</Text>
            </AppCard>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cardWrapper} onPress={() => navTo('FraudAttempts')}>
            <AppCard style={styles.card}>
              <Ionicons name="shield" size={24} color={report.fraud_attempts > 0 ? colors.error : colors.success} />
              <Text style={[styles.cardValue, report.fraud_attempts > 0 && { color: colors.error }]}>
                {report.fraud_attempts}
              </Text>
              <Text style={styles.cardLabel}>Fraud Attempts</Text>
            </AppCard>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cardWrapper} onPress={() => navTo('SessionReport')}>
            <AppCard style={[styles.card, { backgroundColor: colors.surfaceDark }]}>
              <Ionicons name="document-text" size={24} color={colors.primary} />
              <Text style={[styles.cardValue, { fontSize: typography.sizes.h3, marginTop: spacing.xs }]}>Full Report</Text>
              <Text style={styles.cardLabel}>View metrics & details</Text>
            </AppCard>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <AppButton 
            title="Return to Dashboard" 
            onPress={() => navigation.navigate('FacultyDashboard')} 
            variant="secondary"
          />
        </View>
      </View>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, padding: spacing.md },
  title: { fontSize: typography.sizes.h1, fontFamily: typography.fontFamily.bold, color: colors.textPrimary },
  subtitle: { fontSize: typography.sizes.body, color: colors.textSecondary, marginBottom: spacing.xl },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.md },
  cardWrapper: { width: '47%' },
  card: { alignItems: 'center', padding: spacing.lg, minHeight: 140, justifyContent: 'center' },
  cardValue: { fontSize: typography.sizes.h2, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginVertical: spacing.xs },
  cardLabel: { fontSize: typography.sizes.caption, color: colors.textSecondary, textAlign: 'center', fontFamily: typography.fontFamily.medium },
  footer: { marginTop: 'auto', paddingTop: spacing.xl, paddingBottom: spacing.md }
});
