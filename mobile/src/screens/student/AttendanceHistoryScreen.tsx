import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { studentService } from '../../services/studentService';
import { AttendanceHistoryItem } from '../../types/attendance';
import { AppScreen } from '../../components/layout/AppScreen';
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
      <AppCard style={styles.card} padded={false}>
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
    <AppScreen backgroundColor={colors.background}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Attendance History</Text>
      </View>
      {loading ? (
        <View style={styles.loadingContainer}>
          <AppSkeletonLoader height={100} style={{ marginBottom: spacing.lg, borderRadius: 24 }} />
          <AppSkeletonLoader height={100} style={{ marginBottom: spacing.lg, borderRadius: 24 }} />
          <AppSkeletonLoader height={100} style={{ marginBottom: spacing.lg, borderRadius: 24 }} />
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
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  loadingContainer: {
    padding: spacing.xl,
  },
  listContainer: {
    padding: spacing.xl,
    paddingBottom: spacing['4xl'],
  },
  card: {
    marginBottom: spacing.lg,
    backgroundColor: colors.background,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.xl,
  },
  leftCol: {
    flex: 1,
    marginRight: spacing.md,
  },
  rightCol: {
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  subjectText: {
    fontSize: typography.sizes.bodyLarge,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  dateText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
});
