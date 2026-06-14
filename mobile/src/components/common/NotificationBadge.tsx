import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/authStore';

interface NotificationBadgeProps {
  onPress: () => void;
  color: string;
  size?: number;
}

export const NotificationBadge = ({ onPress, color, size = 24 }: NotificationBadgeProps) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const token = useAuthStore(state => state.accessToken);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const fetchUnread = async () => {
        try {
          const res = await apiClient.get('/notifications/unread_count', {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (isActive) {
            setUnreadCount(res.data.unread_count || 0);
          }
        } catch (e) {
          console.error('Failed to fetch unread count', e);
        }
      };

      fetchUnread();

      return () => {
        isActive = false;
      };
    }, [token])
  );

  return (
    <TouchableOpacity onPress={onPress} style={styles.container}>
      <Ionicons name="notifications-outline" size={size} color={color} />
      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    padding: 4,
  },
  badge: {
    position: 'absolute',
    right: 0,
    top: 0,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
});
