import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { facultyService } from '../../services/facultyService';
import { FraudLogOut } from '../../types/attendance';
import { AppScreen } from '../../components/layout/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

export const FraudAttemptsScreen = ({ route }: any) => {
  const { sessionId } = route.params;
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [logs, setLogs] = useState<FraudLogOut[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await facultyService.getFraudLogs(sessionId);
        setLogs(data || []);
      } catch (e) {
        console.error('Failed to fetch fraud logs', e);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [sessionId]);

  const getSeverityBadgeProps = (severity?: string) => {
    switch (severity) {
      case 'HIGH': return { label: 'HIGH RISK', variant: 'error' as const };
      case 'MEDIUM': return { label: 'MEDIUM RISK', variant: 'warning' as const };
      case 'LOW': default: return { label: 'LOW RISK', variant: 'info' as const };
    }
  };

  const renderItem = ({ item }: { item: FraudLogOut }) => {
    const badge = getSeverityBadgeProps(item.severity);
    
    return (
      <AppCard style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.name}>
            {item.roll_number ? `Roll No ${item.roll_number} | ` : ''}{item.student_name || 'Unknown Student'} {item.prn ? `(${item.prn})` : ''}
          </Text>
          <AppBadge label={badge.label} variant={badge.variant} />
        </View>
        <Text style={styles.fraudType}>{item.fraud_type}</Text>
        <Text style={styles.description}>{item.description}</Text>
        
        <View style={styles.cardDetails}>
          <Text style={styles.detailText}>Time: {new Date(item.logged_at).toLocaleTimeString()}</Text>
          <Text style={styles.detailText}>Device: {item.device_identifier ? `****${item.device_identifier.slice(-4)}` : 'N/A'}</Text>
          <Text style={styles.detailText}>Status: {item.attempt_status || 'BLOCKED'}</Text>
          {item.classroom && <Text style={styles.detailText}>Classroom: {item.classroom}</Text>}
        </View>
      </AppCard>
    );
  };

  return (
    <AppScreen backgroundColor={colors.background}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No fraud attempts detected.</Text>}
          initialNumToRender={15}
          maxToRenderPerBatch={15}
          windowSize={5}
        />
      )}
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: spacing.xl, paddingBottom: spacing['4xl'] },
  card: { 
    padding: spacing.xl,
    backgroundColor: colors.background,
    marginBottom: spacing.xl,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  name: { fontSize: 20, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.textPrimary, flex: 1, marginRight: spacing.sm },
  fraudType: { fontSize: 16, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.error, marginBottom: spacing.md },
  description: { fontSize: 14, fontFamily: typography.fontFamily.medium, fontWeight: typography.weights.medium as any, color: colors.textSecondary, marginBottom: spacing.md },
  cardDetails: { paddingTop: spacing.sm },
  detailText: { fontSize: 14, fontFamily: typography.fontFamily.medium, fontWeight: typography.weights.medium as any, color: colors.textTertiary, marginBottom: spacing.xs },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing['4xl'], fontFamily: typography.fontFamily.medium, fontSize: 16 }
});
