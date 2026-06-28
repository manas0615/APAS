import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, ScreenContent, ScreenSection } from '../../components/layout';
import { AppButton } from '../../components/ui/AppButton';
import { AppInput } from '../../components/ui/AppInput';
import { AppCard } from '../../components/ui/AppCard';

export const ProfileScreen = ({ navigation }: any) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const logout = useAuthStore((state) => state.logout);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await authService.getMe();
      setProfile(data.data);
      setEmail(data.data.email || '');
      setPhone(data.data.phone_number || '');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSave = async () => {
    try {
      await authService.updateMe({ email, phone_number: phone });
      Alert.alert('Success', 'Profile updated successfully');
      setIsEditing(false);
      fetchProfile();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to update profile');
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);
  };

  if (loading) {
    return (
      <AppScreen backgroundColor={colors.background}>
        <View style={styles.center}>
          <Text style={{ color: colors.textSecondary, fontFamily: typography.fontFamily.medium }}>Loading profile...</Text>
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen backgroundColor={colors.background} padded>
      <View style={styles.container}>
        <View style={styles.content}>
          <ScreenContent>
            <View style={styles.header}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarInitials}>
                  {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : 'U'}
                </Text>
              </View>
              <Text style={styles.name}>{profile?.full_name}</Text>
              <View style={styles.badgeContainer}>
                <Text style={styles.role}>{profile?.role}</Text>
              </View>
              <Text style={styles.identifier}>{profile?.identifier}</Text>
            </View>

            <ScreenSection title="CONTACT INFORMATION">
              <AppCard style={styles.card}>
              {isEditing ? (
                <View style={styles.editForm}>
                  <AppInput
                    label="EMAIL ADDRESS"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                  <AppInput
                    label="PHONE NUMBER"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                  />
                  <AppButton 
                    title="Save Changes" 
                    variant="primary" 
                    size="lg"
                    onPress={handleSave} 
                    style={styles.pillButton}
                  />
                  <AppButton 
                    title="Cancel" 
                    variant="outline" 
                    size="lg"
                    onPress={() => setIsEditing(false)} 
                    style={[styles.pillButton, { marginTop: spacing.sm }]}
                  />
                </View>
              ) : (
                <>
                  <View style={styles.detailRow}>
                    <View style={styles.detailIconContainer}>
                      <Ionicons name="mail" size={20} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailLabel}>Email Address</Text>
                      <Text style={styles.detailText} numberOfLines={1} adjustsFontSizeToFit>{profile?.email || 'Not set'}</Text>
                    </View>
                  </View>
                  <View style={styles.detailRow}>
                    <View style={styles.detailIconContainer}>
                      <Ionicons name="call" size={20} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailLabel}>Phone Number</Text>
                      <Text style={styles.detailText} numberOfLines={1} adjustsFontSizeToFit>{profile?.phone_number || 'Not set'}</Text>
                    </View>
                  </View>
                  <AppButton 
                    title="Edit Profile" 
                    variant="outline"
                    size="lg"
                    leftIcon={<Ionicons name="pencil" size={20} color={colors.primary} />}
                    onPress={() => setIsEditing(true)} 
                    style={styles.pillButton}
                  />
                </>
              )}
              </AppCard>
            </ScreenSection>

            <View style={styles.actionsContainer}>
              <TouchableOpacity 
                style={styles.menuItem} 
                onPress={() => navigation.navigate('ChangePassword')}
                activeOpacity={0.8}
              >
                <View style={styles.menuItemLeft}>
                  <View style={[styles.menuIconContainer, { backgroundColor: colors.surface }]}>
                    <Ionicons name="lock-closed" size={20} color={colors.primary} />
                  </View>
                  <Text style={styles.menuText}>Change Password</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.menuItem, { marginTop: spacing.lg }]} 
                onPress={handleLogout}
                activeOpacity={0.8}
              >
                <View style={styles.menuItemLeft}>
                  <View style={[styles.menuIconContainer, { backgroundColor: colors.error + '20' }]}>
                    <Ionicons name="log-out" size={20} color={colors.error} />
                  </View>
                  <Text style={[styles.menuText, { color: colors.error }]}>Sign Out</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.error} />
              </TouchableOpacity>
            </View>
          </ScreenContent>
        </View>
      </View>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    alignItems: 'center',
    marginBottom: spacing['2xl'],
    marginTop: spacing.xl,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  avatarInitials: {
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    fontSize: 32,
    color: colors.background,
  },
  name: {
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    fontSize: 24,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  badgeContainer: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.xs,
  },
  role: {
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    fontSize: 12,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  identifier: {
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    fontSize: typography.sizes.body,
    color: colors.textTertiary,
  },
  card: {
    padding: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.background,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    fontSize: 12,
    color: colors.textTertiary,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: spacing.md,
  },
  editForm: {
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  pillButton: {
    marginTop: spacing.xl,
    borderRadius: 30,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  detailIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  detailLabel: {
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    fontSize: 12,
    color: colors.textTertiary,
    marginBottom: 2,
  },
  detailText: {
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  actionsContainer: {
    marginBottom: spacing.xl,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    fontSize: 16,
    color: colors.textPrimary,
    marginLeft: spacing.md,
  },
});
