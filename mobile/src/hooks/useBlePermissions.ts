import { PermissionsAndroid, Platform } from 'react-native';


export interface PermissionResult {
  granted: boolean;
  error?: string;
}

export const useBlePermissions = () => {
  const requestBroadcasterPermissions = async (): Promise<PermissionResult> => {
    if (Platform.OS !== 'android') return { granted: true };

    const apiLevel = Number(Platform.Version);

    try {
      if (apiLevel >= 31) {
        const permissions = [
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        ];
        
        await PermissionsAndroid.requestMultiple(permissions);

        // Oppo/Realme Hardening: Explicitly re-check after request
        const advertiseGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE);
        const connectGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);

        console.log('[BLE Permissions] Broadcast Check:', { advertiseGranted, connectGranted });

        if (!advertiseGranted) {
          return { granted: false, error: 'Bluetooth Advertise permission is missing. Please allow it in App Settings.' };
        }
        if (!connectGranted) {
          return { granted: false, error: 'Bluetooth Connect permission is missing.' };
        }
        return { granted: true };
      } else {
        await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        const locationGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        
        if (!locationGranted) {
          return { granted: false, error: 'Location permission is required for legacy BLE broadcasting.' };
        }
        return { granted: true };
      }
    } catch (e: any) {
      console.error('[BLE Permissions] Error requesting broadcaster permissions:', e);
      return { granted: false, error: 'Failed to request permissions.' };
    }
  };

  const requestScannerPermissions = async (): Promise<PermissionResult> => {
    if (Platform.OS !== 'android') return { granted: true };

    const apiLevel = Number(Platform.Version);

    try {
      if (apiLevel >= 31) {
        const permissions = [
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION, // Often needed on buggy OEM skins even on Android 12+
        ];

        await PermissionsAndroid.requestMultiple(permissions);

        // Oppo/Realme Hardening: Explicitly re-check
        const scanGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN);
        const connectGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
        
        console.log('[BLE Permissions] Scanner Check:', { scanGranted, connectGranted });

        if (!scanGranted) {
          return { granted: false, error: 'Bluetooth Scan permission is missing. Please allow it in App Settings.' };
        }
        if (!connectGranted) {
          return { granted: false, error: 'Bluetooth Connect permission is missing.' };
        }
        return { granted: true };
      } else {
        await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        const locationGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        
        if (!locationGranted) {
          return { granted: false, error: 'Location permission is required to scan for classes.' };
        }
        return { granted: true };
      }
    } catch (e: any) {
      console.error('[BLE Permissions] Error requesting scanner permissions:', e);
      return { granted: false, error: 'Failed to request scanner permissions.' };
    }
  };

  return { requestBroadcasterPermissions, requestScannerPermissions };
};
