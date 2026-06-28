import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { authService } from '../../services/authService';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { AppScreen, ScreenContent } from '../../components/layout';
import { AppInput } from '../../components/ui/AppInput';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { ShieldCheck } from 'phosphor-react-native';

export const ChangePasswordScreen = ({ navigation }: any) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Error', 'New password must be at least 8 characters long.');
      return;
    }

    try {
      setLoading(true);
      await authService.changePassword(currentPassword, newPassword);
      Alert.alert('Success', 'Password changed successfully', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppScreen backgroundColor={colors.background} padded>
      <ScreenContent style={styles.container}>
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <ShieldCheck size={28} color={colors.background} weight="fill" />
            </View>
            <Text style={styles.title}>Secure Password</Text>
            <Text style={styles.subtitle}>Update your authentication credentials</Text>
          </View>

          <AppCard style={styles.card}>
            <AppInput
              label="CURRENT PASSWORD"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              isPassword
              placeholder="Enter current password"
            />
            <AppInput
              label="NEW PASSWORD"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              isPassword
              placeholder="Enter new password"
            />
            <AppInput
              label="CONFIRM NEW PASSWORD"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              isPassword
              placeholder="Confirm new password"
            />

            <AppButton 
              title="Update Password"
              variant="primary"
              size="lg"
              onPress={handleSave}
              loading={loading}
              fullWidth
              style={styles.submitButton}
            />
          </AppCard>
        </View>
      </ScreenContent>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: { flex: 1 },
  content: { 
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xl, 
  },
  header: {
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
    fontSize: 24,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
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
  card: {
    padding: spacing.md,
    backgroundColor: colors.background,
    gap: spacing.md,
  },
  submitButton: {
    marginTop: spacing.md,
    borderRadius: 30,
  },
});
