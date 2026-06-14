import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { facultyService } from '../../services/facultyService';
import env from '../../config/env';
import { useAuthStore } from '../../store/authStore';
import { SessionReportData } from '../../types/attendance';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';

export const SessionReportScreen = ({ route }: any) => {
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

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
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
      <ScrollView contentContainerStyle={styles.container}>
        
        {/* Export Button Placeholder */}
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={[styles.exportBtn, exporting && { opacity: 0.7 }]} 
            onPress={showExportMenu}
            disabled={exporting}
          >
            {exporting ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="download-outline" size={20} color={colors.primary} />
            )}
            <Text style={styles.exportBtnText}>{exporting ? 'Exporting...' : 'Export Report'}</Text>
          </TouchableOpacity>
        </View>

        {/* Metadata Section */}
        <Text style={styles.sectionTitle}>Session Metadata</Text>
        <AppCard style={styles.card}>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Subject</Text><Text style={styles.metaValue}>{report.subject}</Text></View>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Faculty</Text><Text style={styles.metaValue}>{report.faculty_name}</Text></View>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Department</Text><Text style={styles.metaValue}>{report.department_name || 'Not Assigned'}</Text></View>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Academic Year</Text><Text style={styles.metaValue}>{report.academic_year || 'Not Assigned'}</Text></View>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Semester</Text><Text style={styles.metaValue}>{report.semester || 'N/A'}</Text></View>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Division</Text><Text style={styles.metaValue}>{report.division || 'None'}</Text></View>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Classroom</Text><Text style={styles.metaValue}>{report.classroom || 'N/A'}</Text></View>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Duration</Text><Text style={styles.metaValue}>{report.duration_minutes} mins</Text></View>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Start Time</Text><Text style={styles.metaValue}>{formatTime(report.started_at)}</Text></View>
          <View style={[styles.metaRow, { borderBottomWidth: 0 }]}><Text style={styles.metaLabel}>End Time</Text><Text style={styles.metaValue}>{formatTime(report.ended_at)}</Text></View>
        </AppCard>

        {/* Core Stats Section */}
        <Text style={styles.sectionTitle}>Core Statistics</Text>
        <View style={styles.gridContainer}>
          <AppCard style={styles.gridCard}>
            <Text style={styles.gridLabel}>Present</Text>
            <Text style={[styles.gridValue, { color: colors.success }]}>{report.present_count}</Text>
          </AppCard>
          <AppCard style={styles.gridCard}>
            <Text style={styles.gridLabel}>Absent</Text>
            <Text style={[styles.gridValue, { color: colors.warning }]}>{report.absent_count}</Text>
          </AppCard>
          <AppCard style={styles.gridCard}>
            <Text style={styles.gridLabel}>Attendance %</Text>
            <Text style={[styles.gridValue, { color: colors.primary }]}>{report.attendance_percentage.toFixed(1)}%</Text>
          </AppCard>
          <AppCard style={styles.gridCard}>
            <Text style={styles.gridLabel}>Fraud Flags</Text>
            <Text style={[styles.gridValue, { color: report.fraud_attempts > 0 ? colors.error : colors.success }]}>{report.fraud_attempts}</Text>
          </AppCard>
        </View>

        {/* Operational Metrics Section */}
        <Text style={styles.sectionTitle}>Behavioral Metrics</Text>
        <AppCard style={styles.card}>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Earliest Check-in</Text><Text style={styles.metaValue}>{formatTime(report.earliest_check_in)}</Text></View>
          <View style={styles.metaRow}><Text style={styles.metaLabel}>Latest Check-in</Text><Text style={styles.metaValue}>{formatTime(report.latest_check_in)}</Text></View>
          <View style={[styles.metaRow, { borderBottomWidth: 0 }]}><Text style={styles.metaLabel}>Avg Check-in Delay</Text><Text style={styles.metaValue}>{formatDuration(report.average_check_in_delay_seconds)}</Text></View>
        </AppCard>

        {/* Fraud Metrics Section */}
        <Text style={styles.sectionTitle}>Fraud Metrics</Text>
        <AppCard style={styles.card}>
          <View style={[styles.metaRow, { borderBottomWidth: 0 }]}><Text style={styles.metaLabel}>Device Mismatch</Text><Text style={styles.metaValue}>{report.device_mismatch_attempts || 0}</Text></View>
        </AppCard>

      </ScrollView>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { padding: spacing.md, paddingBottom: spacing['4xl'] },
  headerActions: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: spacing.sm },
  exportBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.full, borderWidth: 1, borderColor: colors.primary },
  exportBtnText: { color: colors.primary, fontFamily: typography.fontFamily.semiBold, marginLeft: spacing.xs },
  sectionTitle: { fontSize: typography.sizes.h3, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginBottom: spacing.sm, marginTop: spacing.lg },
  card: { padding: spacing.md },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  metaLabel: { fontSize: typography.sizes.body, color: colors.textSecondary },
  metaValue: { fontSize: typography.sizes.body, fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm },
  gridCard: { width: '48%', alignItems: 'center', paddingVertical: spacing.md },
  gridLabel: { fontSize: typography.sizes.caption, color: colors.textSecondary, marginBottom: spacing.xs },
  gridValue: { fontSize: typography.sizes.h2, fontFamily: typography.fontFamily.bold }
});
