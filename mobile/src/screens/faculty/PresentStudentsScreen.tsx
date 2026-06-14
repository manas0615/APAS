import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { facultyService } from '../../services/facultyService';
import { StudentAttendanceRow } from '../../types/attendance';
import { AppScreen } from '../../components/ui/AppScreen';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

export const PresentStudentsScreen = ({ route, navigation }: any) => {
  const { sessionId } = route.params;
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [students, setStudents] = useState<StudentAttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const data = await facultyService.getLiveSession(sessionId);
        setStudents(data.students || []);
      } catch (e) {
        console.error('Failed to fetch present students', e);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, [sessionId]);

  const navToDetails = (studentId: string, studentName: string, rollNumber?: string | null) => {
    navigation.navigate('StudentAttendanceDetails', { studentId, studentName, rollNumber });
  };

  const renderItem = ({ item }: { item: StudentAttendanceRow }) => (
    <TouchableOpacity onPress={() => navToDetails(item.id, item.student_name, item.roll_number)}>
      <AppCard style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.name}>
              {item.roll_number ? `Roll No ${item.roll_number} | ` : ''}{item.student_name}
            </Text>
            <Text style={styles.prn}>{item.prn}</Text>
          </View>
          <AppBadge 
            label={item.status} 
            variant={item.status === 'ON_TIME' ? 'success' : 'warning'} 
          />
        </View>
        <View style={styles.cardDetails}>
          <Text style={styles.detailText}>Marked At: {new Date(item.marked_at).toLocaleTimeString()}</Text>
          <Text style={styles.detailText}>Method: {item.method}</Text>
        </View>
        
        <View style={styles.futureFields}>
          <Text style={styles.futureText}>
            Classroom: {item.classroom || 'N/A'}
          </Text>
        </View>
      </AppCard>
    </TouchableOpacity>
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
          ListEmptyComponent={<Text style={styles.empty}>No students marked present.</Text>}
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
  list: { padding: spacing.md, paddingBottom: spacing['4xl'] },
  card: { marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.xs },
  name: { fontSize: typography.sizes.bodyLarge, fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary },
  prn: { fontSize: typography.sizes.caption, color: colors.textSecondary },
  cardDetails: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  detailText: { fontSize: typography.sizes.caption, color: colors.textTertiary },
  futureFields: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.xs, marginTop: spacing.xs },
  futureText: { fontSize: typography.sizes.bodySmall, color: colors.textTertiary, fontStyle: 'italic' },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.xl }
});
