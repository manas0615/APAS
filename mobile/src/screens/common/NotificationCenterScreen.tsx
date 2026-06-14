import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Ionicons } from '@expo/vector-icons';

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
    if (severity === 'CRITICAL') return '#FF3B30';
    if (severity === 'WARNING') return '#FF9500';
    return '#007AFF';
  };

  const renderItem = ({ item }: { item: Notification }) => (
    <View style={[styles.notificationCard, !item.is_read && styles.unreadCard]}>
      <View style={styles.iconContainer}>
        <Ionicons 
          name={getIconName(item.severity)} 
          size={24} 
          color={getIconColor(item.severity)} 
        />
      </View>
      <View style={styles.contentContainer}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.time}>{formatTime(item.created_at)}</Text>
        </View>
        <Text style={styles.message}>{item.message}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />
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
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchNotifications(true); }} />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No notifications</Text>
          }
          ListFooterComponent={
            hasMore && !loading && notifications.length > 0 ? (
              <ActivityIndicator size="small" color="#007AFF" style={{ margin: 10 }} />
            ) : null
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16 },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  iconContainer: {
    marginRight: 12,
    justifyContent: 'center',
  },
  contentContainer: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  time: {
    fontSize: 12,
    color: '#8E8E93',
  },
  message: {
    fontSize: 14,
    color: '#3A3A3C',
    lineHeight: 20,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    color: '#8E8E93',
    fontSize: 16,
  }
});
