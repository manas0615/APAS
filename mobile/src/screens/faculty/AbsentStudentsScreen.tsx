import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { facultyService } from '../../services/facultyService';
import { AbsentStudentOut } from '../../types/attendance';
import { AppScreen } from '../../components/layout/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

export const AbsentStudentsScreen = ({ route, navigation }: any) => {
  const { sessionId } = route.params;
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [students, setStudents] = useState<AbsentStudentOut[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const data = await facultyService.getAbsentStudents(sessionId);
        setStudents(data || []);
      } catch (e) {
        console.error('Failed to fetch absent students', e);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, [sessionId]);

  const navToDetails = (studentId: string, studentName: string, rollNumber?: string | null) => {
    navigation.navigate('StudentAttendanceDetails', { studentId, studentName, rollNumber });
  };

  const getRiskBadgeProps = (perc: number) => {
    if (perc >= 90) return { label: 'Excellent', variant: 'success' as const };
    if (perc >= 75) return { label: 'Normal', variant: 'info' as const };
    if (perc >= 60) return { label: 'Warning', variant: 'warning' as const };
    return { label: 'Critical', variant: 'error' as const };
  };

  const renderItem = ({ item }: { item: AbsentStudentOut }) => {
    const badge = getRiskBadgeProps(item.overall_attendance_percentage);
    return (
      <TouchableOpacity onPress={() => navToDetails(item.student_id, item.student_name, item.roll_number)}>
        <AppCard style={styles.card}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.name}>
                {item.roll_number ? `Roll No ${item.roll_number} | ` : ''}{item.student_name}
              </Text>
              <Text style={styles.prn}>{item.prn}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.percText, item.overall_attendance_percentage < 75 && { color: colors.error }]}>
                {item.overall_attendance_percentage.toFixed(1)}%
              </Text>
              <AppBadge label={badge.label} variant={badge.variant} style={{ marginTop: 2 }} />
            </View>
          </View>
          
          <View style={styles.cardDetails}>
            <Text style={styles.detailText}>
              Last Attended: {item.last_attendance_date ? new Date(item.last_attendance_date).toLocaleDateString() : 'Never'}
            </Text>
          </View>
        </AppCard>
      </TouchableOpacity>
    );
  };

  return (
    <AppScreen backgroundColor={colors.background}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={students}
          keyExtractor={(item) => item.student_id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>All students were present or class data unavailable.</Text>}
          initialNumToRender={15}
          maxToRenderPerBatch={15}
          windowSize={5}
        />
      )}
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: spacing.xl, paddingBottom: spacing['4xl'] },
  card: { 
    padding: spacing.xl,
    backgroundColor: colors.background,
    marginBottom: spacing.xl,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  name: { fontSize: 20, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.textPrimary, marginBottom: spacing.md },
  prn: { fontSize: 14, fontFamily: typography.fontFamily.medium, fontWeight: typography.weights.medium as any, color: colors.textSecondary },
  percText: { fontSize: 24, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.success },
  cardDetails: { marginTop: spacing.xs, paddingTop: spacing.xs },
  detailText: { fontSize: 14, fontFamily: typography.fontFamily.medium, fontWeight: typography.weights.medium as any, color: colors.textTertiary },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing['4xl'], fontFamily: typography.fontFamily.medium, fontSize: 16 }
});
