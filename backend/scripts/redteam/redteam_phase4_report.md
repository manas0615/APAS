# Phase 4: Mobile Security Review - Red Team Report

## Overview
This phase consisted of a static and structural security audit of the React Native / Expo mobile application. The audit focused on token storage, navigation controls, configuration security, and data exposure in the compiled artifact.

---

## Finding ID: RT-P4-01
**Finding:** Android Cleartext Traffic Globally Enabled
**Severity:** HIGH
**Description:** The Expo configuration file (`app.json`) explicitly sets `"usesCleartextTraffic": true` for the Android build. This configuration instructs the Android OS to allow all unencrypted HTTP network requests.
**Evidence:** 
File: `mobile/app.json` (Lines 22-23)
```json
      "predictiveBackGestureEnabled": false,
      "usesCleartextTraffic": true,
```
**Business Impact:** If a production instance ever accidentally communicates over `http://` instead of `https://`, or if an attacker performs SSL stripping / Man-in-the-Middle (MitM) attacks, the application will not terminate the connection. This exposes JWT Access Tokens, Refresh Tokens, and user passwords to network eavesdropping.
**Recommended Fix:** Remove `"usesCleartextTraffic": true` from `app.json`. If it is strictly required for local emulator development (`http://10.0.2.2:8000`), implement it exclusively via an Android Network Security Config that only permits cleartext to `localhost` or `10.0.2.2`, not globally.

---

## Finding ID: RT-P4-02
**Finding:** Information Disclosure via Production Console Logs
**Severity:** LOW
**Description:** The application contains numerous `console.log` statements that dump sensitive operational data, including the exact BLE payloads, into the device's system logs (Logcat).
**Evidence:** 
File: `mobile/src/services/ble/bleBroadcaster.ts` (Line 18)
```typescript
console.log('[BLE Broadcaster] Started broadcasting payload:', payload);
```
**Business Impact:** While accessing Logcat on modern Android/iOS devices requires physical access or developer mode, logging active security tokens violates secure coding standards. Malicious apps with elevated logging permissions or physically compromised devices could capture these logs to extract valid attendance tokens.
**Recommended Fix:** Implement `babel-plugin-transform-remove-console` in `babel.config.js` to automatically strip all `console.log` and `console.warn` statements during production release builds.

---

## Finding ID: RT-P4-03
**Finding:** JWT and Refresh Token Storage
**Severity:** None (Secure / Mitigated)
**Description:** Verified the mechanism used to store the highly sensitive Access and Refresh tokens on the local device.
**Evidence:** 
File: `mobile/src/store/authStore.ts`
Tokens are stored strictly using `expo-secure-store`, mapping to encrypted Android Keystore and iOS Keychain. No usage of the insecure `AsyncStorage` was found for credentials.
**Result:** Storage implementation meets security best practices.

---

## Finding ID: RT-P4-04
**Finding:** Role-Based Navigation Guards and Deep Linking
**Severity:** None (Secure / Mitigated)
**Description:** Verified whether an attacker could manipulate React Navigation state or deep links to access privileged Faculty or Admin screens from a Student account.
**Evidence:** 
File: `mobile/src/navigation/RootNavigator.tsx`
The Navigator dynamically unmounts the unreachable screens using conditional `Stack.Group` rendering based on the rigidly authenticated `user.role` from the JWT context. 
**Result:** Strict rendering prevents unauthorized deep-linking or routing bypasses.

---

**Phase 4 Status:** COMPLETE. The mobile application architecture securely handles roles and keystore data. However, the `usesCleartextTraffic` flag presents a significant network security risk that must be addressed before production deployment.
