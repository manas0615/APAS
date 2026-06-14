import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Alert, ActivityIndicator, TouchableOpacity, Modal, FlatList } from 'react-native';
import { Button } from '../../components/Button';
import { facultyService } from '../../services/facultyService';
import { metadataService } from '../../services/metadataService';
import { Department, ClassEntity } from '../../types/metadata';
import { SafeAreaView } from 'react-native-safe-area-context';

export const StartSessionScreen = ({ navigation }: any) => {
  const [selectedSubject, setSelectedSubject] = useState<any>(null);
  const [classroom, setClassroom] = useState('');
  const [lectureType, setLectureType] = useState('LECTURE');
  const [duration, setDuration] = useState('60');
  
  const [departments, setDepartments] = useState<Department[]>([]);
  const [classes, setClasses] = useState<ClassEntity[]>([]);
  
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<number | null>(null);
  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);
  
  const [mySubjects, setMySubjects] = useState<any[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [showDeptModal, setShowDeptModal] = useState(false);
  const [showYearModal, setShowYearModal] = useState(false);
  const [showSemesterModal, setShowSemesterModal] = useState(false);
  const [showDivisionModal, setShowDivisionModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    if (selectedDept) {
      fetchClasses(selectedDept.id);
      setSelectedYear(null);
      setSelectedSemester(null);
      setSelectedDivision(null);
    }
  }, [selectedDept]);

  useEffect(() => {
    if (selectedYear) {
      setSelectedSemester(null);
      setSelectedDivision(null);
    }
  }, [selectedYear]);

  useEffect(() => {
    if (selectedSemester) {
      setSelectedDivision(null);
    }
  }, [selectedSemester]);

  const fetchMetadata = async () => {
    try {
      const [deptRes, subRes] = await Promise.all([
        metadataService.getDepartments(),
        facultyService.getMySubjects()
      ]);
      setDepartments(deptRes.data);
      setMySubjects(subRes);
    } catch (e) {
      Alert.alert('Error', 'Failed to load initial metadata');
    } finally {
      setLoadingMeta(false);
    }
  };

  const fetchClasses = async (deptId: string) => {
    try {
      const res = await metadataService.getClasses(deptId);
      setClasses(res.data);
    } catch (e) {
      Alert.alert('Error', 'Failed to load classes');
    }
  };

  const uniqueYears = useMemo(() => {
    return Array.from(new Set(classes.map(c => c.academic_year))).sort();
  }, [classes]);

  const uniqueSemesters = useMemo(() => {
    if (!selectedYear) return [];
    return Array.from(new Set(classes.filter(c => c.academic_year === selectedYear).map(c => c.semester))).sort();
  }, [classes, selectedYear]);

  const uniqueDivisions = useMemo(() => {
    if (!selectedYear || !selectedSemester) return [];
    return Array.from(new Set(classes.filter(c => c.academic_year === selectedYear && c.semester === selectedSemester).map(c => c.division))).sort();
  }, [classes, selectedYear, selectedSemester]);

  const handleStartSession = async () => {
    if (!selectedSubject) {
      Alert.alert('Validation Error', 'Subject is required');
      return;
    }
    if (!selectedDept || !selectedYear || !selectedSemester || !selectedDivision) {
      Alert.alert('Validation Error', 'Department, Academic Year, Semester, and Division are required');
      return;
    }

    const matchedClass = classes.find(c => 
      c.academic_year === selectedYear && 
      c.semester === selectedSemester && 
      c.division === selectedDivision
    );

    if (!matchedClass) {
      Alert.alert('Validation Error', 'Could not resolve selected class mapping');
      return;
    }

    setSubmitting(true);
    try {
      const response = await facultyService.startSession({
        subject_name: selectedSubject.subject_name,
        subject_id: selectedSubject.id,
        department_id: selectedDept.id,
        class_id: matchedClass.id,
        classroom,
        semester: selectedSemester,
        division: selectedDivision,
        lecture_type: lectureType,
        duration_minutes: parseInt(duration, 10) || 60,
        allowed_methods: 'BLE,QR'
      });

      navigation.replace('LiveSessionDetails', { sessionId: response.id });
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to start session');
      setSubmitting(false);
    }
  };

  const renderDropdown = (label: string, value: string | number | null, onPress: () => void, disabled: boolean = false) => (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity 
        style={[styles.dropdown, disabled && styles.dropdownDisabled]} 
        onPress={onPress}
        disabled={disabled}
      >
        <Text style={value ? styles.dropdownText : styles.placeholderText}>
          {value !== null ? value.toString() : `Select ${label.replace(' *', '')}`}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderModal = (
    visible: boolean, 
    title: string, 
    data: any[], 
    onClose: () => void, 
    onSelect: (item: any) => void, 
    keyExtractor: (item: any) => string, 
    renderLabel: (item: any) => string
  ) => (
    <Modal visible={visible} animationType="slide">
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.closeText}>Close</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={data}
          keyExtractor={keyExtractor}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.modalItem}
              onPress={() => onSelect(item)}
            >
              <Text style={styles.modalItemText}>{renderLabel(item)}</Text>
            </TouchableOpacity>
          )}
        />
      </SafeAreaView>
    </Modal>
  );

  if (loadingMeta) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#007AFF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Start New Session</Text>

        {renderDropdown(
          'Department *',
          selectedDept ? selectedDept.name : null,
          () => setShowDeptModal(true)
        )}

        {renderDropdown(
          'Academic Year *',
          selectedYear,
          () => setShowYearModal(true),
          !selectedDept
        )}

        {renderDropdown(
          'Semester *',
          selectedSemester ? `Semester ${selectedSemester}` : null,
          () => setShowSemesterModal(true),
          !selectedYear
        )}

        {renderDropdown(
          'Division *',
          selectedDivision,
          () => setShowDivisionModal(true),
          !selectedSemester
        )}

        {renderDropdown(
          'Subject *',
          selectedSubject ? selectedSubject.subject_name : null,
          () => setShowSubjectModal(true)
        )}

        <Text style={styles.label}>Classroom</Text>
        <TextInput 
          style={styles.input} 
          placeholder="e.g. Room 302" 
          value={classroom} 
          onChangeText={setClassroom} 
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <Text style={styles.label}>Type (LECTURE/LAB)</Text>
            <TextInput 
              style={styles.input} 
              value={lectureType} 
              onChangeText={setLectureType} 
            />
          </View>
          <View style={styles.half}>
            <Text style={styles.label}>Duration (mins)</Text>
            <TextInput 
              style={styles.input} 
              keyboardType="numeric" 
              value={duration} 
              onChangeText={setDuration} 
            />
          </View>
        </View>

        <View style={styles.actions}>
          {submitting ? (
            <ActivityIndicator size="large" color="#007AFF" />
          ) : (
            <Button title="Start Session & Broadcast" onPress={handleStartSession} />
          )}
          <Button 
            title="Cancel" 
            variant="secondary" 
            onPress={() => navigation.goBack()} 
            disabled={submitting} 
          />
        </View>
      </ScrollView>

      {renderModal(
        showDeptModal, 
        'Select Department', 
        departments, 
        () => setShowDeptModal(false),
        (item) => { setSelectedDept(item); setShowDeptModal(false); },
        (item) => item.id,
        (item) => item.name
      )}

      {renderModal(
        showYearModal, 
        'Select Academic Year', 
        uniqueYears, 
        () => setShowYearModal(false),
        (item) => { setSelectedYear(item); setShowYearModal(false); },
        (item) => item,
        (item) => item
      )}

      {renderModal(
        showSemesterModal, 
        'Select Semester', 
        uniqueSemesters, 
        () => setShowSemesterModal(false),
        (item) => { setSelectedSemester(item); setShowSemesterModal(false); },
        (item) => item.toString(),
        (item) => `Semester ${item}`
      )}

      {renderModal(
        showDivisionModal, 
        'Select Division', 
        uniqueDivisions, 
        () => setShowDivisionModal(false),
        (item) => { setSelectedDivision(item); setShowDivisionModal(false); },
        (item) => item,
        (item) => item === 'None' ? 'None (No Division)' : `Division ${item}`
      )}

      {renderModal(
        showSubjectModal, 
        'Select Subject', 
        mySubjects, 
        () => setShowSubjectModal(false),
        (item) => { setSelectedSubject(item); setShowSubjectModal(false); },
        (item) => item.id,
        (item) => item.subject_name
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F2F2F7' },
  container: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 24, marginTop: 10 },
  label: { fontSize: 14, fontWeight: '600', color: '#666', marginBottom: 8 },
  input: { 
    backgroundColor: '#FFF', 
    borderWidth: 1, 
    borderColor: '#E5E5EA', 
    borderRadius: 8, 
    padding: 12, 
    fontSize: 16,
    marginBottom: 16
  },
  dropdown: {
    backgroundColor: '#FFF', 
    borderWidth: 1, 
    borderColor: '#E5E5EA', 
    borderRadius: 8, 
    padding: 12, 
    justifyContent: 'center'
  },
  dropdownDisabled: {
    backgroundColor: '#EFEFEF',
  },
  dropdownText: { fontSize: 16, color: '#000' },
  placeholderText: { fontSize: 16, color: '#999' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  half: { width: '48%' },
  actions: { marginTop: 24, gap: 12 },
  modalContainer: { flex: 1, backgroundColor: '#F2F2F7' },
  modalHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: 16, 
    backgroundColor: '#FFF', 
    borderBottomWidth: 1, 
    borderBottomColor: '#E5E5EA' 
  },
  modalTitle: { fontSize: 18, fontWeight: '600' },
  closeText: { fontSize: 16, color: '#007AFF' },
  modalItem: { 
    padding: 16, 
    backgroundColor: '#FFF', 
    borderBottomWidth: 1, 
    borderBottomColor: '#E5E5EA' 
  },
  modalItemText: { fontSize: 16 }
});
