import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { studentService } from '../../services/studentService';
import { SubjectAttendance } from '../../types/attendance';
import { ListItem } from '../../components/ListItem';

export const SubjectAttendanceScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Subject-wise Attendance</Text>
      <View style={styles.center}>
        <Text style={styles.empty}>This feature is coming soon in Phase 5B.</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, marginTop: 40 },
  percent: { fontSize: 16, fontWeight: 'bold' },
  success: { color: '#34C759' },
  danger: { color: '#FF3B30' },
  empty: { textAlign: 'center', color: '#888', marginTop: 20 },
});
