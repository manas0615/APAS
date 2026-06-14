import { BleManager, Device } from 'react-native-ble-plx';
import { bleParser, BlePayload } from './bleParser';

class BleScannerService {
  private manager: BleManager;

  constructor() {
    this.manager = new BleManager();
  }

  scanForAttendance(
    targetSessionId: string | null,
    onDeviceFound: (payload: BlePayload, rssi: number) => void,
    onError: (error: Error) => void
  ) {
    const APAS_SERVICE_UUID = "0000FFFF-0000-1000-8000-00805F9B34FB".toLowerCase();
    
    this.manager.startDeviceScan(
      [APAS_SERVICE_UUID],
      { allowDuplicates: false, scanMode: 2 },
      (error, device) => {
        if (error) {
          onError(error);
          return;
        }

        if (device && device.serviceData) {
          // Hardware filtering ensures we mostly get the right UUID, but we still verify
          // react-native-ble-plx returns service data keys in lowercase UUID format
          const base64Data = device.serviceData[APAS_SERVICE_UUID] || 
                             device.serviceData["0000ffff-0000-1000-8000-00805f9b34fb"];
                             
          if (base64Data) {
            const payload = bleParser.decodePayload(base64Data);
            
            // The payload.sid is now just an 8-character prefix of the full session ID.
            if (payload && (!targetSessionId || targetSessionId.startsWith(payload.sid))) {
              // Expiry is completely delegated to backend validation, no local exp check needed.
              onDeviceFound(payload, device.rssi || -100);
            }
          }
        }
      }
    );
  }

  stopScan() {
    this.manager.stopDeviceScan();
  }

  destroy() {
    this.manager.destroy();
  }
}

export const bleScanner = new BleScannerService();
