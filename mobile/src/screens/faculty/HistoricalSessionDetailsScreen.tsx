import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { attendanceService } from '../../services/attendanceService';
import env from '../../config/env';
import { useAuthStore } from '../../store/authStore';
import { SessionReportData } from '../../types/attendance';
import { AppScreen, ScreenHeader, ScreenContent, ScreenSection, ResponsiveGrid } from '../../components/layout';
import { AppCard } from '../../components/ui/AppCard';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';

export const HistoricalSessionDetailsScreen = ({ route, navigation }: any) => {
  const { sessionId } = route.params;
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [report, setReport] = useState<SessionReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const { accessToken } = useAuthStore();

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const data = await attendanceService.getHistoricalSessionDetails(sessionId);
        setReport(data);
      } catch (e) {
        console.error('Failed to fetch historical session report', e);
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

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDuration = (seconds?: number) => {
    if (seconds === undefined || seconds === null) return 'N/A';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}m ${s}s`;
  };

  const handleExport = (format: 'pdf' | 'csv') => {
    setExporting(true);
    const url = `${env.API_URL}/attendance/sessions/${sessionId}/export/${format}`;
    const filename = `session_${sessionId}_report.${format}`;
    const fileUri = `${FileSystem.documentDirectory}${filename}`;

    FileSystem.downloadAsync(url, fileUri, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }).then(async ({ uri, status }) => {
      setExporting(false);
      if (status === 200) {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: format === 'pdf' ? 'application/pdf' : 'text/csv' });
        } else {
          Alert.alert('Export Successful', `File saved to ${uri}`);
        }
      } else {
        Alert.alert('Export Failed', 'Failed to generate report from server.');
      }
    }).catch((e) => {
      setExporting(false);
      console.error(e);
      Alert.alert('Export Error', 'An error occurred during export.');
    });
  };

  const showExportMenu = () => {
    Alert.alert(
      "Export Report",
      "Choose a format to export this session report:",
      [
        { text: "Export as PDF", onPress: () => handleExport('pdf') },
        { text: "Export as CSV", onPress: () => handleExport('csv') },
        { text: "Cancel", style: "cancel" }
      ]
    );
  };

  return (
    <AppScreen backgroundColor={colors.background}>
      <ScreenHeader 
        title="Session Details"
        subtitle={report.subject}
        showBackButton
        onBackPress={() => navigation.goBack()}
        rightContent={
          <TouchableOpacity 
            style={[styles.exportBtn, exporting && { opacity: 0.7 }]} 
            onPress={showExportMenu}
            disabled={exporting}
            activeOpacity={0.8}
          >
            {exporting ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="download-outline" size={20} color={colors.primary} />
            )}
            <Text style={styles.exportBtnText}>{exporting ? 'Exporting' : 'Export'}</Text>
          </TouchableOpacity>
        }
      />
      <ScreenContent>
        <ScreenSection title="CORE STATISTICS">
          <ResponsiveGrid columns={2}>
            <AppCard style={styles.gridCard}>
              <Text style={styles.gridLabel} numberOfLines={1} adjustsFontSizeToFit>Present</Text>
              <Text style={[styles.gridValue, { color: colors.success }]}>{report.present_count}</Text>
            </AppCard>
            <AppCard style={styles.gridCard}>
              <Text style={styles.gridLabel} numberOfLines={1} adjustsFontSizeToFit>Absent</Text>
              <Text style={[styles.gridValue, { color: colors.warning }]}>{report.absent_count}</Text>
            </AppCard>
            <AppCard style={styles.gridCard}>
              <Text style={styles.gridLabel} numberOfLines={1} adjustsFontSizeToFit>Attendance</Text>
              <Text style={[styles.gridValue, { color: colors.primary }]}>{report.attendance_percentage.toFixed(0)}%</Text>
            </AppCard>
            <AppCard style={styles.gridCard}>
              <Text style={styles.gridLabel} numberOfLines={1} adjustsFontSizeToFit>Fraud Flags</Text>
              <Text style={[styles.gridValue, { color: report.fraud_attempts > 0 ? colors.error : colors.success }]}>{report.fraud_attempts}</Text>
            </AppCard>
          </ResponsiveGrid>
        </ScreenSection>

        <ScreenSection title="SESSION METADATA">
          <AppCard style={styles.card}>
            <View style={styles.metaRow}><Text style={styles.metaLabel}>Subject</Text><Text style={styles.metaValue}>{report.subject}</Text></View>
            <View style={styles.metaRow}><Text style={styles.metaLabel}>Faculty</Text><Text style={styles.metaValue}>{report.faculty_name}</Text></View>
            <View style={styles.metaRow}><Text style={styles.metaLabel}>Classroom</Text><Text style={styles.metaValue}>{report.classroom || 'N/A'}</Text></View>
            <View style={styles.metaRow}><Text style={styles.metaLabel}>Duration</Text><Text style={styles.metaValue}>{report.duration_minutes} mins</Text></View>
            <View style={styles.metaRow}><Text style={styles.metaLabel}>Start Time</Text><Text style={styles.metaValue}>{formatTime(report.started_at)}</Text></View>
            <View style={[styles.metaRow, { borderBottomWidth: 0 }]}><Text style={styles.metaLabel}>End Time</Text><Text style={styles.metaValue}>{formatTime(report.ended_at)}</Text></View>
          </AppCard>
        </ScreenSection>

        <ScreenSection title="BEHAVIORAL METRICS">
          <AppCard style={styles.card}>
            <View style={styles.metaRow}><Text style={styles.metaLabel}>Earliest Check-in</Text><Text style={styles.metaValue}>{formatTime(report.earliest_check_in)}</Text></View>
            <View style={styles.metaRow}><Text style={styles.metaLabel}>Latest Check-in</Text><Text style={styles.metaValue}>{formatTime(report.latest_check_in)}</Text></View>
            <View style={[styles.metaRow, { borderBottomWidth: 0 }]}><Text style={styles.metaLabel}>Avg Check-in Delay</Text><Text style={styles.metaValue}>{formatDuration(report.average_check_in_delay_seconds)}</Text></View>
          </AppCard>
        </ScreenSection>

      </ScreenContent>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { padding: spacing.xl, paddingBottom: spacing['4xl'] },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start',
    marginBottom: spacing['2xl']
  },
  headerTextContainer: {
    flex: 1,
    paddingRight: spacing.md,
  },
  title: {
    fontSize: 22,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  exportBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: colors.surface, 
    paddingHorizontal: spacing.lg, 
    paddingVertical: spacing.sm, 
    borderRadius: 30,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  exportBtnText: { 
    color: colors.primary, 
    fontFamily: typography.fontFamily.bold, 
    fontWeight: typography.weights.bold,
    marginLeft: spacing.xs,
    fontSize: 14,
  },
  sectionTitle: { 
    fontSize: 12, 
    fontFamily: typography.fontFamily.bold, 
    fontWeight: typography.weights.bold, 
    color: colors.textTertiary, 
    marginBottom: spacing.md, 
    letterSpacing: 1,
  },
  card: { 
    padding: spacing.xl,
    backgroundColor: colors.background,
    marginBottom: spacing.xl,
  },
  metaRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start',
    paddingVertical: spacing.md, 
    borderBottomWidth: 1, 
    borderBottomColor: colors.border 
  },
  metaLabel: { 
    fontSize: 14, 
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
    flexShrink: 0,
    marginRight: spacing.md,
  },
  metaValue: { 
    fontSize: 14, 
    fontFamily: typography.fontFamily.bold, 
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  gridContainer: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'space-between', 
    marginBottom: spacing.xl,
  },
  gridCard: { 
    alignItems: 'center', 
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    backgroundColor: colors.background,
  },
  gridLabel: { 
    fontSize: 10, 
    fontFamily: typography.fontFamily.semiBold, 
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary, 
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
  },
  gridValue: { 
    fontSize: 24, 
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
  }
});
