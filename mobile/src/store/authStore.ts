import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { AuthState } from '../types/auth';

const ROLES = ['student', 'faculty'];

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,

  setAuth: async (user, accessToken, refreshToken) => {
    const role = user.role.toLowerCase();
    const OPERATIONAL_ROLES = ['student', 'faculty'];
    
    // Purge other operational role keys to prevent contamination between student/faculty
    if (OPERATIONAL_ROLES.includes(role)) {
      console.log(`[AuthStore] Switching to operational role: ${role}. Purging other operational role keys.`);
      try {
        const otherRole = role === 'student' ? 'faculty' : 'student';
        await SecureStore.deleteItemAsync(`@apas_auth_${otherRole}_token`);
        await SecureStore.deleteItemAsync(`@apas_auth_${otherRole}_refresh`);
        await SecureStore.deleteItemAsync(`@apas_auth_${otherRole}_profile`);
      } catch (e) {
        console.error('[AuthStore] Failed to purge old role keys', e);
      }
      }

    set({ user, accessToken, refreshToken, isAuthenticated: true });
    
    // Save new role keys
    try {
      await SecureStore.setItemAsync(`@apas_auth_${role}_token`, accessToken);
      await SecureStore.setItemAsync(`@apas_auth_${role}_refresh`, refreshToken);
      await SecureStore.setItemAsync(`@apas_auth_${role}_profile`, JSON.stringify(user));
      console.log(`[AuthStore] Persisted auth state for role: ${role}`);
    } catch (e) {
      console.error('[AuthStore] Failed to save isolated auth state to secure store', e);
    }
  },

  logout: async () => {
    console.log(`[AuthStore] Executing strict logout cleanup.`);
    const currentState = useAuthStore.getState();
    const currentRole = currentState.user?.role?.toLowerCase();
    
    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
    
    try {
         // Operational logout clears operational keys and legacy generic keys
         const OPERATIONAL_ROLES = ['student', 'faculty'];
         for (const r of OPERATIONAL_ROLES) {
           await SecureStore.deleteItemAsync(`@apas_auth_${r}_token`);
           await SecureStore.deleteItemAsync(`@apas_auth_${r}_refresh`);
           await SecureStore.deleteItemAsync(`@apas_auth_${r}_profile`);
         }
         await SecureStore.deleteItemAsync('@apas_auth_data');
         console.log(`[AuthStore] Operational logout. Removing operational keys.`);
      console.log(`[AuthStore] Logout cleanup complete. @apas_device_uuid preserved.`);
    } catch (e) {
      console.error('[AuthStore] Failed to clear secure store', e);
    }
  },

  restoreSession: (user, accessToken, refreshToken) => {
    set({ user, accessToken, refreshToken, isAuthenticated: true, isLoading: false });
  },

  setLoading: (loading) => set({ isLoading: loading }),
}));

