import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useTheme, typography } from '../../theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export const ProfileScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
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
        onPress: () => {
          logout();
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textSecondary }}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.header}>
            <MaterialCommunityIcons name="account-circle" size={64} color={colors.primary} />
            <Text style={[styles.name, { color: colors.textPrimary }]}>{profile?.full_name}</Text>
            <Text style={[styles.role, { color: colors.textSecondary }]}>{profile?.role}</Text>
            <Text style={[styles.identifier, { color: colors.textSecondary }]}>{profile?.identifier}</Text>
          </View>

          <View style={styles.detailsContainer}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Contact Information</Text>
            {isEditing ? (
              <>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
                <TextInput
                  style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
                <Text style={[styles.label, { color: colors.textSecondary }]}>Phone Number</Text>
                <TextInput
                  style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
                <TouchableOpacity style={[styles.button, { backgroundColor: colors.primary }]} onPress={handleSave}>
                  <Text style={styles.buttonText}>Save Changes</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.button, { backgroundColor: 'transparent', borderColor: colors.border, borderWidth: 1 }]} onPress={() => setIsEditing(false)}>
                  <Text style={[styles.buttonText, { color: colors.textPrimary }]}>Cancel</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.detailRow}>
                  <MaterialCommunityIcons name="email" size={20} color={colors.textSecondary} />
                  <Text style={[styles.detailText, { color: colors.textPrimary }]}>{profile?.email || 'Not set'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <MaterialCommunityIcons name="phone" size={20} color={colors.textSecondary} />
                  <Text style={[styles.detailText, { color: colors.textPrimary }]}>{profile?.phone_number || 'Not set'}</Text>
                </View>
                <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.surface }]} onPress={() => setIsEditing(true)}>
                  <MaterialCommunityIcons name="pencil" size={20} color={colors.primary} />
                  <Text style={[styles.actionText, { color: colors.primary }]}>Edit Profile</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={[styles.menuItem, { backgroundColor: colors.surface, borderColor: colors.border }]} 
            onPress={() => navigation.navigate('ChangePassword')}
          >
            <MaterialCommunityIcons name="lock-reset" size={24} color={colors.textPrimary} />
            <Text style={[styles.menuText, { color: colors.textPrimary }]}>Change Password</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.menuItem, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: 16 }]} 
            onPress={handleLogout}
          >
            <MaterialCommunityIcons name="logout" size={24} color={colors.error} />
            <Text style={[styles.menuText, { color: colors.error }]}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 16 },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 20,
    marginBottom: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  name: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 24,
    marginTop: 12,
  },
  role: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 16,
    textTransform: 'capitalize',
    marginTop: 4,
  },
  identifier: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 14,
    marginTop: 2,
  },
  detailsContainer: {
    marginTop: 8,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 18,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 16,
    marginLeft: 12,
  },
  label: {
    fontFamily: typography.fontFamily.medium,
    fontSize: 14,
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontFamily: typography.fontFamily.medium,
    fontSize: 16,
    marginBottom: 8,
  },
  button: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontFamily: typography.fontFamily.semibold,
    fontSize: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    marginTop: 12,
  },
  actionText: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: 16,
    marginLeft: 8,
  },
  actionsContainer: {
    marginTop: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  menuText: {
    flex: 1,
    fontFamily: typography.fontFamily.medium,
    fontSize: 16,
    marginLeft: 12,
  },
});
