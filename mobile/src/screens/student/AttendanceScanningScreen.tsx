import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Vibration, ActivityIndicator, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { useBleScanner, DiscoveredSession } from '../../hooks/useBleScanner';
import { studentService } from '../../services/studentService';
import { deviceService } from '../../services/deviceService';
import { bleParser, BlePayload } from '../../services/ble/bleParser'; 

import { AppButton } from '../../components/ui/AppButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppScreen, BottomActionArea } from '../../components/layout';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { ActiveSession } from '../../types/attendance';

type ScanState =
  | "IDLE"
  | "SCANNING"
  | "SESSION_FOUND"
  | "CONFIRMING"
  | "SUCCESS"
  | "ERROR";

export const AttendanceScanningScreen = ({ route, navigation }: any) => {
  const { sessionId: targetSessionId, subjectName, facultyName, classroom } = route.params || {};
  const targetSessionIdRef = useRef(targetSessionId);
  
  const { 
    isScanning, 
    scanError, 
    detectedPayload, 
    candidates, 
    isTimeout, 
    startScan, 
    stopScan,
    selectCandidate,
  } = useBleScanner();

  const [scanState, setScanState] = useState<ScanState>('IDLE');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [alreadyRecorded, setAlreadyRecorded] = useState(false);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [frozenPayload, setFrozenPayload] = useState<{ payload: any; rssi: number } | null>(null);

  const scanInProgressRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  const insets = useSafeAreaInsets();

  const handleStopScan = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    stopScan();
  }, [stopScan]);

  const handleStartScan = useCallback(() => {
    if (scanInProgressRef.current) return;
    
    setScanState(prev => {
      if (prev !== 'IDLE') return prev;
      scanInProgressRef.current = true;
      startScan(targetSessionIdRef.current);
      return 'SCANNING';
    });
    setErrorMessage(null);
  }, [startScan]);

  useEffect(() => {
    let isMounted = true;
    let intervalId: ReturnType<typeof setInterval>;
    const fetchSessions = async () => {
      try {
        const sessions = await studentService.getActiveSessions();
        if (isMounted) setActiveSessions(sessions);
      } catch (e) {
        console.error(e);
      }
    };
    fetchSessions();
    intervalId = setInterval(fetchSessions, 15000); 
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []); 

  useEffect(() => {
    handleStartScan();
    return () => {
      handleStopScan();
    };
  }, []); 

  useEffect(() => {
    if (detectedPayload && scanState === 'SCANNING') {
      Vibration.vibrate([0, 50, 50, 50]);
      setFrozenPayload(detectedPayload);
      setScanState('SESSION_FOUND');
      handleStopScan();
    }
  }, [detectedPayload, scanState, handleStopScan]);

  useEffect(() => {
    if (scanError && scanState === 'SCANNING') {
      Vibration.vibrate([0, 100, 50, 100]);
      setErrorMessage(scanError);
      setScanState('ERROR');
      handleStopScan();
    }
  }, [scanError, scanState, handleStopScan]);

  useEffect(() => {
    if (isTimeout && scanState === 'SCANNING') {
      Vibration.vibrate([0, 100, 50, 100]);
      setErrorMessage("No strong signals detected.");
      setScanState('ERROR');
      handleStopScan();
    }
  }, [isTimeout, scanState, handleStopScan]);

  const confirmAndSubmit = async () => {
    if (scanState !== 'SESSION_FOUND' || !frozenPayload) return;
    
    setScanState('CONFIRMING');
    setErrorMessage(null);
    handleStopScan(); 

    try {
      const deviceUuid = await deviceService.getDeviceId();
      let fullSessionId = targetSessionIdRef.current;
      
      if (!fullSessionId) {
        const matched = activeSessions.find(s => s.id.startsWith(frozenPayload.payload.sid));
        if (!matched) {
          throw new Error("Could not find matching session in enrollment data.");
        }
        fullSessionId = matched.id;
      }
      
      await studentService.markAttendance({
        session_id: fullSessionId,
        attendance_token: frozenPayload.payload.tok,
        attendance_method: 'BLE',
        device_uuid: deviceUuid,
      });

      Vibration.vibrate([0, 50, 50, 50, 100, 200]);
      setScanState('SUCCESS');
    } catch (e: any) {
      if (axios.isAxiosError(e) && e.response?.status === 409) {
        setAlreadyRecorded(true);
        Vibration.vibrate([0, 50, 50, 50, 100, 200]);
        setScanState('SUCCESS');
      } else {
        if (axios.isAxiosError(e) && e.response?.data) {
          const responseData = e.response.data;
          const errorPayload = typeof responseData.detail === 'object' && responseData.detail !== null 
            ? responseData.detail : responseData;

          if (errorPayload.message && errorPayload.error_code) {
            const { error_code, message } = errorPayload;
            setErrorMessage(message);
            setScanState('ERROR');
            return;
          }
        }
        setErrorMessage('Verification failed. Please retry.');
        setScanState('ERROR');
      }
    }
  };

  useEffect(() => {
    if (scanState === 'SESSION_FOUND') {
      confirmAndSubmit();
    }
  }, [scanState]);

  useEffect(() => {
    if (scanState === 'SUCCESS') {
      const timer = setTimeout(() => {
        navigation.navigate('StudentDashboard');
      }, 2000); // Return after 2 seconds
      return () => clearTimeout(timer);
    }
  }, [scanState, navigation]);

  if (scanState === 'SUCCESS') {
    return (
      <AppScreen backgroundColor={colors.background}>
        <View style={styles.successHeader}>
          <Ionicons name="finger-print-outline" size={24} color={colors.textPrimary} />
          <Text style={styles.successHeaderText}>APAS</Text>
          <Ionicons name="person-circle-outline" size={24} color={colors.textPrimary} />
        </View>
        <View style={styles.successContent}>
          <View style={styles.successIconWrapper}>
            <View style={styles.successIconInner}>
              <Ionicons name="checkmark" size={60} color={colors.textInverse} />
            </View>
          </View>
          <Text style={styles.successTitle}>{alreadyRecorded ? 'Already Recorded' : 'Attendance Recorded'}</Text>
          <Text style={styles.successTime}>{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>
          <Text style={styles.successSubtitle}>{alreadyRecorded ? 'Your attendance was already logged.' : 'You may now close the app.'}</Text>
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen backgroundColor={colors.background}>
      <View style={styles.content}>
        
        <View style={styles.animationContainer}>
          {scanState === 'ERROR' ? (
            <View style={[styles.iconCircle, { backgroundColor: colors.error }]}>
              <Ionicons name="close" size={40} color={colors.textInverse} />
            </View>
          ) : (
            <View style={styles.radarWrapper}>
              <View style={styles.radarOuter} />
              <View style={styles.radarInner} />
              <View style={styles.iconCircle}>
                <Ionicons name="wifi" size={40} color={colors.textInverse} />
              </View>
            </View>
          )}
        </View>

        <Text style={styles.subjectText}>{subjectName || 'Current Class'}</Text>
        <Text style={styles.roomText}>{classroom || 'Scanning Area'}</Text>

        {!targetSessionIdRef.current && scanState === 'SCANNING' ? (
          candidates.length > 0 ? (
            <View style={styles.candidatesContainer}>
              <Text style={styles.candidatesTitle}>Nearby Classes</Text>
              {candidates.map((c, i) => {
                const sessionDetails = activeSessions.find(s => s.id.startsWith(c.payload.sid));
                return (
                  <View key={i} style={styles.candidateCard}>
                    <View style={{ marginBottom: spacing.md }}>
                      <Text style={styles.candidateSubject}>{sessionDetails?.subject_name || 'Unknown Class'}</Text>
                      <Text style={styles.candidateFaculty}>{sessionDetails ? sessionDetails.faculty_name : c.payload.sid.substring(0,8)}</Text>
                    </View>
                    <AppButton 
                      title="Mark Attendance" 
                      onPress={() => {
                        setTimeout(() => {
                          selectCandidate(c);
                        }, 300);
                      }} 
                      size="sm" 
                    />
                  </View>
                )
              })}
            </View>
          ) : (
            <Text style={styles.progressSubtext}>Scanning for nearby classes...</Text>
          )
        ) : (
          <>
            <View style={styles.statusList}>
              <View style={styles.statusRow}>
                <View style={styles.statusIcon}>
                  {scanState === 'ERROR' ? (
                    <Ionicons name="close-circle" size={20} color={colors.error} />
                  ) : (
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  )}
                </View>
                <Text style={styles.statusText}>Location verified</Text>
              </View>

              <View style={styles.statusRow}>
                <View style={styles.statusIcon}>
                  {scanState === 'CONFIRMING' || scanState === 'SCANNING' ? (
                     <ActivityIndicator size="small" color={colors.primary} />
                  ) : scanState === 'ERROR' ? (
                     <Ionicons name="close-circle" size={20} color={colors.error} />
                  ) : (
                     <Ionicons name="ellipse-outline" size={20} color={colors.border} />
                  )}
                </View>
                <Text style={styles.statusText}>Confirming identity</Text>
              </View>
            </View>

            {scanState === 'ERROR' ? (
              <Text style={styles.errorSubtext}>{errorMessage}</Text>
            ) : (
              <Text style={styles.progressSubtext}>verifying your attendance securely...</Text>
            )}
          </>
        )}

      </View>

      <BottomActionArea transparent>
        <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelText}>{scanState === 'ERROR' ? 'Back' : 'Cancel'}</Text>
        </TouchableOpacity>
      </BottomActionArea>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  animationContainer: {
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2xl'],
  },
  radarWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarOuter: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1,
    borderColor: colors.primary,
    opacity: 0.2,
  },
  radarInner: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1,
    borderColor: colors.primary,
    opacity: 0.5,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  subjectText: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  roomText: {
    fontSize: 16,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
    marginBottom: spacing['2xl'],
    textAlign: 'center',
  },
  statusList: {
    width: '100%',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xl,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  statusIcon: {
    width: 24,
    alignItems: 'center',
    marginRight: spacing.md,
  },
  statusText: {
    fontSize: 16,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textPrimary,
  },
  progressSubtext: {
    fontSize: 12,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  errorSubtext: {
    fontSize: 14,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.error,
    textAlign: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  footer: {
    padding: spacing.xl,
    paddingBottom: spacing.xl,
    alignItems: 'center',
  },
  cancelButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing['2xl'],
  },
  cancelText: {
    fontSize: 16,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
  },
  
  // Success Screen Styles
  successHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  successHeaderText: {
    fontSize: 20,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    letterSpacing: 2,
  },
  successContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  successIconWrapper: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  successIconInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  successTitle: {
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  successTime: {
    fontSize: 28,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.primary,
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 14,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  candidatesContainer: {
    width: '100%',
    paddingHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
  candidatesTitle: {
    fontSize: 18,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  candidateCard: {
    flexDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  candidateSubject: {
    fontSize: 16,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
  },
  candidateFaculty: {
    fontSize: 14,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  }
});
