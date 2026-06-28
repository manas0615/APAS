import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, RefreshControl, FlatList, Alert, LayoutAnimation, UIManager, Platform, Modal, TouchableOpacity } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import { facultyService } from '../../services/facultyService';
import { LiveSessionResponse, StudentAttendanceRow } from '../../types/attendance';
import { useBleBroadcast } from '../../hooks/useBleBroadcast';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOperationalRefresh } from '../../hooks/useOperationalRefresh';
import { AppScreen, ScreenHeader, BottomActionArea, HeroSection, ResponsiveRow } from '../../components/layout';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppSkeletonLoader } from '../../components/ui/AppSkeletonLoader';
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
      <AppSkeletonLoader height={240} style={{ marginBottom: spacing.xl, borderRadius: 24 }} />
      <View style={styles.statsRow}>
        <AppSkeletonLoader height={100} style={{ flex: 1, marginRight: spacing.sm, borderRadius: 16 }} />
        <AppSkeletonLoader height={100} style={{ flex: 1, marginLeft: spacing.sm, borderRadius: 16 }} />
      </View>
      <AppSkeletonLoader height={80} style={{ marginTop: spacing.xl, borderRadius: 16 }} />
      <AppSkeletonLoader height={80} style={{ marginTop: spacing.md, borderRadius: 16 }} />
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
  const insets = useSafeAreaInsets();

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
    <View style={styles.studentRow}>
      <AppAvatar name={item.student_name} size={48} />
      <View style={styles.studentDetails}>
        <Text style={styles.studentName}>{item.student_name}</Text>
        <Text style={styles.studentMeta}>
          PRN {item.prn} • {new Date(item.marked_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      <View style={styles.statusPill}>
        <Text style={styles.statusPillText}>{item.method}</Text>
      </View>
    </View>
  );

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (isInitialLoading || isEnding) {
    return (
      <AppScreen backgroundColor={colors.background}>
        <LiveSessionSkeleton />
      </AppScreen>
    );
  }

  return (
    <AppScreen backgroundColor={colors.background}>
      <ScreenHeader 
        title="Live Session"
        showBackButton
        onBackPress={() => navigation.goBack()}
        rightContent={
          <TouchableOpacity style={styles.navButton}>
            <Ionicons name="ellipsis-horizontal" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        }
      />

      <FlatList
        style={{ flex: 1 }}
        data={stats?.students || []}
        keyExtractor={(item) => item.id}
        renderItem={renderStudent}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            
            <HeroSection>
              <View style={styles.heroBadgeContainer}>
                <View style={[styles.dot, { backgroundColor: colors.success }]} />
                <Text style={styles.heroBadgeText}>ACTIVE BROADCAST</Text>
              </View>

              <Text style={styles.heroSubject}>{session?.subject_name || 'Live Session'}</Text>
              <Text style={styles.heroLocation}>{session?.classroom || 'Classroom'} • {session?.lecture_type || 'Lecture'}</Text>

              <View style={styles.heroTimerSection}>
                <Text style={styles.heroTimerText}>{formatTime(timeLeft)}</Text>
                <Text style={styles.heroTimerSubtext}>TIME REMAINING</Text>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statCol}>
                  <Text style={[styles.statValue, { color: colors.primary }]}>{stats?.present_count || 0}</Text>
                  <Text style={styles.statLabel}>Present</Text>
                </View>
                <View style={styles.statCol}>
                  <Text style={[styles.statValue, { color: colors.textSecondary }]}>{session?.expected_count || 0}</Text>
                  <Text style={styles.statLabel}>Expected</Text>
                </View>
              </View>

              {broadcastState === 'failed' && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              )}

              <ResponsiveRow gap="md" style={styles.actionsGrid}>
                {broadcastState === 'active' || broadcastState === 'pending' ? (
                  <TouchableOpacity style={[styles.outlineButton, { flex: 1 }]} onPress={stop}>
                    <Ionicons name="radio-outline" size={20} color={colors.textPrimary} />
                    <Text style={styles.outlineButtonText}>{broadcastState === 'pending' ? "Starting..." : "Stop"}</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={[styles.primaryButton, { flex: 1 }]} onPress={start}>
                    <Ionicons name="radio" size={20} color={colors.textInverse} />
                    <Text style={styles.primaryButtonText}>Start</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={[styles.outlineButton, { flex: 1 }]} onPress={() => setQrModalVisible(true)}>
                  <Ionicons name="qr-code-outline" size={20} color={colors.textPrimary} />
                  <Text style={styles.outlineButtonText}>Show QR</Text>
                </TouchableOpacity>
              </ResponsiveRow>
            </HeroSection>

            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Attendance List</Text>
              <TouchableOpacity onPress={() => setIsLocked(!isLocked)} style={styles.lockToggle}>
                <Ionicons name={isLocked ? "lock-closed" : "lock-open"} size={16} color={isLocked ? colors.warning : colors.primary} />
                <Text style={[styles.lockToggleText, { color: isLocked ? colors.warning : colors.primary }]}>
                  {isLocked ? "Locked" : "Unlocked"}
                </Text>
              </TouchableOpacity>
            </View>

          </View>
        }
        ListEmptyComponent={
          <AppEmptyState
            title="Waiting for students..."
            description="Students scanning their phones will appear here."
            style={{ marginTop: spacing.xl }}
          />
        }
      />

      <BottomActionArea transparent>
        <AppButton 
          title="End Session" 
          variant="danger" 
          onPress={handleEndSession}
          disabled={isEnding}
          fullWidth
          size="lg"
          style={{ borderRadius: 30 }}
        />
      </BottomActionArea>

      <Modal visible={qrModalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setQrModalVisible(false)} style={styles.navButton}>
              <Ionicons name="close" size={28} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.navTitle}>Dynamic QR</Text>
            <View style={{ width: 44 }} />
          </View>
          <View style={styles.modalContent}>
            <View style={styles.qrWrapper}>
              {dynamicToken ? (
                <QRCode value={dynamicToken} size={300} />
              ) : (
                <AppSkeletonLoader height={300} width={300} />
              )}
            </View>
            <Text style={styles.qrInstructions}>
              Students can scan this QR code as a fallback method to mark their attendance.
            </Text>
            <Text style={styles.qrTimerNote}>Refreshes automatically</Text>
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  skeletonContainer: {
    padding: spacing.xl,
  },
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  navButton: {
    padding: spacing.sm,
  },
  navTitle: {
    fontSize: 18,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  listContent: {
    paddingBottom: spacing.xl,
  },
  headerContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  heroCard: {
    padding: spacing.md,
    backgroundColor: colors.background,
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  heroBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
    borderRadius: 16,
    marginBottom: spacing.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  heroBadgeText: {
    fontSize: 12,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  heroSubject: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  heroLocation: {
    fontSize: 14,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  heroTimerSection: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  heroTimerText: {
    fontSize: 36,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  heroTimerSubtext: {
    fontSize: 12,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
    letterSpacing: 2,
  },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  statCol: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: typography.fontFamily.medium,
    color: colors.textSecondary,
  },
  actionsGrid: {
    flexDirection: 'row',
    width: '100%',
    gap: spacing.md,
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primaryButtonText: {
    color: colors.textInverse,
    fontFamily: typography.fontFamily.bold,
    fontSize: 14,
  },
  outlineButton: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  outlineButtonText: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamily.bold,
    fontSize: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  lockToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  lockToggleText: {
    fontSize: 12,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
  },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  studentDetails: {
    flex: 1,
    marginLeft: spacing.md,
  },
  studentName: {
    fontSize: 16,
    fontFamily: typography.fontFamily.semiBold,
    color: colors.textPrimary,
  },
  studentMeta: {
    fontSize: 12,
    fontFamily: typography.fontFamily.medium,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusPill: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusPillText: {
    fontSize: 12,
    fontFamily: typography.fontFamily.bold,
    color: colors.textSecondary,
  },
  bottomBar: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  modalContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  qrWrapper: {
    padding: spacing.xl,
    backgroundColor: '#FFF',
    marginBottom: spacing['2xl'],
    shadowColor: '#000',
    shadowOpacity: 0.1,
  },
  qrInstructions: {
    fontSize: 16,
    fontFamily: typography.fontFamily.medium,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  qrTimerNote: {
    fontSize: 14,
    fontFamily: typography.fontFamily.medium,
    color: colors.textSecondary,
  },
  errorBox: {
    backgroundColor: colors.error,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
    width: '100%',
  },
  errorText: {
    color: colors.textInverse,
    fontFamily: typography.fontFamily.medium,
    fontSize: 14,
    textAlign: 'center',
  }
});
