import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput } from 'react-native';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

export const ReportsScreen = ({ navigation }: any) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [subjectName, setSubjectName] = useState('');

  const handleReportSelect = (type: string, start?: string, end?: string) => {
    if (type === 'custom') {
      if (!start || !end) {
        Alert.alert("Validation Error", "Please enter both start and end dates (YYYY-MM-DD).");
        return;
      }
      if (new Date(end) < new Date(start)) {
        Alert.alert("Validation Error", "end_date cannot be earlier than start_date.");
        return;
      }
    }
    
    navigation.navigate('ReportPreview', {
      reportType: type,
      startDate: start,
      endDate: end,
      role: 'FACULTY',
      subjectName: subjectName.trim() || undefined
    });
  };

  return (
    <AppScreen backgroundColor={colors.background}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Generate Reports</Text>
        <Text style={styles.subtitle}>Select a reporting period to preview and export analytics.</Text>

        <AppCard style={styles.card}>
          <Text style={styles.cardTitle}>Filter by Subject (Optional)</Text>
          <Text style={styles.label}>Subject Name</Text>
          <TextInput
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
            placeholder="e.g. Data Structures"
            placeholderTextColor={colors.textTertiary}
            value={subjectName}
            onChangeText={setSubjectName}
          />
        </AppCard>

        <AppCard style={styles.card}>
          <Text style={styles.cardTitle}>Quick Reports</Text>
          <TouchableOpacity style={styles.row} onPress={() => handleReportSelect('daily')}>
            <Text style={styles.rowText}>Daily Report</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={() => handleReportSelect('weekly')}>
            <Text style={styles.rowText}>Weekly Report (Last 7 Days)</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={() => handleReportSelect('monthly')}>
            <Text style={styles.rowText}>Monthly Report (Last 30 Days)</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={() => handleReportSelect('semester')}>
            <Text style={styles.rowText}>Semester Report</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={() => handleReportSelect('yearly')}>
            <Text style={styles.rowText}>Academic Year Report</Text>
          </TouchableOpacity>
        </AppCard>

        <AppCard style={styles.card}>
          <Text style={styles.cardTitle}>Custom Range</Text>
          <Text style={styles.label}>From Date (YYYY-MM-DD)</Text>
          <TextInput
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
            placeholder="e.g. 2026-06-01"
            placeholderTextColor={colors.textTertiary}
            value={customStart}
            onChangeText={setCustomStart}
          />
          <Text style={styles.label}>To Date (YYYY-MM-DD)</Text>
          <TextInput
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
            placeholder="e.g. 2026-06-15"
            placeholderTextColor={colors.textTertiary}
            value={customEnd}
            onChangeText={setCustomEnd}
          />
          <AppButton 
            title="Generate Custom Report" 
            onPress={() => handleReportSelect('custom', customStart, customEnd)}
            style={{ marginTop: spacing.md }}
          />
        </AppCard>

      </ScrollView>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: { padding: spacing.md, paddingBottom: spacing['4xl'] },
  title: { fontSize: typography.sizes.h2, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginBottom: spacing.xs },
  subtitle: { fontSize: typography.sizes.body, color: colors.textSecondary, marginBottom: spacing.xl },
  card: { marginBottom: spacing.lg, padding: spacing.md },
  cardTitle: { fontSize: typography.sizes.h3, fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary, marginBottom: spacing.md },
  row: { paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowText: { fontSize: typography.sizes.bodyLarge, color: colors.primary, fontFamily: typography.fontFamily.medium },
  label: { fontSize: typography.sizes.caption, color: colors.textSecondary, marginBottom: spacing.xs, marginTop: spacing.sm },
  input: { borderWidth: 1, borderRadius: 8, padding: spacing.sm, fontSize: typography.sizes.body }
});
