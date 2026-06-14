import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AppInput } from '../../components/ui/AppInput';
import { AppButton } from '../../components/ui/AppButton';
import { AppScreen } from '../../components/ui/AppScreen';
import { useTheme, useStyles, Colors } from '../../theme';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';

import { deviceService } from '../../services/deviceService';

const loginSchema = z.object({
  identifier: z.string().min(1, 'Identifier is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  isFaculty: z.boolean(),
});

type LoginForm = z.infer<typeof loginSchema>;

export const LoginScreen = ({ navigation }: any) => {
  const [isFaculty, setIsFaculty] = useState(false);
  const setAuth = useAuthStore((state) => state.setAuth);

  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '', isFaculty: false },
  });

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
      if (e.response?.status === 429) {
        Alert.alert('Login Failed', 'Too many attempts. Please try again later.');
      } else {
        Alert.alert('Login Failed', e.response?.data?.message || e.response?.data?.error || 'An error occurred');
      }
    }
  };

  return (
    <AppScreen 
      scrollable
      backgroundColor={colors.background}
    >
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.formContainer}>
          <Text style={styles.title}>APAS Login</Text>
        
        <View style={styles.toggleContainer}>
          <AppButton 
            title="Student" 
            variant={!isFaculty ? 'primary' : 'secondary'} 
            onPress={() => setIsFaculty(false)} 
            style={{ flex: 1, marginRight: 8 }}
          />
          <AppButton 
            title="Faculty" 
            variant={isFaculty ? 'primary' : 'secondary'} 
            onPress={() => setIsFaculty(true)} 
            style={{ flex: 1, marginLeft: 8 }}
          />
        </View>

        <Controller
          control={control}
          name="identifier"
          render={({ field: { onChange, onBlur, value } }) => (
            <AppInput
              label={isFaculty ? "Faculty Code" : "PRN"}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.identifier?.message}
              autoCapitalize="none"
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <AppInput
              label="Password"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.password?.message}
              secureTextEntry
              isPassword
            />
          )}
        />

        <AppButton 
          title="Login" 
          onPress={handleSubmit(onSubmit)} 
          loading={isSubmitting}
          fullWidth
        />

      </View>
    </KeyboardAvoidingView>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: { flex: 1 },
  formContainer: { flex: 1, justifyContent: 'center', padding: 20 },
  title: { fontSize: 32, fontWeight: 'bold', marginBottom: 24, textAlign: 'center', color: colors.textPrimary },
  toggleContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
});
