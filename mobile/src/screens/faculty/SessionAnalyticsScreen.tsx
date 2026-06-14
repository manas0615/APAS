import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { facultyService } from '../../services/facultyService';
import { FraudLogOut } from '../../types/attendance';
import { ListItem } from '../../components/ListItem';
import { useOperationalRefresh } from '../../hooks/useOperationalRefresh';

export const SessionAnalyticsScreen = ({ route }: any) => {
  const { sessionId } = route.params;
  const [fraudLogs, setFraudLogs] = useState<FraudLogOut[]>([]);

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
    return <View style={styles.center}><ActivityIndicator size="large" /></View>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fraud Attempts</Text>
      <FlatList
        data={fraudLogs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ListItem 
            isWarning
            title={item.student_name || 'Unknown Student'}
            subtitle={`Type: ${item.fraud_type} • ${new Date(item.logged_at).toLocaleTimeString()}`}
          />
        )}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<Text style={styles.empty}>No fraud attempts logged.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, marginTop: 40 },
  empty: { textAlign: 'center', color: '#888', marginTop: 20 },
});
