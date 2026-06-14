import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { AppScreen } from '../components/ui/AppScreen';
import { AppCard } from '../components/ui/AppCard';
import { AppBadge } from '../components/ui/AppBadge';
import { AppButton } from '../components/ui/AppButton';
import { useTheme, useStyles, Colors } from '../theme';
import { spacing, typography, borderRadius } from '../theme/tokens';
import { earlyWarningService } from '../services/earlyWarningService';
import { EarlyWarningAlert, AlertStatus, AlertSeverity } from '../types/earlyWarning';

export const EarlyWarningCenter = () => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [alerts, setAlerts] = useState<EarlyWarningAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<AlertStatus | 'ALL'>('ALL');

  const fetchAlerts = async () => {
    try {
      const data = await earlyWarningService.getAlerts(filterStatus !== 'ALL' ? { status: [filterStatus] } : undefined);
      setAlerts(data);
    } catch (e) {
      console.error('Failed to fetch alerts', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [filterStatus]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAlerts();
  };

  const handleResolve = async (alertId: string) => {
    try {
      await earlyWarningService.updateAlertStatus(alertId, 'RESOLVED', 'Resolved via Mobile App');
      Alert.alert('Success', 'Alert marked as resolved.');
      fetchAlerts();
    } catch (e) {
      Alert.alert('Error', 'Failed to resolve alert.');
    }
  };

  const getSeverityColor = (severity: AlertSeverity) => {
    switch (severity) {
      case 'CRITICAL': return colors.error;
      case 'HIGH': return '#F59E0B'; // Orange
      case 'MEDIUM': return colors.warning;
      case 'LOW': return colors.info;
      default: return colors.textSecondary;
    }
  };

  const renderItem = ({ item }: { item: EarlyWarningAlert }) => (
    <AppCard style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.studentInfo}>
          <Text style={styles.studentName}>{item.studentName}</Text>
          <Text style={styles.studentPrn}>{item.studentRollNumber}</Text>
        </View>
        <AppBadge 
          label={item.status} 
          variant={item.status === 'OPEN' ? 'warning' : 'success'} 
        />
      </View>
      
      <View style={styles.ruleContainer}>
        <View style={[styles.severityDot, { backgroundColor: getSeverityColor(item.severity) }]} />
        <Text style={styles.ruleName}>{item.ruleName}</Text>
      </View>
      
      <Text style={styles.message}>{item.message}</Text>
      
      <View style={styles.metaRow}>
        <Text style={styles.dateText}>{new Date(item.createdAt).toLocaleDateString()}</Text>
        {item.status === 'OPEN' && (
          <AppButton 
            title="Resolve" 
            size="sm" 
            variant="outline"
            onPress={() => handleResolve(item.id)} 
          />
        )}
      </View>
    </AppCard>
  );

  return (
    <AppScreen backgroundColor={colors.background}>
      <View style={styles.filterContainer}>
        {(['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'] as const).map(status => (
          <TouchableOpacity 
            key={status} 
            style={[styles.filterChip, filterStatus === status && { backgroundColor: colors.primary }]}
            onPress={() => setFilterStatus(status)}
          >
            <Text style={[styles.filterText, filterStatus === status && { color: '#FFF' }]}>{status}</Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <FlatList
        data={alerts}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={!loading ? <Text style={styles.emptyText}>No alerts found.</Text> : null}
      />
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  listContainer: { padding: spacing.md, paddingBottom: spacing['4xl'] },
  filterContainer: { flexDirection: 'row', padding: spacing.md, gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  filterChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: borderRadius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  filterText: { fontSize: typography.sizes.caption, color: colors.textSecondary, fontFamily: typography.fontFamily.medium },
  card: { marginBottom: spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  studentInfo: { flex: 1 },
  studentName: { fontSize: typography.sizes.bodyLarge, fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary },
  studentPrn: { fontSize: typography.sizes.caption, color: colors.textSecondary },
  ruleContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  severityDot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.sm },
  ruleName: { fontSize: typography.sizes.body, fontFamily: typography.fontFamily.medium, color: colors.textPrimary },
  message: { fontSize: typography.sizes.body, color: colors.textSecondary, marginBottom: spacing.md },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateText: { fontSize: typography.sizes.caption, color: colors.textTertiary },
  emptyText: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.xl },
});
