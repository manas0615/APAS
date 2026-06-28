import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen } from '../../components/layout/AppScreen';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { AppEmptyState } from '../../components/ui/AppEmptyState';

interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export const NotificationCenterScreen = () => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const token = useAuthStore(state => state.accessToken);

  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const fetchNotifications = async (isRefresh = false) => {
    try {
      const skip = isRefresh ? 0 : page * 20;
      const res = await apiClient.get('/notifications', {
        headers: { Authorization: `Bearer ${token}` },
        params: { skip, limit: 20 }
      });
      
      const newNotifs = res.data.data;
      if (isRefresh) {
        setNotifications(newNotifs);
        setPage(1);
      } else {
        setNotifications(prev => [...prev, ...newNotifs]);
        setPage(p => p + 1);
      }
      
      if (newNotifs.length < 20) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }
    } catch (e) {
      console.error('Failed to fetch notifications', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const markAllRead = async () => {
    try {
      await apiClient.post('/notifications/read_all', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (e) {
      console.error('Failed to mark read', e);
    }
  };

  useEffect(() => {
    fetchNotifications();
    markAllRead(); // Mark as read when opened
  }, []);

  const formatTime = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    return `${Math.floor(diffHrs / 24)}d ago`;
  };

  const getIconName = (severity: string) => {
    if (severity === 'CRITICAL') return 'warning';
    if (severity === 'WARNING') return 'alert-circle';
    return 'information-circle';
  };

  const getIconColor = (severity: string) => {
    if (severity === 'CRITICAL') return colors.error;
    if (severity === 'WARNING') return colors.warning;
    return colors.primary;
  };

  const renderItem = ({ item }: { item: Notification }) => (
    <View style={styles.notificationCard}>
      {!item.is_read && <View style={styles.unreadDot} />}
      <View style={[styles.iconContainer, { backgroundColor: colors.surface }]}>
        <Ionicons 
          name={getIconName(item.severity)} 
          size={24} 
          color={getIconColor(item.severity)} 
        />
      </View>
      <View style={styles.contentContainer}>
        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.time}>{formatTime(item.created_at)}</Text>
        </View>
        <Text style={styles.message}>{item.message}</Text>
      </View>
    </View>
  );

  return (
    <AppScreen backgroundColor={colors.background}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Notifications</Text>
          <Text style={styles.headerSubtitle}>YOUR RECENT ALERTS</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
        ) : (
          <FlatList
            data={notifications}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            onEndReached={() => {
              if (hasMore && !loading && !refreshing) {
                fetchNotifications();
              }
            }}
            onEndReachedThreshold={0.5}
            refreshControl={
              <RefreshControl 
                refreshing={refreshing} 
                onRefresh={() => { setRefreshing(true); fetchNotifications(true); }}
                tintColor={colors.primary}
              />
            }
            ListEmptyComponent={
              <AppEmptyState
                title="No Notifications"
                description="You're all caught up! There are no new alerts right now."
                style={{ marginTop: spacing['4xl'] }}
              />
            }
            ListFooterComponent={
              hasMore && !loading && notifications.length > 0 ? (
                <ActivityIndicator size="small" color={colors.primary} style={{ margin: spacing.lg }} />
              ) : null
            }
          />
        )}
      </View>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  headerSubtitle: {
    fontSize: 12,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textTertiary,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  list: { 
    paddingHorizontal: spacing.md,
    paddingBottom: spacing['4xl'],
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    padding: spacing.md,
    marginBottom: spacing.md,
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  iconContainer: {
    marginRight: spacing.md,
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginRight: spacing.sm,
  },
  time: {
    fontSize: 12,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textTertiary,
  },
  message: {
    fontSize: 14,
    fontFamily: typography.fontFamily.regular,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
