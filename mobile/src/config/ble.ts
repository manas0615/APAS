export const BLE_CONFIG = {
  /** 
   * Minimum RSSI threshold to consider a classroom signal strong enough.
   * Helps prevent hallway bleed and adjacent classroom discovery.
   */
  MIN_RSSI_THRESHOLD: -90,
  
  /**
   * Number of RSSI samples to keep in the rolling average window.
   */
  RSSI_HISTORY_WINDOW: 5,
  
  /**
   * Duration in ms to wait and gather packets before arbitrating sessions.
   */
  ARBITRATION_DEBOUNCE_MS: 2000,
  
  /**
   * Duration in ms to lock a selected session before allowing UI to reconsider.
   */
  SESSION_LOCK_DURATION_MS: 8000,
  
  /**
   * Timeout in ms for the overall scan before showing the retry UI.
   */
  SCAN_TIMEOUT_MS: 15000,
};
