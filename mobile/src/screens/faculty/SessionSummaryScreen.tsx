import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { facultyService } from '../../services/facultyService';
import { SessionReportData } from '../../types/attendance';
import { AppScreen, ScreenHeader, ScreenContent, BottomActionArea, ResponsiveGrid } from '../../components/layout';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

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
    <AppScreen backgroundColor={colors.background} padded>
      <ScreenHeader 
        title="Session Closed" 
        subtitle={report.subject}
        showBackButton
        onBackPress={() => navigation.goBack()}
      />
      <ScreenContent>
        <Text style={[styles.subtitle, { marginBottom: spacing.md }]}>
          {report.department_name || 'Not Assigned'} • {report.academic_year || 'Not Assigned'}{'\n'}
          Semester {report.semester || 'N/A'} • Division {report.division || 'None'}
        </Text>

        <ResponsiveGrid columns={2}>
          <TouchableOpacity onPress={() => navTo('PresentStudents')}>
            <AppCard style={styles.card}>
              <Ionicons name="people" size={24} color={colors.success} />
              <Text style={styles.cardValue}>{report.present_count}</Text>
              <Text style={styles.cardLabel}>Present Students</Text>
            </AppCard>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navTo('AbsentStudents')}>
            <AppCard style={styles.card}>
              <Ionicons name="person-remove" size={24} color={colors.warning} />
              <Text style={styles.cardValue}>{report.absent_count}</Text>
              <Text style={styles.cardLabel}>Absent Students</Text>
            </AppCard>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navTo('FraudAttempts')}>
            <AppCard style={styles.card}>
              <Ionicons name="shield" size={24} color={report.fraud_attempts > 0 ? colors.error : colors.success} />
              <Text style={[styles.cardValue, report.fraud_attempts > 0 && { color: colors.error }]}>
                {report.fraud_attempts}
              </Text>
              <Text style={styles.cardLabel}>Fraud Attempts</Text>
            </AppCard>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navTo('SessionReport')}>
            <AppCard style={[styles.card, { backgroundColor: colors.surfaceDark }]}>
              <Ionicons name="document-text" size={24} color={colors.primary} />
              <Text style={[styles.cardValue, { fontSize: typography.sizes.h3, marginTop: spacing.xs }]}>Full Report</Text>
              <Text style={styles.cardLabel}>View metrics & details</Text>
            </AppCard>
          </TouchableOpacity>
        </ResponsiveGrid>
      </ScreenContent>

      <BottomActionArea>
        <AppButton 
          title="Return to Dashboard" 
          onPress={() => navigation.navigate('FacultyDashboard')} 
          variant="secondary"
          fullWidth
          style={styles.actionButton}
        />
      </BottomActionArea>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  subtitle: { fontSize: typography.sizes.body, color: colors.textSecondary },
  card: { alignItems: 'center', padding: spacing.lg, justifyContent: 'center' },
  cardValue: { fontSize: typography.sizes.h2, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginVertical: spacing.xs },
  cardLabel: { fontSize: typography.sizes.caption, color: colors.textSecondary, textAlign: 'center', fontFamily: typography.fontFamily.medium },
  actionButton: { borderRadius: 30 }
});
