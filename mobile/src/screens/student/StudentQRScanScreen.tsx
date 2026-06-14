import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import axios from 'axios';
import { studentService } from '../../services/studentService';
import { deviceService } from '../../services/deviceService';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppButton } from '../../components/ui/AppButton';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

export const StudentQRScanScreen = ({ navigation }: any) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('Position the QR code within the frame.');

  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  useEffect(() => {
    if (!permission?.granted && permission?.canAskAgain) {
      requestPermission();
    }
  }, [permission]);

  const handleBarcodeScanned = async ({ type, data }: { type: string, data: string }) => {
    if (scanned) return;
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
      setMessage('Attendance successfully recorded via QR Code!');
    } catch (e: any) {
      setStatus('error');
      if (axios.isAxiosError(e) && e.response?.status === 409) {
        setStatus('success');
        setMessage("Attendance already recorded. You're all set!");
      } else {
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
            <View style={styles.scanBox} />
            <Text style={styles.overlayText}>{message}</Text>
          </View>
        </CameraView>
      ) : (
        <View style={styles.resultContainer}>
          <Text style={[styles.title, { color: status === 'success' ? colors.success : colors.error }]}>
            {status === 'success' ? 'Success' : 'Error'}
          </Text>
          <Text style={styles.subtitle}>{message}</Text>
          
          <View style={styles.actionRow}>
            {status === 'error' && (
              <AppButton 
                title="Try Again" 
                variant="primary" 
                onPress={() => {
                  setScanned(false);
                  setStatus('idle');
                  setMessage('Position the QR code within the frame.');
                }} 
                style={{ flex: 1, marginRight: spacing.xs }}
              />
            )}
            <AppButton 
              title="Dashboard" 
              variant={status === 'success' ? 'primary' : 'outline'} 
              onPress={() => navigation.navigate('StudentDashboard')} 
              style={{ flex: 1, marginLeft: status === 'error' ? spacing.xs : 0 }}
            />
          </View>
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
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing['2xl'],
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanBox: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: 'transparent',
    marginBottom: spacing.xl,
  },
  overlayText: {
    fontSize: typography.sizes.bodyLarge,
    fontFamily: typography.fontFamily.semiBold,
    color: '#FFF',
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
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
