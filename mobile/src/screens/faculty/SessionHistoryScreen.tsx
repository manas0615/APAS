import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { attendanceService, SessionHistoryItem } from '../../services/attendanceService';
import { AppScreen, ScreenHeader } from '../../components/layout';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

export const SessionHistoryScreen = () => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  
  const [sessions, setSessions] = useState<SessionHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchHistory = async (pageNum: number = 1, shouldRefresh: boolean = false) => {
    try {
      const data = await attendanceService.getSessionHistory(pageNum, 20);
      if (shouldRefresh) {
        setSessions(data.items);
      } else {
        setSessions(prev => [...prev, ...data.items]);
      }
      setHasMore(pageNum < data.total_pages);
      setPage(pageNum);
    } catch (e) {
      console.error('Failed to fetch session history', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHistory(1, true);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchHistory(1, true);
  };

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchHistory(page + 1);
    }
  };

  const renderItem = ({ item }: { item: SessionHistoryItem }) => {
    const dateStr = new Date(item.start_time).toLocaleDateString();
    
    return (
      <TouchableOpacity onPress={() => navigation.navigate('HistoricalSessionDetails', { sessionId: item.id })} activeOpacity={0.8}>
        <AppCard style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <Text style={styles.subjectName} numberOfLines={1} adjustsFontSizeToFit>{item.subject_name}</Text>
              <Text style={styles.details} numberOfLines={1}>{item.department_name || 'Not Assigned'} • {item.academic_year || 'Not Assigned'}</Text>
              <Text style={styles.details}>Semester {item.semester || 'N/A'} • Division {item.division || 'None'}</Text>
              <View style={styles.locationContainer}>
                <View style={styles.locationIcon}>
                  <Ionicons name="location-outline" size={12} color={colors.primary} />
                </View>
                <Text style={styles.locationText}>{item.lecture_type} • {item.classroom}</Text>
              </View>
            </View>
            <AppBadge 
              label={item.status} 
              variant={item.status === 'COMPLETED' ? 'success' : 'info'} 
            />
          </View>
          
          <View style={styles.cardBody}>
            <Text style={styles.dateText}>{dateStr}</Text>
            {item.stats && (
              <View style={styles.statsContainer}>
                <View style={styles.statPill}>
                  <Text style={styles.statLabel}>P:</Text>
                  <Text style={[styles.statValue, { color: colors.success }]}>{item.stats.total_present}</Text>
                </View>
                <View style={styles.statPill}>
                  <Text style={styles.statLabel}>A:</Text>
                  <Text style={[styles.statValue, { color: colors.warning }]}>{item.stats.total_absent}</Text>
                </View>
                <View style={styles.statPill}>
                  <Text style={styles.statLabel}>F:</Text>
                  <Text style={[styles.statValue, { color: colors.error }]}>{item.stats.total_fraud}</Text>
                </View>
              </View>
            )}
          </View>
        </AppCard>
      </TouchableOpacity>
    );
  };

  return (
    <AppScreen backgroundColor={colors.background}>
      <ScreenHeader title="History" subtitle="Past session records" />
      <FlatList
        data={sessions}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}

        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No session history found.</Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          loading && !refreshing ? (
            <ActivityIndicator style={{ margin: spacing.xl }} color={colors.primary} />
          ) : null
        }
      />
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  listContainer: {
    padding: spacing.xl,
    paddingBottom: spacing['4xl'],
  },
  header: {
    marginBottom: spacing['2xl'],
  },
  title: {
    fontSize: 28,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  card: {
    marginBottom: spacing.xl,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  cardHeaderLeft: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  subjectName: {
    fontSize: 20,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  details: {
    fontSize: 14,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  locationIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  locationText: {
    fontSize: 12,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.primary,
  },
  cardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: 16,
  },
  dateText: {
    fontSize: 14,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textTertiary,
    marginRight: 4,
  },
  statValue: {
    fontSize: 14,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
  },
  emptyContainer: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing['3xl'],
  },
  emptyText: {
    fontSize: 16,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
