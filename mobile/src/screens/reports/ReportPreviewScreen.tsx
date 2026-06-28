import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useAuthStore } from '../../store/authStore';
import { AppScreen, ScreenHeader, ScreenContent, BottomActionArea, ResponsiveGrid } from '../../components/layout';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';
import { reportsService, FacultyReportResponse, StudentReportResponse } from '../../services/reportsService';

export const ReportPreviewScreen = ({ route, navigation }: any) => {
  const { reportType, startDate, endDate, role, subjectName } = route.params;
  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  const token = useAuthStore((state) => state.accessToken);

  const [data, setData] = useState<FacultyReportResponse | StudentReportResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (role === 'FACULTY') {
          const res = await reportsService.getFacultyReport(reportType, startDate, endDate, subjectName);
          setData(res);
        } else {
          const res = await reportsService.getStudentReport(reportType, startDate, endDate, subjectName);
          setData(res);
        }
      } catch (e) {
        console.error('Failed to fetch report data', e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [reportType, startDate, endDate, role]);

  const handleDownloadPdf = async () => {
    try {
      const url = role === 'FACULTY' 
          ? reportsService.getFacultyPdfUrl(reportType, startDate, endDate, subjectName)
          : reportsService.getStudentPdfUrl(reportType, startDate, endDate, subjectName);
      
      const filename = `Report_${reportType}_${new Date().getTime()}.pdf`;
      const fileUri = `${FileSystem.documentDirectory}${filename}`;
      
      setLoading(true);
      const downloadRes = await FileSystem.downloadAsync(url, fileUri, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setLoading(false);
      
      if (downloadRes.status === 200) {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(downloadRes.uri);
        } else {
          Alert.alert("Success", "File downloaded to app storage. Sharing is not available on this device.");
        }
      } else {
        Alert.alert("Download Failed", "Could not generate or download the PDF.");
      }
    } catch (e) {
      setLoading(false);
      console.error(e);
      Alert.alert("Error", "An error occurred during download.");
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const url = role === 'FACULTY' 
          ? reportsService.getFacultyCsvUrl(reportType, startDate, endDate, subjectName)
          : reportsService.getStudentCsvUrl(reportType, startDate, endDate, subjectName);
      
      const filename = `Report_${reportType}_${new Date().getTime()}.csv`;
      const fileUri = `${FileSystem.documentDirectory}${filename}`;
      
      setLoading(true);
      const downloadRes = await FileSystem.downloadAsync(url, fileUri, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setLoading(false);
      
      if (downloadRes.status === 200) {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(downloadRes.uri);
        } else {
          Alert.alert("Success", "File downloaded to app storage. Sharing is not available on this device.");
        }
      } else {
        Alert.alert("Download Failed", "Could not generate or download the CSV.");
      }
    } catch (e) {
      setLoading(false);
      console.error(e);
      Alert.alert("Error", "An error occurred during download.");
    }
  };

  if (loading) {
    return (
      <AppScreen backgroundColor={colors.background}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ marginTop: spacing.md, color: colors.textSecondary }}>Generating Report...</Text>
        </View>
      </AppScreen>
    );
  }

  if (!data) {
    return (
      <AppScreen backgroundColor={colors.background}>
        <View style={styles.center}>
          <Text style={{ color: colors.textSecondary }}>Failed to load report.</Text>
        </View>
      </AppScreen>
    );
  }

  const isFaculty = role === 'FACULTY';
  const facData = data as FacultyReportResponse;

  return (
    <AppScreen backgroundColor={colors.background}>
      <ScreenHeader 
        title="Report Preview" 
        subtitle={`${reportType.toUpperCase()} ${startDate ? `(${startDate} - ${endDate})` : ''} ${subjectName ? `- ${subjectName}` : ''}`} 
        showBackButton 
        onBackPress={() => navigation.goBack()} 
      />
      <ScreenContent>

        <AppCard style={styles.card}>
          <Text style={styles.cardTitle}>Summary</Text>
          <ResponsiveGrid columns={3}>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Total Sessions</Text>
              <Text style={styles.gridValue}>{data.summary.total_sessions}</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Expected</Text>
              <Text style={styles.gridValue}>{data.summary.expected_attendance}</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Attendance %</Text>
              <Text style={[styles.gridValue, { color: colors.primary }]}>{data.summary.attendance_percentage}%</Text>
            </View>
          </ResponsiveGrid>
        </AppCard>

        <AppCard style={styles.card}>
          <Text style={styles.cardTitle}>Subject Breakdown</Text>
          {data.subject_breakdown.map((sub, idx) => (
            <View key={idx} style={styles.row}>
              <Text style={styles.rowText}>{sub.subject_name}</Text>
              <Text style={styles.rowSubtext}>{sub.percentage}%</Text>
            </View>
          ))}
          {data.subject_breakdown.length === 0 && <Text style={styles.rowText}>No subject data.</Text>}
        </AppCard>

        {isFaculty && facData.defaulters && (
          <AppCard style={styles.card}>
            <Text style={styles.cardTitle}>Defaulters ({'<'} 75%)</Text>
            {facData.defaulters.slice(0, 5).map((d, idx) => (
              <View key={idx} style={styles.row}>
                <Text style={styles.rowText}>{d.full_name} ({d.prn})</Text>
                <Text style={[styles.rowSubtext, { color: colors.error }]}>{d.attendance_percentage}%</Text>
              </View>
            ))}
            {facData.defaulters.length === 0 && <Text style={styles.rowText}>No defaulters found.</Text>}
            {facData.defaulters.length > 5 && <Text style={styles.rowText}>...and {facData.defaulters.length - 5} more. Export PDF to see all.</Text>}
          </AppCard>
        )}

        {isFaculty && facData.top_performers && (
          <AppCard style={styles.card}>
            <Text style={styles.cardTitle}>Top Performers ({'>'} 90%)</Text>
            {facData.top_performers.slice(0, 5).map((d, idx) => (
              <View key={idx} style={styles.row}>
                <Text style={styles.rowText}>{d.full_name} ({d.prn})</Text>
                <Text style={[styles.rowSubtext, { color: colors.success }]}>{d.attendance_percentage}%</Text>
              </View>
            ))}
            {facData.top_performers.length === 0 && <Text style={styles.rowText}>No top performers found.</Text>}
            {facData.top_performers.length > 5 && <Text style={styles.rowText}>...and {facData.top_performers.length - 5} more. Export PDF to see all.</Text>}
          </AppCard>
        )}
      </ScreenContent>
      <BottomActionArea>
        <View style={styles.actionRow}>
          <AppButton title="Export PDF" size="lg" onPress={handleDownloadPdf} style={styles.exportBtn} variant="primary" />
          <AppButton title="Export CSV" size="lg" onPress={handleDownloadCsv} style={styles.exportBtn} variant="outline" />
        </View>
      </BottomActionArea>
    </AppScreen>
  );
};
const getStyles = (colors: Colors) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  exportBtn: { flex: 1, borderRadius: 30 },
  card: { 
    marginBottom: spacing.xl, 
    padding: spacing.xl, 
    borderRadius: 24, 
    backgroundColor: colors.background, 
    shadowColor: colors.textPrimary, 
    shadowOffset: { width: 0, height: 8 }, 
    shadowOpacity: 0.08, 
    shadowRadius: 24,
  },
  cardTitle: { fontSize: 20, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginBottom: spacing.lg },
  gridItem: { marginBottom: spacing.md, flex: 1 },
  gridLabel: { fontSize: 12, fontFamily: typography.fontFamily.semiBold, color: colors.textSecondary, marginBottom: 4, textTransform: 'uppercase' },
  gridValue: { fontSize: 24, fontFamily: typography.fontFamily.bold, color: colors.textPrimary },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.md, borderBottomWidth: 0 },
  rowText: { fontSize: 16, fontFamily: typography.fontFamily.medium, color: colors.textPrimary },
  rowSubtext: { fontSize: 16, fontFamily: typography.fontFamily.bold, color: colors.textPrimary }
});
