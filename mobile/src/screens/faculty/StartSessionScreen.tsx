import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Alert, ActivityIndicator, TouchableOpacity, Modal, FlatList } from 'react-native';
import { AppScreen, ScreenHeader, ScreenContent, BottomActionArea, CardStack, ResponsiveRow } from '../../components/layout';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { facultyService } from '../../services/facultyService';
import { metadataService } from '../../services/metadataService';
import { Department, ClassEntity } from '../../types/metadata';
import { Ionicons } from '@expo/vector-icons';

export const StartSessionScreen = ({ navigation }: any) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  const insets = useSafeAreaInsets();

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
      
      const assignedDeptIds = new Set(subRes.map((s: any) => s.department_id));
      const allowedDepts = deptRes.data.filter((d: any) => assignedDeptIds.has(d.id));
      
      setDepartments(allowedDepts);
      setMySubjects(subRes);

      if (allowedDepts.length === 1) {
        setSelectedDept(allowedDepts[0]);
      }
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
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity 
        style={[styles.dropdown, disabled && styles.dropdownDisabled]} 
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.8}
      >
        <Text style={value !== null ? styles.dropdownText : styles.placeholderText}>
          {value !== null ? value.toString() : `Select ${label.replace(' *', '')}`}
        </Text>
        <Ionicons name="chevron-down" size={20} color={disabled ? colors.textTertiary : colors.textSecondary} />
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
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <FlatList
          data={data}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.modalList}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.modalItem}
              onPress={() => onSelect(item)}
              activeOpacity={0.7}
            >
              <Text style={styles.modalItemText}>{renderLabel(item)}</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    </Modal>
  );

  if (loadingMeta) {
    return (
      <AppScreen backgroundColor={colors.background}>
        <View style={[styles.centerContent, { flex: 1 }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen backgroundColor={colors.background}>
      <ScreenHeader 
        title="Start Session" 
        subtitle="Configure and launch a new lecture"
        showBackButton
        onBackPress={() => navigation.goBack()}
      />
      <ScreenContent>
        <AppCard style={styles.formCard}>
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
        </AppCard>

        <AppCard style={styles.formCard}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Classroom</Text>
            <TextInput 
              style={styles.textInput} 
              placeholder="e.g. Room 302" 
              placeholderTextColor={colors.textTertiary}
              value={classroom} 
              onChangeText={setClassroom} 
            />
          </View>

          <ResponsiveRow gap="md">
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Type (LECTURE/LAB)</Text>
              <TextInput 
                style={styles.textInput} 
                value={lectureType} 
                onChangeText={setLectureType} 
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Duration (mins)</Text>
              <TextInput 
                style={styles.textInput} 
                keyboardType="numeric" 
                value={duration} 
                onChangeText={setDuration} 
              />
            </View>
          </ResponsiveRow>
        </AppCard>
      </ScreenContent>
      <BottomActionArea transparent>
        <CardStack gap="md">
          <AppButton 
            title="Start Session & Broadcast" 
            onPress={handleStartSession} 
            loading={submitting}
            size="lg"
            fullWidth
            style={styles.primaryButton}
          />
          <AppButton 
            title="Cancel" 
            variant="outline" 
            onPress={() => navigation.goBack()} 
            disabled={submitting} 
            size="lg"
            fullWidth
          />
        </CardStack>
      </BottomActionArea>

      {/* Modals */}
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
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: { 
    paddingHorizontal: spacing.xl, 
    paddingBottom: spacing['4xl'],
  },
  headerContainer: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  pageTitle: {
    fontSize: 28,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  pageSubtitle: {
    fontSize: 16,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
  formCard: {
    marginBottom: spacing.md,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  label: { 
    fontSize: 12, 
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textTertiary, 
    textTransform: 'uppercase',
    marginBottom: spacing.sm 
  },
  textInput: { 
    backgroundColor: colors.surface, 
    borderRadius: 12, 
    padding: spacing.md, 
    fontSize: 16,
    fontFamily: typography.fontFamily.medium,
    color: colors.textPrimary,
  },
  dropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface, 
    borderRadius: 12, 
    padding: spacing.md, 
  },
  dropdownDisabled: {
    opacity: 0.6,
  },
  dropdownText: { 
    fontSize: 16, 
    fontFamily: typography.fontFamily.medium,
    color: colors.textPrimary 
  },
  placeholderText: { 
    fontSize: 16, 
    fontFamily: typography.fontFamily.regular,
    color: colors.textTertiary 
  },

  actions: { 
    marginTop: spacing.md, 
    gap: spacing.sm 
  },
  primaryButton: {
    borderRadius: 30, // Pill
  },
  secondaryButton: {
    borderRadius: 30, // Pill
  },
  modalContainer: { 
    flex: 1, 
    backgroundColor: colors.background,
  },
  modalHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: { 
    fontSize: 20, 
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary 
  },
  closeButton: {
    padding: spacing.xs,
  },
  modalList: {
    paddingBottom: spacing['4xl'],
  },
  modalItem: { 
    padding: spacing.lg,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.background, 
    borderBottomWidth: 1, 
    borderBottomColor: colors.border,
  },
  modalItemText: { 
    fontSize: 16,
    fontFamily: typography.fontFamily.medium,
    color: colors.textPrimary,
  }
});
