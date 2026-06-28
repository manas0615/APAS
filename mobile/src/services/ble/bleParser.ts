import { encode as btoa, decode as atob } from 'base-64';

export interface BlePayload {
  sid: string; // Session ID prefix (8 chars)
  tok: string; // Token prefix (8 chars)
}

export const bleParser = {
  encodePayload: (payload: { sid: string; tok: string }): string => {
    try {
      const sidPrefix = payload.sid.substring(0, 4); // Shortened to 4 to fit within 13-byte limit
      const tokPrefix = payload.tok.substring(0, 8); // Must remain 8 for HMAC backend validation
      return `${sidPrefix}|${tokPrefix}`;
    } catch {
      return '';
    }
  },

  decodePayload: (encoded: string): BlePayload | null => {
    try {
      // Decode string representation from bytes (react-native-ble-plx base64 to string)
      const rawString = atob(encoded);
      
      if (!rawString.includes('|')) return null;
      const parts = rawString.split('|');
      if (parts.length >= 2 && parts[0].length > 0 && parts[1].length > 0) {
        return { 
          sid: parts[0].replace(/\0/g, '').trim(), 
          tok: parts[1].replace(/\0/g, '').trim() 
        };
      }
      return null;
    } catch {
      return null;
    }
  }
};
