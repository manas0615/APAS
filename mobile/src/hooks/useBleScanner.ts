import { useState, useEffect, useCallback, useRef } from 'react';
import { bleScanner } from '../services/ble/bleScanner';
import { BlePayload } from '../services/ble/bleParser';
import { useBlePermissions } from './useBlePermissions';
import { BLE_CONFIG } from '../config/ble';

export interface DiscoveredSession {
  payload: BlePayload;
  smoothedRssi: number;
  lastSeen: number;
}

export interface BleDiagnostics {
  sid: string;
  rawRssi: number;
  smoothedRssi: number;
  packetsReceived: number;
  lastSeen: number;
  status: "ACCEPTED" | "REJECTED";
  threshold: number;
}

export const useBleScanner = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  
  const resetScanner = useCallback(() => {
    setDetectedPayload(null);
    setCandidates([]);
    setScanError(null);
    setIsTimeout(false);
  }, []);
  
  // The session that is locked or finally selected
  const [detectedPayload, setDetectedPayload] = useState<{ payload: BlePayload; rssi: number } | null>(null);
  
  // Multiple strong candidates
  const [candidates, setCandidates] = useState<DiscoveredSession[]>([]);
  
  // Track if we timed out without finding a valid strong session
  const [isTimeout, setIsTimeout] = useState(false);

  // Expose diagnostics for UI Survey Mode
  const [diagnostics, setDiagnostics] = useState<BleDiagnostics[]>([]);

  // References to keep track of state without causing re-renders inside the scanner callback
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const arbitrationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { requestScannerPermissions } = useBlePermissions();

  // RSSI Tracking: map of SID to array of recent RSSI values
  const rssiHistoryRef = useRef<Record<string, number[]>>({});
  // Track the most recent payload for each SID
  const payloadMapRef = useRef<Record<string, BlePayload>>({});
  // Track last seen timestamp for each SID
  const lastSeenRef = useRef<Record<string, number>>({});
  // Track packets received per SID
  const packetCountRef = useRef<Record<string, number>>({});
  
  const lockedSessionSidRef = useRef<string | null>(null);
  const lockedSessionTimeRef = useRef<number>(0);

  const stopScan = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (arbitrationIntervalRef.current) {
      clearInterval(arbitrationIntervalRef.current);
      arbitrationIntervalRef.current = null;
    }
    bleScanner.stopScan();
    setIsScanning(false);
  }, []);

  const startScan = useCallback(async (targetSessionId: string | null = null) => {
    setScanError(null);
    setDetectedPayload(null);
    setCandidates([]);
    setIsTimeout(false);
    
    // Reset trackers
    rssiHistoryRef.current = {};
    payloadMapRef.current = {};
    lastSeenRef.current = {};
    packetCountRef.current = {};
    setDiagnostics([]);
    lockedSessionSidRef.current = null;
    lockedSessionTimeRef.current = 0;
    
    const permResult = await requestScannerPermissions();
    if (!permResult.granted) {
      setScanError(permResult.error || 'Bluetooth permissions denied.');
      return;
    }

    setIsScanning(true);
    console.log(`[BLE Scanner] Scan started (target: ${targetSessionId || 'ALL'})`);

    bleScanner.scanForAttendance(
      targetSessionId,
      (payload, rssi) => {
        const now = Date.now();
        const sid = payload.sid;
        
        // Update history
        if (!rssiHistoryRef.current[sid]) {
          rssiHistoryRef.current[sid] = [];
        }
        rssiHistoryRef.current[sid].push(rssi);
        if (rssiHistoryRef.current[sid].length > BLE_CONFIG.RSSI_HISTORY_WINDOW) {
          rssiHistoryRef.current[sid].shift();
        }
        
        payloadMapRef.current[sid] = payload;
        lastSeenRef.current[sid] = now;
        packetCountRef.current[sid] = (packetCountRef.current[sid] || 0) + 1;
        
        const history = rssiHistoryRef.current[sid];
        const smoothed = history.reduce((a, b) => a + b, 0) / history.length;
        const status = smoothed >= BLE_CONFIG.MIN_RSSI_THRESHOLD ? "ACCEPTED" : "REJECTED";
        
        // Detailed packet diagnostic log
        // console.log(`[BLE] SID=${sid} RSSI=${rssi} SMOOTHED=${smoothed.toFixed(1)} ${status}`);
      },
      (error) => {
        console.log('[BLE Scanner] Error hit:', error);
        setScanError(error.message);
        stopScan();
      }
    );

    // Arbitration engine runs every 2 seconds
    arbitrationIntervalRef.current = setInterval(() => {
      const now = Date.now();
      const validCandidates: DiscoveredSession[] = [];
      
      for (const sid of Object.keys(payloadMapRef.current)) {
        // Drop stale sessions not seen in 5 seconds
        if (now - lastSeenRef.current[sid] > 5000) {
          continue;
        }
        
        const history = rssiHistoryRef.current[sid] || [];
        if (history.length === 0) continue;
        
        const smoothedRssi = history.reduce((a, b) => a + b, 0) / history.length;
        
        // Check if we are locked to this session
        const isLockedToThis = lockedSessionSidRef.current === sid && (now - lockedSessionTimeRef.current < BLE_CONFIG.SESSION_LOCK_DURATION_MS);
        
        if (isLockedToThis || smoothedRssi >= BLE_CONFIG.MIN_RSSI_THRESHOLD) {
          validCandidates.push({
            payload: payloadMapRef.current[sid],
            smoothedRssi,
            lastSeen: lastSeenRef.current[sid]
          });
        } else {
          // console.log(`[BLE Scanner] Ignored SID ${sid} - RSSI ${smoothedRssi.toFixed(1)} < ${BLE_CONFIG.MIN_RSSI_THRESHOLD}`);
        }
      }
      
      // Update Survey Diagnostics state
      const diagList: BleDiagnostics[] = [];
      for (const sid of Object.keys(payloadMapRef.current)) {
        const history = rssiHistoryRef.current[sid] || [];
        const rawRssi = history.length > 0 ? history[history.length - 1] : -100;
        const smoothedRssi = history.length > 0 ? history.reduce((a, b) => a + b, 0) / history.length : -100;
        const isAccepted = smoothedRssi >= BLE_CONFIG.MIN_RSSI_THRESHOLD;
        diagList.push({
          sid,
          rawRssi,
          smoothedRssi,
          packetsReceived: packetCountRef.current[sid] || 0,
          lastSeen: lastSeenRef.current[sid],
          status: isAccepted ? "ACCEPTED" : "REJECTED",
          threshold: BLE_CONFIG.MIN_RSSI_THRESHOLD
        });
      }
      setDiagnostics(diagList);
      
      // Sort candidates by smoothed RSSI (descending)
      validCandidates.sort((a, b) => b.smoothedRssi - a.smoothedRssi);
      
      if (validCandidates.length > 0) {
        setCandidates([...validCandidates]); // Trigger UI update for arbitration
        
        const topCandidate = validCandidates[0];
        
        if (targetSessionId) {
          // If a manual fallback target was provided, we just take it once it meets threshold
          console.log(`[BLE Scanner] Target met threshold. Auto-selecting manual fallback ${topCandidate.payload.sid}`);
          bleScanner.stopScan();
          setDetectedPayload({ payload: topCandidate.payload, rssi: topCandidate.smoothedRssi });
          stopScan();
        } else if (validCandidates.length === 1) {
          // Auto-select single candidate
          console.log(`[BLE Scanner] Auto-selecting single candidate ${topCandidate.payload.sid}`);
          lockedSessionSidRef.current = topCandidate.payload.sid;
          lockedSessionTimeRef.current = now;
          bleScanner.stopScan();
          setDetectedPayload({ payload: topCandidate.payload, rssi: topCandidate.smoothedRssi });
          stopScan();
        } else {
          // Multiple candidates -> let UI arbitrate
          console.log(`[BLE Scanner] Multiple candidates found, requiring UI arbitration. Top: ${topCandidate.payload.sid}`);
        }
      }

    }, BLE_CONFIG.ARBITRATION_DEBOUNCE_MS);

    // Auto-stop after SCAN_TIMEOUT_MS
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      console.log('[BLE Scanner] Timeout triggered');
      stopScan();
      setIsTimeout(true);
    }, BLE_CONFIG.SCAN_TIMEOUT_MS);
  }, [requestScannerPermissions, stopScan]);

  const selectCandidate = useCallback((candidate: DiscoveredSession) => {
    console.log(`[BLE Scanner] User manually selected candidate ${candidate.payload.sid}`);
    bleScanner.stopScan();
    setDetectedPayload({ payload: candidate.payload, rssi: candidate.smoothedRssi });
    stopScan();
  }, [stopScan]);

  useEffect(() => {
    return () => {
      stopScan();
    };
  }, [stopScan]);

  return {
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
  };
};
