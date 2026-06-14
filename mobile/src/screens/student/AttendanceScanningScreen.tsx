import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import axios from 'axios';
import { useBleScanner, DiscoveredSession } from '../../hooks/useBleScanner';
import { studentService } from '../../services/studentService';
import { deviceService } from '../../services/deviceService';
import { bleScanner } from '../../services/ble/bleScanner'; // Direct access for FSM hardware lock

import { AppScreen } from '../../components/ui/AppScreen';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { ScanAnimation } from '../../components/ble/ScanAnimation';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';
import { ActiveSession } from '../../types/attendance';

type ScanState =
  | "IDLE"
  | "SCANNING"
  | "SESSION_FOUND"
  | "CONFIRMING"
  | "SUCCESS"
  | "ERROR";

const DEV_MODE = true; // Temporary flag for Survey Mode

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
    resetScanner,
    diagnostics
  } = useBleScanner();

  const [scanState, setScanState] = useState<ScanState>('IDLE');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [alreadyRecorded, setAlreadyRecorded] = useState(false);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  
  // 3. FREEZE DETECTED PAYLOAD
  const [frozenPayload, setFrozenPayload] = useState<{ payload: any; rssi: number } | null>(null);

  const scanInProgressRef = useRef(false);

  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const handleStopScan = useCallback(() => {
    if (scanInProgressRef.current) {
      console.log("[SCAN] Stopping BLE scan");
      scanInProgressRef.current = false;
      stopScan();
      // 4. BLE HARDWARE CLEANUP
      bleScanner.stopScan(); 
    }
  }, [stopScan]);

  const handleStartScan = useCallback(() => {
    if (scanInProgressRef.current) {
      console.log("[BLE] duplicate scan prevented");
      return;
    }
    
    setScanState(prev => {
      if (prev !== 'IDLE') {
        console.log(`[BLE] scan prevented, state is ${prev}`);
        return prev;
      }
      
      console.log("[SCAN] Starting BLE scan");
      scanInProgressRef.current = true;
      startScan(targetSessionIdRef.current);
      return 'SCANNING';
    });
    setErrorMessage(null);
  }, [startScan]);

  // 5. POLLING ISOLATION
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
    intervalId = setInterval(fetchSessions, 15000); // 15 seconds only

    return () => {
      isMounted = false;
      clearInterval(intervalId);
      console.log("[SCAN] Cleanup complete (polling)");
    };
  }, []); // STRICTLY EMPTY DEPENDENCY ARRAY

  // 2. REMOVE ALL AUTO SCAN RETRIGGERS
  useEffect(() => {
    handleStartScan();
    return () => {
      handleStopScan();
      console.log("[SCAN] Cleanup complete (scanner)");
    };
  }, []); // STRICTLY EMPTY DEPENDENCY ARRAY - ONLY RUN ON MOUNT

  // 1. HARD SCAN STATE MACHINE
  useEffect(() => {
    if (detectedPayload && scanState === 'SCANNING') {
      console.log("[SCAN] Candidate locked");
      setFrozenPayload(detectedPayload);
      setScanState('SESSION_FOUND');
      handleStopScan();
    }
  }, [detectedPayload, scanState, handleStopScan]);

  useEffect(() => {
    if (scanError && scanState === 'SCANNING') {
      setErrorMessage(scanError);
      setScanState('ERROR');
      handleStopScan();
    }
  }, [scanError, scanState, handleStopScan]);

  useEffect(() => {
    if (isTimeout && scanState === 'SCANNING') {
      setErrorMessage("No strong signals detected.");
      setScanState('ERROR');
      handleStopScan();
    }
  }, [isTimeout, scanState, handleStopScan]);

  // 7. VALIDATE SUCCESS PATH
  const confirmAndSubmit = async () => {
    if (scanState !== 'SESSION_FOUND' || !frozenPayload) return;
    
    console.log("[SCAN] Attendance submit triggered");
    setScanState('CONFIRMING');
    setErrorMessage(null);
    handleStopScan(); // Guarantee hardware is off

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

      console.log("[SCAN] Attendance submit success");
      setScanState('SUCCESS');
    } catch (e: any) {
      if (axios.isAxiosError(e) && e.response?.status === 409) {
        setAlreadyRecorded(true);
        console.log("[SCAN] Attendance submit success (409 already recorded)");
        setScanState('SUCCESS');
      } else {
        if (axios.isAxiosError(e) && e.response?.data) {
          const responseData = e.response.data;
          
          // APASException nests the payload under 'detail'
          const errorPayload = typeof responseData.detail === 'object' && responseData.detail !== null 
            ? responseData.detail 
            : responseData;

          if (errorPayload.message && errorPayload.error_code) {
            const { error_code, details, message } = errorPayload;
            const code = error_code;
            
            if (code === 'ACADEMIC_AUTHORIZATION_FAILURE' || code === 'SESSION_EXPIRED') {
              setErrorMessage(message);
              setScanState('ERROR');
              return;
            }
            
            if (code && ['GEOFENCE_VIOLATION', 'MOCK_LOCATION_DETECTED', 'LOW_GPS_ACCURACY', 'LOCATION_DATA_MISSING', 'DEVICE_MISMATCH'].includes(code)) {
              let alertTitle = "Verification Failed";
              let uxMessage = message;
              
              if (code === 'GEOFENCE_VIOLATION') {
                alertTitle = "Location Verification Failed";
                uxMessage = "Outside Classroom Boundary. Move inside the classroom and try again.";
              } else if (code === 'MOCK_LOCATION_DETECTED') {
                alertTitle = "Mock Location Detected";
                uxMessage = "Mock/Fake GPS detected. Disable location spoofing and try again.";
              } else if (code === 'LOW_GPS_ACCURACY') {
                alertTitle = "Low GPS Accuracy";
                uxMessage = "GPS signal is too weak. Move near a window or open area and try again.";
              } else if (code === 'DEVICE_MISMATCH') {
                alertTitle = "Unregistered Device";
                uxMessage = "This device is not registered for your account.";
              } else if (code === 'LOCATION_DATA_MISSING') {
                alertTitle = "Location Data Missing";
                uxMessage = "Location access is required for attendance verification.";
              }
              
              let alertMessage = uxMessage + "\n";
              if (details) {
                Object.entries(details).forEach(([k, v]) => {
                  const formattedKey = k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                  alertMessage += `\n• ${formattedKey}: ${v}`;
                });
              }
              
              Alert.alert(alertTitle, alertMessage);
              setErrorMessage(uxMessage);
              setScanState('ERROR');
              return;
            }
          }
        }
        
        let fallbackMessage = 'Verification failed. Please retry.';
        if (axios.isAxiosError(e)) {
            if (typeof e.response?.data?.detail === 'string') {
                fallbackMessage = e.response.data.detail;
            } else if (e.message) {
                fallbackMessage = e.message;
            }
        } else if (e.message) {
            fallbackMessage = e.message;
        }

        setErrorMessage(fallbackMessage);
        setScanState('ERROR');
      }
    }
  };

  const handleRetry = () => {
    console.log("[BLE] retry triggered");
    handleStopScan();
    if (resetScanner) resetScanner();
    setFrozenPayload(null);
    setErrorMessage(null);
    setAlreadyRecorded(false);
    setScanState("IDLE");
    
    setTimeout(() => {
      handleStartScan();
    }, 100);
  };

  const getAnimationState = () => {
    switch (scanState) {
      case 'SUCCESS': return 'success';
      case 'ERROR': return 'error';
      case 'SESSION_FOUND':
      case 'CONFIRMING': return 'found';
      case 'SCANNING':
        if (candidates.length > 0) return 'found';
        return 'searching';
      default: return 'idle';
    }
  };

  const mapCandidateToSession = (sidPrefix: string) => {
    return activeSessions.find(s => s.id.startsWith(sidPrefix));
  };

  return (
    <AppScreen scrollable padded backgroundColor={colors.background}>
      <View style={styles.header}>
        <Text style={styles.title}>Classroom Scanner</Text>
        <Text style={styles.subtitle}>
          {targetSessionIdRef.current ? `Target: ${subjectName}` : 'Discovering nearby classes'}
        </Text>
      </View>

      <AppCard style={styles.scannerCard} elevation="lg">
        <ScanAnimation state={getAnimationState()} size={240} />
        
        <View style={styles.infoContainer}>
          {scanState === 'SCANNING' && candidates.length === 0 && (
            <>
              {targetSessionIdRef.current ? (
                <>
                  <Text style={styles.infoText}>Professor {facultyName}</Text>
                  <Text style={styles.roomText}>Room {classroom || 'TBA'}</Text>
                </>
              ) : (
                <Text style={styles.infoText}>Listening for broadcast...</Text>
              )}
            </>
          )}

          {scanState === 'ERROR' && (
            <View style={styles.timeoutContainer}>
              <Text style={styles.errorText}>{errorMessage}</Text>
              {errorMessage === "No strong signals detected." && (
                <Text style={styles.timeoutHint}>Ensure you are inside the classroom. If the issue persists, use manual fallback from the dashboard.</Text>
              )}
            </View>
          )}
          
          {scanState === 'SUCCESS' && !alreadyRecorded && (
            <Text style={styles.successText}>You're all set! Your attendance has been recorded via BLE Proximity.</Text>
          )}

          {scanState === 'SUCCESS' && alreadyRecorded && (
            <Text style={[styles.successText, { color: colors.textPrimary }]}>Attendance already recorded. You're all set!</Text>
          )}

          {scanState === 'CONFIRMING' && (
            <Text style={styles.infoText}>Recording attendance...</Text>
          )}

          {/* Confirmation UI */}
          {scanState === 'SESSION_FOUND' && frozenPayload && (
            <View style={styles.arbitrationContainer}>
              <Text style={styles.arbitrationTitle}>Classroom Detected</Text>
              <Text style={styles.arbitrationSubtitle}>Please confirm your attendance:</Text>
              
              {(() => {
                const session = mapCandidateToSession(frozenPayload.payload.sid);
                if (!session) return <Text style={styles.infoText}>Unknown Session</Text>;
                return (
                  <AppCard style={styles.candidateCard}>
                    <View style={styles.candidateRow}>
                      <View style={styles.candidateInfo}>
                        <Text style={styles.candidateSubject}>{session.subject_name}</Text>
                        <Text style={styles.candidateFaculty}>{session.faculty_name} • {session.classroom || 'TBA'}</Text>
                      </View>
                    </View>
                  </AppCard>
                );
              })()}
              
              <AppButton 
                title="Confirm Attendance" 
                variant="primary" 
                onPress={confirmAndSubmit} 
                fullWidth 
                style={{ marginTop: spacing.md }}
              />
            </View>
          )}

          {/* Arbitration UI */}
          {scanState === 'SCANNING' && candidates.length > 1 && !frozenPayload && (
            <View style={styles.arbitrationContainer}>
              <Text style={styles.arbitrationTitle}>Multiple Classrooms Detected</Text>
              <Text style={styles.arbitrationSubtitle}>Please select your current class:</Text>
              
              {candidates.map((candidate, index) => {
                const session = mapCandidateToSession(candidate.payload.sid);
                if (!session) return null;
                
                const isClosest = index === 0;
                
                return (
                  <AppCard 
                    key={candidate.payload.sid}
                    style={styles.candidateCard} 
                    onPress={() => selectCandidate(candidate)}
                  >
                    <View style={styles.candidateRow}>
                      <View style={styles.candidateInfo}>
                        <Text style={styles.candidateSubject}>{session.subject_name}</Text>
                        <Text style={styles.candidateFaculty}>{session.faculty_name} • {session.classroom || 'TBA'}</Text>
                      </View>
                      <View style={styles.candidateRight}>
                        {isClosest && <AppBadge label="Closest" variant="success" style={{ marginBottom: spacing.xs }} />}
                        <Text style={styles.rssiText}>{Math.round(candidate.smoothedRssi)} dBm</Text>
                      </View>
                    </View>
                  </AppCard>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.actionsContainer}>
          {(scanState === 'ERROR' || scanState === 'IDLE') && (
            <AppButton 
              title="Retry Scan" 
              variant="primary" 
              onPress={handleRetry} 
              fullWidth 
              style={styles.actionButton}
            />
          )}

          <AppButton 
            title={scanState === 'SUCCESS' ? "Return to Dashboard" : "Cancel"} 
            variant={scanState === 'SUCCESS' ? "primary" : "outline"} 
            onPress={() => navigation.navigate('StudentDashboard')} 
            fullWidth 
            style={styles.actionButton}
          />
        </View>
        
        {/* BLE Survey Diagnostics Mode */}
        {DEV_MODE && diagnostics.length > 0 && (
          <View style={styles.diagnosticsContainer}>
            <Text style={styles.diagnosticsTitle}>Survey Diagnostics Mode</Text>
            {diagnostics.map(diag => (
              <View key={diag.sid} style={styles.diagRow}>
                <View style={styles.diagCol}>
                  <Text style={styles.diagLabel}>SID:</Text>
                  <Text style={styles.diagValue}>{diag.sid}</Text>
                </View>
                <View style={styles.diagCol}>
                  <Text style={styles.diagLabel}>Raw:</Text>
                  <Text style={styles.diagValue}>{diag.rawRssi}</Text>
                </View>
                <View style={styles.diagCol}>
                  <Text style={styles.diagLabel}>Smooth:</Text>
                  <Text style={styles.diagValue}>{diag.smoothedRssi.toFixed(1)}</Text>
                </View>
                <View style={styles.diagCol}>
                  <Text style={styles.diagLabel}>Pkts:</Text>
                  <Text style={styles.diagValue}>{diag.packetsReceived}</Text>
                </View>
                <View style={styles.diagCol}>
                  <Text style={styles.diagLabel}>Status:</Text>
                  <Text style={[styles.diagValue, { color: diag.status === 'ACCEPTED' ? colors.success : colors.error }]}>
                    {diag.status}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </AppCard>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  header: {
    marginTop: spacing['2xl'],
    marginBottom: spacing['2xl'],
    alignItems: 'center',
  },
  title: {
    fontSize: typography.sizes.display,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
  scannerCard: {
    padding: spacing.xl,
    alignItems: 'center',
    minHeight: 400,
  },
  infoContainer: {
    alignItems: 'center',
    marginVertical: spacing.xl,
    minHeight: 60,
    width: '100%',
  },
  infoText: {
    fontSize: typography.sizes.bodyLarge,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
  },
  roomText: {
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  errorText: {
    fontSize: typography.sizes.body,
    color: colors.error,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
    fontFamily: typography.fontFamily.semiBold,
  },
  timeoutContainer: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  timeoutHint: {
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  successText: {
    fontSize: typography.sizes.body,
    color: colors.success,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  actionsContainer: {
    width: '100%',
    marginTop: spacing.md,
  },
  actionButton: {
    marginBottom: spacing.md,
  },
  arbitrationContainer: {
    width: '100%',
    marginTop: spacing.md,
  },
  arbitrationTitle: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamily.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  arbitrationSubtitle: {
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  candidateCard: {
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    padding: spacing.md,
  },
  candidateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  candidateInfo: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  candidateSubject: {
    fontSize: typography.sizes.bodyLarge,
    fontFamily: typography.fontFamily.bold,
    color: colors.textPrimary,
  },
  candidateFaculty: {
    fontSize: typography.sizes.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  candidateRight: {
    alignItems: 'flex-end',
  },
  rssiText: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily.semiBold,
    color: colors.textTertiary,
  },
  diagnosticsContainer: {
    width: '100%',
    marginTop: spacing.xl,
    padding: spacing.md,
    backgroundColor: '#1E1E1E', // Dark background for dev tools
    borderRadius: 8,
  },
  diagnosticsTitle: {
    color: '#00FF00', // Hacker green
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamily.bold,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  diagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  diagCol: {
    alignItems: 'center',
    flex: 1,
  },
  diagLabel: {
    color: '#888',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  diagValue: {
    color: '#FFF',
    fontSize: 12,
    fontFamily: typography.fontFamily.semiBold,
    marginTop: 2,
  }
});
