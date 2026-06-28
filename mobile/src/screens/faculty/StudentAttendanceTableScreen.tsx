import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { facultyService } from '../../services/facultyService';
import { StudentAttendanceRow } from '../../types/attendance';
import { AppScreen } from '../../components/layout/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

export const StudentAttendanceTableScreen = ({ route }: any) => {
  const { sessionId } = route.params;
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [students, setStudents] = useState<StudentAttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const data = await facultyService.getLiveSession(sessionId);
        setStudents(data.students);
      } catch (e) {
        console.error('Failed to fetch students', e);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, [sessionId]);

  const renderItem = ({ item }: { item: StudentAttendanceRow }) => (
    <AppCard style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.nameContainer}>
          <Text style={styles.name}>
            {item.roll_number ? `Roll No ${item.roll_number} | ` : ''}{item.student_name}
          </Text>
          <Text style={styles.prn}>PRN: {item.prn}</Text>
        </View>
        <AppBadge 
          label={item.status ? item.status.replace('_', ' ') : 'UNKNOWN'} 
          variant={item.status === 'ON_TIME' ? 'success' : 'warning'} 
        />
      </View>
      <View style={styles.cardDetails}>
        <Text style={styles.detailText}>Marked At: {new Date(item.marked_at).toLocaleTimeString()}</Text>
        <Text style={styles.detailText}>Method: {item.method}</Text>
      </View>
    </AppCard>
  );

  return (
    <AppScreen backgroundColor={colors.background}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={students}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.title}>Present Students</Text>
          }
          ListEmptyComponent={<Text style={styles.empty}>No students present yet.</Text>}
        />
      )}
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: spacing.xl, paddingBottom: spacing['4xl'] },
  title: { 
    fontSize: 28, 
    fontFamily: typography.fontFamily.bold, 
    fontWeight: typography.weights.bold as any, 
    color: colors.textPrimary, 
    marginBottom: spacing['2xl'] 
  },
  card: { 
    padding: spacing.xl,
    backgroundColor: colors.background,
    marginBottom: spacing.xl,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  nameContainer: { flex: 1, marginRight: spacing.sm },
  name: { fontSize: 20, fontFamily: typography.fontFamily.bold, fontWeight: typography.weights.bold as any, color: colors.textPrimary, marginBottom: spacing.md },
  prn: { fontSize: 14, fontFamily: typography.fontFamily.medium, fontWeight: typography.weights.medium as any, color: colors.textSecondary },
  cardDetails: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  detailText: { fontSize: 14, fontFamily: typography.fontFamily.medium, fontWeight: typography.weights.medium as any, color: colors.textTertiary },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing['4xl'], fontFamily: typography.fontFamily.medium, fontSize: 16 }
});
