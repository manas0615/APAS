import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, Vibration, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import axios from 'axios';
import { studentService } from '../../services/studentService';
import { deviceService } from '../../services/deviceService';
import { AppScreen } from '../../components/layout/AppScreen';
import { AppButton } from '../../components/ui/AppButton';
import { ResponsiveRow, BottomActionArea } from '../../components/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

export const StudentQRScanScreen = ({ navigation }: any) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('Position the QR code within the frame.');

  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!permission?.granted && permission?.canAskAgain) {
      requestPermission();
    }
  }, [permission]);

  const handleBarcodeScanned = async ({ type, data }: { type: string, data: string }) => {
    if (scanned) return;
    Vibration.vibrate([0, 50]);
    setScanned(true);
    setStatus('submitting');
    setMessage('Verifying attendance token...');

    try {
      const payload = JSON.parse(data);
      if (!payload.sid || !payload.tok) {
        throw new Error("Invalid QR Code format.");
      }

      const deviceUuid = await deviceService.getDeviceId();

      await studentService.markAttendance({
        session_id: payload.sid,
        attendance_token: payload.tok,
        attendance_method: 'QR',
        device_uuid: deviceUuid,
      });

      setStatus('success');
      Vibration.vibrate([0, 50, 50, 50, 100, 200]);
      setMessage('Attendance successfully recorded via QR Code!');
    } catch (e: any) {
      setStatus('error');
      if (axios.isAxiosError(e) && e.response?.status === 409) {
        setStatus('success');
        Vibration.vibrate([0, 50, 50, 50, 100, 200]);
        setMessage("Attendance already recorded. You're all set!");
      } else {
        Vibration.vibrate([0, 100, 50, 100]);
        let errorMsg = 'Verification failed. Please retry.';
        if (axios.isAxiosError(e) && e.response?.data?.detail) {
           const detail = e.response.data.detail;
           errorMsg = typeof detail === 'string' ? detail : detail.message || errorMsg;
        } else if (e instanceof Error) {
           errorMsg = e.message;
        }
        setMessage(errorMsg);
      }
    }
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <AppScreen padded backgroundColor={colors.background}>
        <View style={styles.centerContainer}>
          <Text style={styles.title}>Camera Access Required</Text>
          <Text style={styles.subtitle}>We need your permission to use the camera to scan the dynamic QR code.</Text>
          <AppButton title="Grant Permission" onPress={requestPermission} />
          <AppButton title="Go Back" variant="outline" onPress={() => navigation.goBack()} style={{ marginTop: spacing.md }} />
        </View>
      </AppScreen>
    );
  }

  return (
    <View style={styles.container}>
      {status === 'idle' || status === 'submitting' ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ["qr"],
          }}
        >
          <View style={styles.overlay}>
            <View style={[styles.topNav, { paddingTop: Math.max(insets.top, spacing.xl) }]}>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <Ionicons name="arrow-back" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.centerBox}>
              <View style={styles.scanBox}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />
              </View>
              <Text style={styles.overlayText}>Scan the classroom QR code.</Text>
            </View>
            <BottomActionArea transparent>
              <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
                <Text style={styles.cancelText}>CANCEL</Text>
              </TouchableOpacity>
            </BottomActionArea>
          </View>
        </CameraView>
      ) : (
        <View style={styles.resultContainer}>
          <Ionicons 
            name={status === 'success' ? "checkmark-circle" : "warning"} 
            size={80} 
            color={status === 'success' ? colors.success : colors.error} 
            style={{ marginBottom: spacing.md, alignSelf: 'center' }} 
          />
          <Text style={[styles.title, { color: status === 'success' ? colors.success : colors.error }]}>
            {status === 'success' ? 'Attendance Verified' : 'Verification Failed'}
          </Text>
          <Text style={styles.subtitle}>{message}</Text>
          
          <BottomActionArea transparent>
            <ResponsiveRow gap="md">
              {status === 'error' && (
                <AppButton 
                  title="Try Again" 
                  variant="primary" 
                  onPress={() => {
                    setScanned(false);
                    setStatus('idle');
                    setMessage('Position the QR code within the frame.');
                  }} 
                  style={{ flex: 1 }}
                />
              )}
              <AppButton 
                title="Dashboard" 
                variant={status === 'success' ? 'primary' : 'outline'} 
                onPress={() => navigation.navigate('StudentDashboard')} 
                style={{ flex: 1 }}
              />
            </ResponsiveRow>
          </BottomActionArea>
        </View>
      )}
    </View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  title: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamily.bold,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  subtitle: {
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing['2xl'],
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'space-between',
  },
  topNav: {
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBox: {
    width: 250,
    height: 250,
    backgroundColor: 'transparent',
    marginBottom: spacing.xl,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderColor: colors.primary, // Blue brackets
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: 16,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 16,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: 16,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: 16,
  },
  overlayText: {
    color: '#FFF',
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    fontSize: 16,
    textAlign: 'center',
  },
  footer: {
    paddingBottom: spacing.xl,
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#FFF',
    borderRadius: 30,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing['2xl'],
  },
  cancelText: {
    color: '#FFF',
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    fontSize: 14,
    letterSpacing: 1,
  },
  resultContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: spacing['2xl'],
  }
});
