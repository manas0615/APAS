import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { facultyService } from '../../services/facultyService';
import { StudentAttendanceRow } from '../../types/attendance';
import { ListItem } from '../../components/ListItem';

export const StudentAttendanceTableScreen = ({ route }: any) => {
  const { sessionId } = route.params;
  const [students, setStudents] = useState<StudentAttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudents = async () => {
      const data = await facultyService.getLiveSession(sessionId);
      setStudents(data.students);
      setLoading(false);
    };
    fetchStudents();
  }, [sessionId]);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" /></View>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Present Students</Text>
      <FlatList
        data={students}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ListItem 
            title={item.roll_number ? `Roll No ${item.roll_number} | ${item.student_name}` : item.student_name}
            subtitle={`PRN: ${item.prn} • Method: ${item.method}`}
            rightElement={
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text style={styles.time}>{new Date(item.marked_at).toLocaleTimeString()}</Text>
                {item.status && (
                  <View style={[styles.badge, 
                    item.status === 'ON_TIME' ? styles.badgeGreen : styles.badgeYellow
                  ]}>
                    <Text style={styles.badgeText}>{item.status.replace('_', ' ')}</Text>
                  </View>
                )}
              </View>
            }
          />
        )}
        ListEmptyComponent={<Text style={styles.empty}>No students present yet.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, marginTop: 40 },
  time: { fontSize: 12, color: '#888' },
  empty: { textAlign: 'center', color: '#888', marginTop: 20 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  badgeGreen: { backgroundColor: '#E5F9E7' },
  badgeYellow: { backgroundColor: '#FFF4E5' },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#333' },
});
