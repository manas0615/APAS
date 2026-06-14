import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { attendanceService, SessionHistoryItem } from '../../services/attendanceService';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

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
      <TouchableOpacity onPress={() => navigation.navigate('HistoricalSessionDetails', { sessionId: item.id })}>
        <AppCard style={styles.card}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.subjectName}>{item.subject_name}</Text>
              <Text style={styles.details}>{item.department_name || 'Not Assigned'} • {item.academic_year || 'Not Assigned'}</Text>
              <Text style={styles.details}>Semester {item.semester || 'N/A'} • Division {item.division || 'None'}</Text>
              <Text style={styles.details}>{item.lecture_type} • {item.classroom}</Text>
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
                <Text style={styles.statText}>P: {item.stats.total_present}</Text>
                <Text style={styles.statText}>A: {item.stats.total_absent}</Text>
                <Text style={[styles.statText, { color: colors.error }]}>F: {item.stats.total_fraud}</Text>
              </View>
            )}
          </View>
        </AppCard>
      </TouchableOpacity>
    );
  };

  return (
    <AppScreen backgroundColor={colors.background}>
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
            <Text style={styles.emptyText}>No session history found.</Text>
          ) : null
        }
        ListFooterComponent={
          loading && !refreshing ? (
            <ActivityIndicator style={{ margin: spacing.md }} color={colors.primary} />
          ) : null
        }
      />
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  listContainer: {
    padding: spacing.md,
  },
  card: {
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  subjectName: {
    fontSize: typography.sizes.bodyLarge,
    fontFamily: typography.fontFamily.bold,
    color: colors.textPrimary,
  },
  details: {
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: spacing.sm,
    borderRadius: 8,
  },
  dateText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily.medium,
    color: colors.textTertiary,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily.bold,
    color: colors.textSecondary,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: spacing['3xl'],
  },
});
