import { BleManager, Device } from 'react-native-ble-plx';
import { bleParser, BlePayload } from './bleParser';

class BleScannerService {
  private manager: BleManager;

  constructor() {
    this.manager = new BleManager();
  }

  private isScanning: boolean = false;

  scanForAttendance(
    targetSessionId: string | null,
    onDeviceFound: (payload: BlePayload, rssi: number) => void,
    onError: (error: Error) => void
  ) {
    if (this.isScanning) return;
    this.isScanning = true;
    
    const APAS_SERVICE_UUID = "0000FFFF-0000-1000-8000-00805F9B34FB".toLowerCase();
    
    this.manager.startDeviceScan(
      [APAS_SERVICE_UUID],
      { allowDuplicates: false, scanMode: 2 },
      (error, device) => {
        if (error) {
          this.isScanning = false;
          onError(error);
          return;
        }

        if (device && device.serviceData) {
          const base64Data = device.serviceData[APAS_SERVICE_UUID] || 
                             device.serviceData["0000ffff-0000-1000-8000-00805f9b34fb"];
                             
          if (base64Data) {
            const payload = bleParser.decodePayload(base64Data);
            if (payload && (!targetSessionId || targetSessionId.startsWith(payload.sid))) {
              onDeviceFound(payload, device.rssi || -100);
            }
          }
        }
      }
    );
  }

  stopScan() {
    if (this.isScanning) {
      this.isScanning = false;
      try {
        this.manager.stopDeviceScan();
      } catch (e) {
        console.warn("Failed to stop device scan", e);
      }
    }
  }

  destroy() {
    this.manager.destroy();
  }
}

export const bleScanner = new BleScannerService();
