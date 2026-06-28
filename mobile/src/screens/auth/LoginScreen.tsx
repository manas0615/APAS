import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, KeyboardAvoidingView, Platform, TouchableOpacity, Vibration } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck } from 'phosphor-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppInput } from '../../components/ui/AppInput';
import { AppButton } from '../../components/ui/AppButton';
import { AppScreen, ScreenContent } from '../../components/layout';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { deviceService } from '../../services/deviceService';

const ROLE_STORAGE_KEY = '@apas_last_role';

const loginSchema = z.object({
  identifier: z.string().min(1, 'Identifier is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

export const LoginScreen = ({ navigation }: any) => {
  const [isFaculty, setIsFaculty] = useState(false);
  const [roleLoaded, setRoleLoaded] = useState(false);
  const setAuth = useAuthStore((state) => state.setAuth);

  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const { control, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  useEffect(() => {
    const loadPersistedRole = async () => {
      try {
        const savedRole = await AsyncStorage.getItem(ROLE_STORAGE_KEY);
        if (savedRole === 'FACULTY') {
          setIsFaculty(true);
        }
      } catch (e) {
        console.error('Failed to load persisted role', e);
      } finally {
        setRoleLoaded(true);
      }
    };
    loadPersistedRole();
  }, []);

  const handleRoleSwitch = async (faculty: boolean) => {
    setIsFaculty(faculty);
    reset();
    try {
      await AsyncStorage.setItem(ROLE_STORAGE_KEY, faculty ? 'FACULTY' : 'STUDENT');
    } catch (e) {
      console.error('Failed to save role', e);
    }
  };

  const onSubmit = async (data: LoginForm) => {
    try {
      const deviceUuid = await deviceService.getDeviceId();
      let res;
      if (isFaculty) {
        res = await authService.loginFaculty(data.identifier, data.password, deviceUuid);
      } else {
        res = await authService.loginStudent(data.identifier, data.password, deviceUuid);
      }

      if (res.success && res.data) {
        Vibration.vibrate([0, 50, 50, 50]);
        if (isFaculty && res.data.faculty) {
          const user = {
            id: res.data.faculty.id,
            identifier: res.data.faculty.faculty_code,
            full_name: res.data.faculty.full_name,
            role: 'FACULTY' as const,
          };
          setAuth(user, res.data.access_token, res.data.refresh_token);
        } else if (!isFaculty && res.data.student) {
          const user = {
            id: res.data.student.id,
            identifier: res.data.student.prn,
            full_name: res.data.student.full_name,
            role: 'STUDENT' as const,
          };
          setAuth(user, res.data.access_token, res.data.refresh_token);
        }
      }
    } catch (e: any) {
      Vibration.vibrate([0, 100, 50, 100]);
      if (e.response?.status === 429) {
        Alert.alert('Authentication Blocked', 'Too many attempts. Please try again later.');
      } else {
        Alert.alert('Authentication Failed', e.response?.data?.message || e.response?.data?.error || 'Verify your credentials and try again.');
      }
    }
  };

  if (!roleLoaded) return null; // Avoid flicker during AsyncStorage read

  return (
    <AppScreen backgroundColor={colors.background}>
      <View style={styles.container}>
        <ScreenContent contentContainerStyle={styles.content}>
          
          {/* Brand Hero */}
          <View style={styles.heroContainer}>
            <View style={styles.iconCircle}>
              <ShieldCheck size={28} color={colors.background} weight="fill" />
            </View>
            <Text style={styles.title}>APAS</Text>
            <Text style={styles.subtitle}>SECURE ACADEMIC PORTAL</Text>
          </View>
        
          {/* Persisted Segmented Control */}
          <View style={styles.segmentedControl}>
            <TouchableOpacity 
              style={[styles.segmentPill, !isFaculty && styles.activePill]} 
              onPress={() => handleRoleSwitch(false)}
              activeOpacity={0.8}
            >
              <Text style={[styles.segmentText, !isFaculty && styles.activeSegmentText]}>Student</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.segmentPill, isFaculty && styles.activePill]} 
              onPress={() => handleRoleSwitch(true)}
              activeOpacity={0.8}
            >
              <Text style={[styles.segmentText, isFaculty && styles.activeSegmentText]}>Faculty</Text>
            </TouchableOpacity>
          </View>

          {/* Form Group */}
          <View style={styles.formGroup}>
            <Controller
              control={control}
              name="identifier"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label={isFaculty ? "FACULTY CODE" : "UNIVERSITY PIN"}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  placeholder="Enter your ID"
                  error={errors.identifier?.message}
                  autoCapitalize="none"
                  autoFocus
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="SECURE PASSWORD"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  placeholder="********"
                  error={errors.password?.message}
                  secureTextEntry
                  isPassword
                />
              )}
            />
          </View>

          {/* Primary Action */}
          <AppButton 
            title="Sign In" 
            size="lg"
            onPress={handleSubmit(onSubmit)} 
            loading={isSubmitting}
            fullWidth
            style={styles.submitButton}
          />

        </ScreenContent>
      </View>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: { 
    flex: 1, 
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: spacing['4xl'],
  },
  heroContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    marginTop: spacing.xl,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  title: { 
    fontSize: 28, 
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold, 
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textTertiary,
    textAlign: 'center',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  segmentedControl: { 
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: spacing.xs,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xl,
  },
  segmentPill: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
  },
  activePill: {
    backgroundColor: colors.background,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 2, // Subtle elevation for floating active pill
  },
  segmentText: {
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
  },
  activeSegmentText: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
  },
  formGroup: {
    marginBottom: spacing['2xl'],
    gap: spacing.md,
  },
  submitButton: {
    marginTop: spacing.xl,
  },
});
