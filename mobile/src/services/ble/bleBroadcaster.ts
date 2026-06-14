import { bleParser, BlePayload } from './bleParser';
import { startAdvertising, stopAdvertising } from '../../../modules/apas-ble-advertiser';

export interface NativeBleResponse {
  success: boolean;
  code?: string;
  message?: string;
  manufacturer?: string;
  sdk?: number;
  advertiserAvailable?: boolean;
  multipleAdvertisementSupported?: boolean;
}

export const bleBroadcaster = {
  isSupported: async (): Promise<boolean> => true,
  
  startBroadcast: async (payload: BlePayload): Promise<NativeBleResponse> => {
    console.log('[BLE Broadcaster] Started broadcasting payload:', payload);
    try {
      const encoded = bleParser.encodePayload(payload);
      const jsonResponse = await startAdvertising("0000FFFF-0000-1000-8000-00805F9B34FB", encoded);
      const parsed: NativeBleResponse = JSON.parse(jsonResponse);
      
      if (!parsed.success) {
        console.warn(`[BLE Broadcaster] Native Start Failed [${parsed.code}]:`, parsed.message);
        console.warn(`Device Diagnostics: Mfr=${parsed.manufacturer}, SDK=${parsed.sdk}, Supported=${parsed.multipleAdvertisementSupported}`);
      }
      return parsed;
    } catch (e: any) {
      console.error('[BLE Broadcaster] Fatal Exception bridging to native module:', e);
      return {
        success: false,
        code: 'ERR_EXCEPTION',
        message: e.message || 'Unknown bridging error'
      };
    }
  },

  stopBroadcast: async (): Promise<void> => {
    console.log('[BLE Broadcaster] Stopped broadcasting.');
    try {
      await stopAdvertising();
    } catch (e) {
      console.error('[BLE Broadcaster] Error stopping broadcast', e);
    }
  }
};
