import * as SecureStore from 'expo-secure-store';
import * as Application from 'expo-application';
import { Platform } from 'react-native';

const DEVICE_ID_KEY = '@apas_device_uuid';

function generateFallbackUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

class DeviceService {
  private cachedDeviceId: string | null = null;

  async getDeviceId(): Promise<string> {
    if (this.cachedDeviceId) {
      return this.cachedDeviceId;
    }

    try {
      // 1. Try to get native stable vendor identifier
      let nativeId: string | null = null;
      if (Platform.OS === 'android') {
        nativeId = Application.getAndroidId();
      } else if (Platform.OS === 'ios') {
        nativeId = await Application.getIosIdForVendorAsync();
      }

      if (nativeId) {
        console.log(`[DeviceService] Found stable vendor identifier: ${nativeId}`);
        this.cachedDeviceId = nativeId;
        return nativeId;
      }

      // 2. Fallback to SecureStore
      const stored = await SecureStore.getItemAsync(DEVICE_ID_KEY);
      if (stored) {
        console.log(`[DeviceService] Loaded fallback SecureStore device ID: ${stored}`);
        this.cachedDeviceId = stored;
        return stored;
      }

      // 3. Generate and store fallback
      const newDeviceId = generateFallbackUUID();
      await SecureStore.setItemAsync(DEVICE_ID_KEY, newDeviceId);
      console.log(`[DeviceService] Generated fallback device ID: ${newDeviceId}`);
      this.cachedDeviceId = newDeviceId;
      return newDeviceId;
    } catch (e) {
      console.error('[DeviceService] Failed to get or generate device ID, falling back to temporary ID', e);
      const fallbackId = generateFallbackUUID();
      this.cachedDeviceId = fallbackId;
      return fallbackId;
    }
  }
}

export const deviceService = new DeviceService();
