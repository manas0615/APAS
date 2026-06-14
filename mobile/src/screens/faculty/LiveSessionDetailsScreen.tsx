import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, RefreshControl, FlatList, Alert, LayoutAnimation, UIManager, Platform, Modal } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { facultyService } from '../../services/facultyService';
import { LiveSessionResponse, StudentAttendanceRow } from '../../types/attendance';
import { useBleBroadcast } from '../../hooks/useBleBroadcast';
import { useOperationalRefresh } from '../../hooks/useOperationalRefresh';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppSkeletonLoader } from '../../components/ui/AppSkeletonLoader';
import { BroadcastStatusCard } from '../../components/ble/BroadcastStatusCard';
import { StatCard } from '../../components/analytics/StatCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const LiveSessionSkeleton = () => {
  const styles = useStyles(getStyles);
  return (
    <View style={styles.skeletonContainer}>
      <AppSkeletonLoader height={200} style={{ marginBottom: spacing.xl }} />
      <View style={styles.statsRow}>
        <AppSkeletonLoader height={80} style={{ flex: 1, marginRight: spacing.sm }} />
        <AppSkeletonLoader height={80} style={{ flex: 1, marginLeft: spacing.sm }} />
      </View>
      <AppSkeletonLoader height={100} style={{ marginTop: spacing.xl }} />
      <AppSkeletonLoader height={100} style={{ marginTop: spacing.md }} />
    </View>
  );
};

export const LiveSessionDetailsScreen = ({ route, navigation }: any) => {
  const { sessionId, session } = route.params;
  const [stats, setStats] = useState<LiveSessionResponse | null>(null);
  const [isLocked, setIsLocked] = useState(session?.is_locked || false);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isEnding, setIsEnding] = useState(false);
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [dynamicToken, setDynamicToken] = useState<string | null>(null);
  const qrTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  // BLE Broadcast Hook
  const { broadcastState, errorMessage, start, stop } = useBleBroadcast(sessionId);

  useEffect(() => {
    const targetExpiry = stats?.expires_at || session?.expires_at;
    const targetServerTime = stats?.server_time;
    
    const parseTime = (timeStr?: string) => {
      if (!timeStr) return 0;
      const str = timeStr.endsWith('Z') ? timeStr : `${timeStr}Z`;
      return new Date(str).getTime();
    };

    const expiryTime = targetExpiry ? parseTime(targetExpiry) : Date.now() + 600000;
    const serverTime = targetServerTime ? parseTime(targetServerTime) : Date.now();
    
    // Calculate how far the local clock is behind/ahead of the server
    const clockOffset = serverTime - Date.now();
    
    const updateTime = () => {
      const currentSyncTime = Date.now() + clockOffset;
      const remaining = Math.max(0, Math.floor((expiryTime - currentSyncTime) / 1000));
      setTimeLeft(remaining);
    };
    
    updateTime();
    const timerInterval = setInterval(updateTime, 1000);
    return () => clearInterval(timerInterval);
  }, [session, stats?.expires_at, stats?.server_time]);

  const { isRefreshing, isInitialLoading, onRefresh } = useOperationalRefresh({
    fetchData: async () => {
      try {
        const data = await facultyService.getLiveSession(sessionId);
        // Animate new arrivals
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setStats(data);
      } catch (e) {
        console.error("Failed to fetch live session data", e);
      }
    },
    pollIntervalMs: (isEnding || timeLeft === 0) ? undefined : 3000,
    runOnFocus: true,
  });

  const handleEndSession = () => {
    Alert.alert("End Session", "Are you sure you want to end this session? This action cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "End Session", style: "destructive", onPress: async () => {
        setIsEnding(true);
        try {
          await facultyService.endSession(sessionId);
          await stop();
          navigation.navigate('SessionSummary', { sessionId });
        } catch (e) {
          console.error("Failed to end session", e);
          setIsEnding(false);
        }
      }}
    ]);
  };

  const fetchDynamicToken = async () => {
    try {
      const data = await facultyService.getSessionToken(sessionId);
      setDynamicToken(JSON.stringify({ sid: data.session_id, tok: data.token }));
    } catch (e) {
      console.error("Failed to fetch dynamic token", e);
    }
  };

  useEffect(() => {
    if (qrModalVisible) {
      fetchDynamicToken();
      qrTimerRef.current = setInterval(fetchDynamicToken, 30000);
    } else {
      if (qrTimerRef.current) clearInterval(qrTimerRef.current);
      setDynamicToken(null);
    }
    return () => {
      if (qrTimerRef.current) clearInterval(qrTimerRef.current);
    };
  }, [qrModalVisible]);

  const renderStudent = ({ item }: { item: StudentAttendanceRow }) => (
    <AppCard style={styles.studentCard} elevation="sm" padded={false}>
      <View style={styles.studentInfo}>
        <AppAvatar name={item.student_name} size={48} />
        <View style={styles.studentDetails}>
          <Text style={styles.studentName}>{item.student_name}</Text>
          <Text style={styles.studentMeta}>
            PRN: {item.prn} • {new Date(item.marked_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
            Method: {item.method}
          </Text>
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <View style={[styles.statusBadge, { backgroundColor: item.status === 'ON_TIME' ? colors.successLight : colors.warningLight }]}>
          <Text style={[styles.statusText, { color: item.status === 'ON_TIME' ? colors.success : colors.warning }]}>
            {item.status.replace('_', ' ')}
          </Text>
        </View>
      </View>
    </AppCard>
  );

  const formattedTimeLeft = `${Math.floor(timeLeft / 60)}:${(timeLeft % 60).toString().padStart(2, '0')}`;

  if (isInitialLoading || isEnding) {
    return (
      <AppScreen padded backgroundColor={colors.background}>
        <LiveSessionSkeleton />
      </AppScreen>
    );
  }

  return (
    <AppScreen 
      scrollable={false} 
      padded={false}
      backgroundColor={colors.background}
    >
      <FlatList
        data={stats?.students || []}
        keyExtractor={(item) => item.id}
        renderItem={renderStudent}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <BroadcastStatusCard
              isBroadcasting={broadcastState === 'active'}
              courseName={session?.subject_name || 'Live Session'}
              sessionTime={`Time Remaining: ${formattedTimeLeft}`}
              attendeeCount={stats?.present_count || 0}
              style={styles.broadcastCard}
            />

            {broadcastState === 'failed' && (
              <AppCard style={styles.errorCard} elevation="none">
                <Text style={styles.errorTitle}>Broadcast Error</Text>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </AppCard>
            )}

            <View style={styles.actionsGrid}>
              <View style={styles.primaryAction}>
                {broadcastState === 'active' || broadcastState === 'pending' ? (
                  <AppButton 
                    title={broadcastState === 'pending' ? "Starting..." : "Stop Broadcast"} 
                    variant={broadcastState === 'pending' ? 'secondary' : 'outline'}
                    loading={broadcastState === 'pending'}
                    onPress={stop}
                    fullWidth
                  />
                ) : (
                  <AppButton 
                    title="Start Broadcast" 
                    variant="primary"
                    onPress={start}
                    fullWidth
                  />
                )}
              </View>

              <View style={styles.primaryAction}>
                <AppButton 
                  title="Show Dynamic QR" 
                  variant="outline"
                  onPress={() => setQrModalVisible(true)}
                  fullWidth
                />
              </View>
              
              <View style={styles.secondaryActions}>
                <AppButton 
                  title={isLocked ? "Unlock" : "Lock"} 
                  variant={isLocked ? "secondary" : "outline"}
                  onPress={() => setIsLocked(!isLocked)} 
                  style={{ flex: 1, marginRight: spacing.xs }}
                />
                <AppButton 
                  title="End" 
                  variant="danger" 
                  onPress={handleEndSession}
                  style={{ flex: 1, marginLeft: spacing.xs }}
                />
              </View>
            </View>

            <View style={styles.statsRow}>
              <StatCard 
                title="Present" 
                value={stats?.present_count || 0} 
                style={{ marginRight: spacing.sm }}
                trend="up"
                trendValue="+1"
              />
              <StatCard 
                title="Late Arrivals" 
                value={stats?.late_count || 0} 
                style={{ marginLeft: spacing.sm }}
              />
            </View>

            <View style={styles.feedHeader}>
              <Text style={styles.feedTitle}>Live Feed</Text>
              {isRefreshing && <Text style={styles.syncingText}>Syncing...</Text>}
            </View>
          </View>
        }
        ListEmptyComponent={
          <AppEmptyState
            title="Waiting for Students"
            description="The attendance feed will update automatically as students scan the BLE signal."
            icon={<View style={styles.emptyIcon} />}
          />
        }
      />

      <Modal
        visible={qrModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setQrModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Dynamic QR Code</Text>
          <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>Scan this code to mark attendance. It changes every 30 seconds.</Text>
          
          <View style={styles.qrWrapper}>
            {dynamicToken ? (
              <QRCode
                value={dynamicToken}
                size={250}
                backgroundColor={colors.background}
                color={colors.textPrimary}
              />
            ) : (
              <View style={[styles.qrPlaceholder, { backgroundColor: colors.surface }]} />
            )}
          </View>

          <AppButton 
            title="Close" 
            variant="primary" 
            onPress={() => setQrModalVisible(false)} 
            fullWidth 
            style={{ marginTop: spacing['2xl'] }}
          />
        </View>
      </Modal>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  skeletonContainer: {
    padding: spacing.lg,
  },
  listContent: {
    paddingBottom: spacing['4xl'],
  },
  headerContent: {
    padding: spacing.lg,
    paddingBottom: spacing.sm,
  },
  broadcastCard: {
    marginBottom: spacing.xl,
  },
  errorCard: {
    backgroundColor: colors.errorLight,
    borderColor: colors.error,
    marginBottom: spacing.md,
  },
  errorTitle: {
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamily.bold,
    color: colors.error,
    marginBottom: spacing.xs,
  },
  errorText: {
    fontSize: typography.sizes.bodySmall,
    color: colors.error,
  },
  actionsGrid: {
    marginBottom: spacing.xl,
  },
  primaryAction: {
    marginBottom: spacing.md,
  },
  secondaryActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: spacing['2xl'],
  },
  feedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  feedTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
  },
  syncingText: {
    fontSize: typography.sizes.caption,
    color: colors.primary,
    fontFamily: typography.fontFamily.medium,
  },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  studentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  studentDetails: {
    marginLeft: spacing.md,
    flex: 1,
  },
  studentName: {
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  studentMeta: {
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    marginLeft: spacing.md,
  },
  statusText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surfaceDark,
  },
  modalContainer: {
    flex: 1,
    padding: spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamily.bold,
    marginBottom: spacing.xs,
  },
  modalSubtitle: {
    fontSize: typography.sizes.body,
    textAlign: 'center',
    marginBottom: spacing['3xl'],
  },
  qrWrapper: {
    padding: spacing.xl,
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  qrPlaceholder: {
    width: 250,
    height: 250,
  },
});
