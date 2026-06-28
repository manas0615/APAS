import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { AppScreen } from '../components/layout/AppScreen';
import { AppCard } from '../components/ui/AppCard';
import { AppBadge } from '../components/ui/AppBadge';
import { AppButton } from '../components/ui/AppButton';
import { useTheme, useStyles, Colors } from '../theme';
import { spacing, typography } from '../theme/tokens';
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
            style={styles.resolveButton}
            onPress={() => handleResolve(item.id)} 
          />
        )}
      </View>
    </AppCard>
  );

  return (
    <AppScreen backgroundColor={colors.background}>
      <View style={styles.headerContainer}>
        <Text style={styles.pageTitle}>Warning Center</Text>
        <Text style={styles.pageSubtitle}>Monitor and resolve student alerts</Text>
      </View>
      
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'] as const}
          keyExtractor={(item) => item}
          renderItem={({ item: status }) => (
            <TouchableOpacity 
              style={[styles.filterChip, filterStatus === status && styles.filterChipActive]}
              onPress={() => setFilterStatus(status)}
            >
              <Text style={[styles.filterText, filterStatus === status && styles.filterTextActive]}>
                {status.replace('_', ' ')}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ paddingHorizontal: spacing.xl, gap: spacing.sm }}
        />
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
  headerContainer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  pageTitle: {
    fontSize: 28,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  pageSubtitle: {
    fontSize: 16,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
  filterContainer: {
    marginBottom: spacing.md,
  },
  filterChip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 30, // Pill shaped
    backgroundColor: colors.surface,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  filterText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
  },
  filterTextActive: {
    color: '#FFF',
  },
  listContainer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing['4xl'],
  },
  card: {
    marginBottom: spacing.xl,
    borderRadius: 24, // Rounded cards
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 20,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  studentPrn: {
    fontSize: 14,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
  ruleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  severityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.sm,
  },
  ruleName: {
    fontSize: 16,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
  },
  message: {
    fontSize: 15,
    fontFamily: typography.fontFamily.regular,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textTertiary,
  },
  resolveButton: {
    borderRadius: 30, // Pill shaped button
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontFamily: typography.fontFamily.medium,
    marginTop: spacing['4xl'],
    fontSize: 16,
  },
});
