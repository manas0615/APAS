import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { studentService } from '../../services/studentService';
import { AttendanceHistoryItem } from '../../types/attendance';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppSkeletonLoader } from '../../components/ui/AppSkeletonLoader';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';

export const AttendanceHistoryScreen = () => {
  const [history, setHistory] = useState<AttendanceHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await studentService.getHistory();
        setHistory(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error('Failed to fetch history', e);
        setHistory([]);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const renderItem = ({ item }: { item: AttendanceHistoryItem }) => {
    const safeSubject = item?.subject || 'Unknown Subject';
    const safeMethod = item?.method || 'N/A';
    const safeStatus = item?.status || 'UNKNOWN';
    let safeDate = 'Invalid Date';
    try {
      if (item?.date) {
        safeDate = new Date(item.date).toLocaleDateString();
      }
    } catch (e) {}

    const isPositive = safeStatus === 'ON_TIME' || safeStatus === 'PRESENT';
    const isWarning = safeStatus === 'LATE';

    return (
      <AppCard style={styles.card} elevation="sm" padded={false}>
        <View style={styles.cardContent}>
          <View style={styles.leftCol}>
            <Text style={styles.subjectText}>{safeSubject}</Text>
            <Text style={styles.dateText}>{safeDate} • Method: {safeMethod}</Text>
          </View>
          <View style={styles.rightCol}>
            <AppBadge 
              label={safeStatus.replace('_', ' ')} 
              variant={isPositive ? 'success' : isWarning ? 'warning' : 'error'} 
            />
          </View>
        </View>
      </AppCard>
    );
  };

  return (
    <AppScreen scrollable={false} backgroundColor={colors.background}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <AppSkeletonLoader height={80} style={{ marginBottom: spacing.md }} />
          <AppSkeletonLoader height={80} style={{ marginBottom: spacing.md }} />
          <AppSkeletonLoader height={80} style={{ marginBottom: spacing.md }} />
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item, index) => item?.id || `fallback-key-${index}`}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <AppEmptyState 
              title="No History" 
              description="No attendance records found." 
            />
          }
        />
      )}
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  loadingContainer: {
    padding: spacing.lg,
  },
  listContainer: {
    padding: spacing.lg,
    paddingBottom: spacing['4xl'],
  },
  card: {
    marginBottom: spacing.md,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
  },
  leftCol: {
    flex: 1,
    marginRight: spacing.sm,
  },
  rightCol: {
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  subjectText: {
    fontSize: typography.sizes.bodyLarge,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  dateText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
});
