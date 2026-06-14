import React, { useEffect } from 'react';
import { NavigationContainer, Theme, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../store/authStore';
import * as SecureStore from 'expo-secure-store';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { StudentDashboard } from '../screens/student/StudentDashboard';
import { SubjectAttendanceScreen } from '../screens/student/SubjectAttendanceScreen';
import { AttendanceHistoryScreen } from '../screens/student/AttendanceHistoryScreen';
import { AttendanceScanningScreen } from '../screens/student/AttendanceScanningScreen';
import { StudentQRScanScreen } from '../screens/student/StudentQRScanScreen';
import { FacultyDashboard } from '../screens/faculty/FacultyDashboard';
import { StartSessionScreen } from '../screens/faculty/StartSessionScreen';
import { LiveSessionDetailsScreen } from '../screens/faculty/LiveSessionDetailsScreen';
import { StudentAttendanceTableScreen } from '../screens/faculty/StudentAttendanceTableScreen';
import { StudentAttendanceDetailsScreen } from '../screens/faculty/StudentAttendanceDetailsScreen';
import { PresentStudentsScreen } from '../screens/faculty/PresentStudentsScreen';
import { AbsentStudentsScreen } from '../screens/faculty/AbsentStudentsScreen';
import { FraudAttemptsScreen } from '../screens/faculty/FraudAttemptsScreen';
import { SessionReportScreen } from '../screens/faculty/SessionReportScreen';
import { SessionAnalyticsScreen } from '../screens/faculty/SessionAnalyticsScreen';
import { SessionSummaryScreen } from '../screens/faculty/SessionSummaryScreen';
import { SessionHistoryScreen } from '../screens/faculty/SessionHistoryScreen';
import { HistoricalSessionDetailsScreen } from '../screens/faculty/HistoricalSessionDetailsScreen';
import { FacultyAnalyticsScreen } from '../screens/faculty/FacultyAnalyticsScreen';
import { FacultyAnalyticsDashboard } from '../screens/faculty/FacultyAnalyticsDashboard';
import { EarlyWarningCenter } from '../screens/EarlyWarningCenter';
import { StudentRiskList } from '../screens/StudentRiskList';
import { StudentAttendanceAnalyticsScreen } from '../screens/student/StudentAttendanceAnalyticsScreen';
import { NotificationCenterScreen } from '../screens/common/NotificationCenterScreen';
import { ProfileScreen } from '../screens/common/ProfileScreen';
import { ChangePasswordScreen } from '../screens/common/ChangePasswordScreen';
import { ReportsScreen } from '../screens/faculty/ReportsScreen';
import { ReportPreviewScreen } from '../screens/reports/ReportPreviewScreen';
import { View, ActivityIndicator } from 'react-native';
import { typography, useTheme } from '../theme';

const Stack = createNativeStackNavigator();

const Splash = ({ colors }: { colors: any }) => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
    <ActivityIndicator size="large" color={colors.primary} />
  </View>
);

export const RootNavigator = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const setLoading = useAuthStore((state) => state.setLoading);
  const { colors, isDark } = useTheme();

  const navigationTheme: Theme = {
    ...DefaultTheme,
    dark: isDark,
    colors: {
      ...DefaultTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.textPrimary,
      border: colors.border,
      notification: colors.error,
    },
  };

  useEffect(() => {
    const bootstrapAsync = async () => {
      console.log('[Hydration] Starting session bootstrap...');
      try {
        const roles = ['student', 'faculty'];
        let sessionRestored = false;

        for (const role of roles) {
          const token = await SecureStore.getItemAsync(`@apas_auth_${role}_token`);
          const refresh = await SecureStore.getItemAsync(`@apas_auth_${role}_refresh`);
          const profileStr = await SecureStore.getItemAsync(`@apas_auth_${role}_profile`);

          if (token && profileStr) {
            console.log(`[Hydration] Found session artifacts for role: ${role}`);
            try {
              const user = JSON.parse(profileStr);
              
              if (user.role && user.role.toLowerCase() === role) {
                console.log(`[Hydration] Strict validation PASSED. Restoring ${role} session for ID: ${user.identifier || user.id}`);
                restoreSession(user, token, refresh || '');
                sessionRestored = true;
                break;
              } else {
                console.warn(`[Hydration] Strict validation FAILED. Expected role ${role}, but found ${user.role}. Purging...`);
              }
            } catch (parseError) {
              console.error(`[Hydration] Failed to parse profile for role ${role}`, parseError);
            }
          }
        }


        // Hard fallback if no valid session was found
        if (!sessionRestored) {
          console.log('[Hydration] No valid session restored. Forcing cleanup & Login state.');
          
          for (const role of roles) {
            await SecureStore.deleteItemAsync(`@apas_auth_${role}_token`);
            await SecureStore.deleteItemAsync(`@apas_auth_${role}_refresh`);
            await SecureStore.deleteItemAsync(`@apas_auth_${role}_profile`);
          }
          await SecureStore.deleteItemAsync('@apas_auth_data');
          
          setLoading(false);
        }
      } catch (e) {
        console.error('[Hydration] Fatal error during bootstrap', e);
        setLoading(false);
      }
    };
    bootstrapAsync();
  }, [restoreSession, setLoading]);

  const screenOptions = {
    headerStyle: {
      backgroundColor: colors.surface,
    },
    headerTintColor: colors.textPrimary,
    headerTitleStyle: {
      fontFamily: typography.fontFamily.bold,
      fontWeight: typography.weights.bold as any,
      fontSize: typography.sizes.h3,
    },
    headerShadowVisible: false, // removes the border/shadow on iOS/Android
    animation: 'slide_from_right' as const,
    contentStyle: {
      backgroundColor: colors.background,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={screenOptions}>
        {isLoading ? (
          <Stack.Screen name="Splash">
            {() => <Splash colors={colors} />}
          </Stack.Screen>
        ) : !isAuthenticated ? (
        <Stack.Group>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false, animation: 'fade' }} />
        </Stack.Group>
      ) : user?.role === 'STUDENT' ? (
        <Stack.Group>
          <Stack.Screen name="StudentDashboard" component={StudentDashboard} options={{ headerShown: false }} />
          <Stack.Screen name="StudentAnalytics" component={StudentAttendanceAnalyticsScreen} options={{ headerShown: true, title: 'Academic Analytics' }} />
          <Stack.Screen name="SubjectAttendance" component={SubjectAttendanceScreen} options={{ headerShown: true, title: 'Subject Attendance' }} />
          <Stack.Screen name="AttendanceHistory" component={AttendanceHistoryScreen} options={{ headerShown: true, title: 'History' }} />
          <Stack.Screen name="AttendanceScanning" component={AttendanceScanningScreen} options={{ headerShown: false }} />
          <Stack.Screen name="StudentQRScan" component={StudentQRScanScreen} options={{ headerShown: false }} />
          <Stack.Screen name="NotificationCenter" component={NotificationCenterScreen} options={{ headerShown: true, title: 'Notifications' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: true, title: 'My Profile' }} />
          <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ headerShown: true, title: 'Change Password' }} />
        </Stack.Group>
      ) : user?.role === 'FACULTY' ? (
        <Stack.Group>
          <Stack.Screen name="FacultyDashboard" component={FacultyDashboard} options={{ headerShown: false }} />
          <Stack.Screen name="FacultyAnalytics" component={FacultyAnalyticsScreen} options={{ headerShown: true, title: 'Operational Analytics' }} />
          <Stack.Screen name="FacultyAnalyticsDashboard" component={FacultyAnalyticsDashboard} options={{ headerShown: true, title: 'Subject Analytics' }} />
          <Stack.Screen name="EarlyWarningCenter" component={EarlyWarningCenter} options={{ headerShown: true, title: 'Early Warning Center' }} />
          <Stack.Screen name="StudentRiskList" component={StudentRiskList} options={{ headerShown: true, title: 'Student Risk List' }} />
          <Stack.Screen name="StartSession" component={StartSessionScreen} options={{ headerShown: true, title: 'Start Session' }} />
          <Stack.Screen name="LiveSessionDetails" component={LiveSessionDetailsScreen} options={{ headerShown: true, title: 'Live Session' }} />
          <Stack.Screen name="StudentAttendanceTable" component={StudentAttendanceTableScreen} options={{ headerShown: true, title: 'Present Students' }} />
          <Stack.Screen name="StudentAttendanceDetails" component={StudentAttendanceDetailsScreen} options={{ headerShown: true, title: 'Student Details' }} />
          <Stack.Screen name="PresentStudents" component={PresentStudentsScreen} options={{ headerShown: true, title: 'Present Students' }} />
          <Stack.Screen name="AbsentStudents" component={AbsentStudentsScreen} options={{ headerShown: true, title: 'Absent Students' }} />
          <Stack.Screen name="FraudAttempts" component={FraudAttemptsScreen} options={{ headerShown: true, title: 'Fraud Attempts' }} />
          <Stack.Screen name="SessionReport" component={SessionReportScreen} options={{ headerShown: true, title: 'Session Report' }} />
          <Stack.Screen name="SessionAnalytics" component={SessionAnalyticsScreen} options={{ headerShown: true, title: 'Analytics' }} />
          <Stack.Screen name="SessionSummary" component={SessionSummaryScreen} options={{ headerShown: true, title: 'Session Summary', headerLeft: () => null, gestureEnabled: false }} />
          <Stack.Screen name="SessionHistory" component={SessionHistoryScreen} options={{ headerShown: true, title: 'Session History' }} />
          <Stack.Screen name="HistoricalSessionDetails" component={HistoricalSessionDetailsScreen} options={{ headerShown: true, title: 'Session Details' }} />
          <Stack.Screen name="Reports" component={ReportsScreen} options={{ headerShown: true, title: 'Advanced Reports' }} />
          <Stack.Screen name="ReportPreview" component={ReportPreviewScreen} options={{ headerShown: true, title: 'Report Preview' }} />
          <Stack.Screen name="NotificationCenter" component={NotificationCenterScreen} options={{ headerShown: true, title: 'Notifications' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: true, title: 'My Profile' }} />
          <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ headerShown: true, title: 'Change Password' }} />
        </Stack.Group>
      ) : (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false, animation: 'fade' }} />
      )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
