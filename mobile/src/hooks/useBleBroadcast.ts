import { useState, useRef, useCallback, useEffect } from 'react';
import { bleBroadcaster } from '../services/ble/bleBroadcaster';
import { BlePayload } from '../services/ble/bleParser';
import { facultyService } from '../services/facultyService';
import { useBlePermissions } from './useBlePermissions';

export const useBleBroadcast = (sessionId: string) => {
  const [broadcastState, setBroadcastState] = useState<'idle' | 'pending' | 'active' | 'failed'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { requestBroadcasterPermissions } = useBlePermissions();
  
  const rotationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMounted = useRef(true);
  const stateRef = useRef(broadcastState);

  // Sync state to ref for use inside stable callbacks
  useEffect(() => {
    stateRef.current = broadcastState;
  }, [broadcastState]);

  useEffect(() => {
    console.log('[BLE Lifecycle] component render');
    isMounted.current = true;
    return () => {
      console.log('[BLE Lifecycle] component unmount');
      isMounted.current = false;
    };
  }, []);

  const stop = useCallback(async () => {
    console.log('[BLE Lifecycle] stop requested');
    if (rotationTimer.current) {
      clearInterval(rotationTimer.current);
      rotationTimer.current = null;
    }
    
    // Only call backend if we were actually broadcasting or trying to
    if (stateRef.current !== 'idle') {
      try {
        await facultyService.stopBroadcast(sessionId);
      } catch (e) {
        console.warn('Failed to notify backend to stop broadcast', e);
      }
    }
    
    await bleBroadcaster.stopBroadcast();
    
    if (isMounted.current) {
      setBroadcastState('idle');
    }
  }, [sessionId]);

  const start = useCallback(async () => {
    console.log('[BLE Lifecycle] start requested');
    setBroadcastState('pending');
    setErrorMessage(null);
    
    // 1. Permission Guard
    const permResult = await requestBroadcasterPermissions();
    if (!permResult.granted) {
      if (isMounted.current) {
        setBroadcastState('failed');
        setErrorMessage(permResult.error || 'Permissions denied.');
      }
      return;
    }

    try {
      await facultyService.startBroadcast(sessionId);
      
      const fetchAndBroadcast = async () => {
        const { token } = await facultyService.getSessionToken(sessionId);
        const payload: BlePayload = { sid: sessionId, tok: token };
        
        await bleBroadcaster.stopBroadcast(); // Stop previous before restarting
        const response = await bleBroadcaster.startBroadcast(payload);
        
        if (isMounted.current) {
          if (response.success) {
            console.log('[BLE Lifecycle] advertiser active');
            setBroadcastState('active');
          } else {
            setBroadcastState('failed');
            // Check for Oppo/Realme hardening or generic failure
            if (response.code === 'ERR_UNSUPPORTED') {
              setErrorMessage('BLE Advertising is not supported on this device.');
            } else if (response.code === 'ADVERTISE_FAILED_INTERNAL_ERROR') {
              setErrorMessage('Native error (4): Oppo/Realme battery optimization may be blocking BLE.');
            } else {
              setErrorMessage(`BLE failed: ${response.message || response.code}`);
            }
          }
        }
      };

      await fetchAndBroadcast();

      rotationTimer.current = setInterval(async () => {
        if (!isMounted.current) return;
        try {
          await fetchAndBroadcast();
        } catch (e) {
          console.error("Token rotation failed", e);
        }
      }, 25000); // 25s
      
    } catch (e: any) {
      console.error("Failed to start broadcast", e);
      if (isMounted.current) {
        setBroadcastState('failed');
        setErrorMessage(e.message || 'Failed to start broadcast');
      }
      // REMOVED: await stop(); - If start fails, we don't need to fire backend stop logic
    }
  }, [sessionId, stop]);

  // THE ONLY CLEANUP LOOP - Zero dependencies, only fires on UNMOUNT
  useEffect(() => {
    return () => {
      console.log('[BLE Lifecycle] cleanup firing');
      if (rotationTimer.current) {
        clearInterval(rotationTimer.current);
      }
      bleBroadcaster.stopBroadcast().catch(console.error);
      
      // ONLY notify backend if we were actually active. This prevents unmounts 
      // from firing stop if the state was already idle or failed.
      if (stateRef.current !== 'idle') {
        facultyService.stopBroadcast(sessionId).catch(() => {});
      }
    };
  }, [sessionId]);

  return { broadcastState, errorMessage, start, stop };
};
