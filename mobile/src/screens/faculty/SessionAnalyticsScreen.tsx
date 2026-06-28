import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { facultyService } from '../../services/facultyService';
import { FraudLogOut } from '../../types/attendance';
import { ListItem } from '../../components/ListItem';
import { useOperationalRefresh } from '../../hooks/useOperationalRefresh';
import { AppScreen } from '../../components/layout/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { Ionicons } from '@expo/vector-icons';

export const SessionAnalyticsScreen = ({ route }: any) => {
  const { sessionId } = route.params;
  const [fraudLogs, setFraudLogs] = useState<FraudLogOut[]>([]);
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const { isRefreshing, isInitialLoading, onRefresh } = useOperationalRefresh({
    fetchData: async () => {
      try {
        const data = await facultyService.getFraudLogs(sessionId);
        setFraudLogs(data);
      } catch (e) {
        console.error("Failed to fetch fraud logs", e);
      }
    },
    pollIntervalMs: 15000,
    runOnFocus: true,
  });

  if (isInitialLoading) {
    return (
      <AppScreen backgroundColor={colors.background}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen backgroundColor={colors.background}>
      <View style={styles.container}>
        <Text style={[styles.title, { paddingHorizontal: spacing.xl }]}>Fraud Attempts</Text>
        <Text style={[styles.subtitle, { paddingHorizontal: spacing.xl }]}>Suspicious activities detected during this session.</Text>
        <FlatList
          style={{ flex: 1 }}
          data={fraudLogs}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AppCard style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.iconContainer}>
                  <Ionicons name="warning-outline" size={24} color={colors.error} />
                </View>
                <View style={styles.cardContent}>
                  <Text style={styles.studentName}>{item.student_name || 'Unknown Student'}</Text>
                  <Text style={styles.logDetail}>Type: {item.fraud_type}</Text>
                  <Text style={styles.timeDetail}>{new Date(item.logged_at).toLocaleTimeString()}</Text>
                </View>
              </View>
            </AppCard>
          )}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="shield-checkmark-outline" size={48} color={colors.success} style={{ marginBottom: spacing.md }} />
              <Text style={styles.emptyTitle}>Secure Session</Text>
              <Text style={styles.empty}>No fraud attempts logged.</Text>
            </View>
          }
          contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing['4xl'] }}
        />
      </View>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 28, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginBottom: spacing.md, marginTop: spacing.xl },
  subtitle: { fontSize: 16, fontFamily: typography.fontFamily.medium, color: colors.textSecondary, marginBottom: spacing.xl },
  card: {
    marginBottom: spacing.xl,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  iconContainer: {
    width: 48,
    height: 48,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardContent: { flex: 1 },
  studentName: { fontSize: 18, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginBottom: spacing.xs },
  logDetail: { fontSize: 14, fontFamily: typography.fontFamily.medium, color: colors.error, marginBottom: 4 },
  timeDetail: { fontSize: 12, fontFamily: typography.fontFamily.medium, color: colors.textTertiary },
  emptyContainer: { alignItems: 'center', marginTop: spacing['4xl'], padding: spacing.xl },
  emptyTitle: { fontSize: 22, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginBottom: spacing.md },
  empty: { textAlign: 'center', color: colors.textSecondary, fontFamily: typography.fontFamily.medium, fontSize: 16 },
});
