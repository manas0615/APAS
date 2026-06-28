import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, ScreenHeader, ScreenSection, ResponsiveRow } from '../../components/layout';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { analyticsService, StudentAttendanceStats } from '../../services/analyticsService';
import { useAuthStore } from '../../store/authStore';

type SortOption = 'Name' | 'Attendance' | 'Present' | 'Absent';
type FilterOption = 'All' | 'Excellent' | 'Normal' | 'Warning' | 'Critical';

export const FacultyAnalyticsScreen = ({ navigation }: any) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const [studentStats, setStudentStats] = useState<StudentAttendanceStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('Attendance');
  const [sortDesc, setSortDesc] = useState(true);
  const [filterOption, setFilterOption] = useState<FilterOption>('All');

  const user = useAuthStore((state) => state.user);

  const fetchAnalytics = async () => {
    try {
      if (!user || !user.id) return;
      const studentsRes = await analyticsService.getFacultyStudentStats(user.id, 0, 500); // Fetch all for client side filter
      
      const mapped = studentsRes.data.map(st => {
        let risk_category: 'Excellent' | 'Normal' | 'Warning' | 'Critical' = 'Critical';
        if (st.attendance_percentage >= 90) risk_category = 'Excellent';
        else if (st.attendance_percentage >= 75) risk_category = 'Normal';
        else if (st.attendance_percentage >= 60) risk_category = 'Warning';
        
        return { ...st, risk_category };
      });
      setStudentStats(mapped);
    } catch (e) {
      console.error('Failed to fetch analytics', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAnalytics();
  };

  const getRiskBadgeProps = (risk: string) => {
    switch (risk) {
      case 'Excellent': return { label: 'Excellent', variant: 'success' as const };
      case 'Normal': return { label: 'Normal', variant: 'info' as const };
      case 'Warning': return { label: 'Warning', variant: 'warning' as const };
      case 'Critical': return { label: 'Critical', variant: 'error' as const };
      default: return { label: 'Unknown', variant: 'neutral' as const };
    }
  };

  const filteredAndSorted = useMemo(() => {
    let result = studentStats;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(st => st.full_name.toLowerCase().includes(q) || st.prn.toLowerCase().includes(q));
    }

    if (filterOption !== 'All') {
      result = result.filter(st => st.risk_category === filterOption);
    }

    result.sort((a, b) => {
      let valA, valB;
      switch (sortOption) {
        case 'Name': valA = a.full_name; valB = b.full_name; break;
        case 'Attendance': valA = a.attendance_percentage; valB = b.attendance_percentage; break;
        case 'Present': valA = a.present_sessions; valB = b.present_sessions; break;
        case 'Absent': valA = a.absent_sessions; valB = b.absent_sessions; break;
      }
      if (valA < valB) return sortDesc ? 1 : -1;
      if (valA > valB) return sortDesc ? -1 : 1;
      return 0;
    });

    return result;
  }, [studentStats, searchQuery, filterOption, sortOption, sortDesc]);

  const atRiskStudents = useMemo(() => studentStats.filter(st => st.risk_category === 'Warning' || st.risk_category === 'Critical'), [studentStats]);

  const renderStudentRow = ({ item }: { item: StudentAttendanceStats }) => {
    const badge = getRiskBadgeProps(item.risk_category || 'Normal');
    
    return (
      <TouchableOpacity onPress={() => navigation.navigate('StudentAttendanceDetails', { studentId: item.student_id, studentName: item.full_name })}>
        <AppCard style={styles.studentCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.studentName}>{item.full_name}</Text>
              <Text style={styles.studentPrn}>{item.prn}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.percentageText, item.attendance_percentage < 75 && styles.atRiskText]}>
                {item.attendance_percentage}%
              </Text>
              <AppBadge label={badge.label} variant={badge.variant} style={{ marginTop: 4 }} />
            </View>
          </View>
          
          <ResponsiveRow style={styles.cardMetrics}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Present</Text>
              <Text style={[styles.metricValue, { color: colors.success }]}>{item.present_sessions}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Absent</Text>
              <Text style={[styles.metricValue, { color: colors.error }]}>{item.absent_sessions}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Expected</Text>
              <Text style={styles.metricValue}>{item.expected_sessions}</Text>
            </View>
          </ResponsiveRow>
        </AppCard>
      </TouchableOpacity>
    );
  };

  const renderFilterChips = () => {
    const options: FilterOption[] = ['All', 'Excellent', 'Normal', 'Warning', 'Critical'];
    return (
      <View style={styles.chipsContainer}>
        {options.map(opt => (
          <TouchableOpacity 
            key={opt} 
            style={[styles.chip, filterOption === opt && { backgroundColor: colors.primary }]}
            onPress={() => setFilterOption(opt)}
          >
            <Text style={[styles.chipText, filterOption === opt && { color: '#FFF' }]}>{opt}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderSortOptions = () => {
    const options: SortOption[] = ['Attendance', 'Name', 'Present', 'Absent'];
    return (
      <View style={styles.sortContainer}>
        <Text style={styles.sortLabel}>Sort by:</Text>
        {options.map(opt => (
          <TouchableOpacity 
            key={opt} 
            style={styles.sortBtn}
            onPress={() => {
              if (sortOption === opt) setSortDesc(!sortDesc);
              else { setSortOption(opt); setSortDesc(true); }
            }}
          >
            <Text style={[styles.sortBtnText, sortOption === opt && { color: colors.primary, fontFamily: typography.fontFamily.bold }]}>
              {opt} {sortOption === opt ? (sortDesc ? '↓' : '↑') : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const listHeader = useMemo(() => (
    <View>
      {atRiskStudents.length > 0 && (
        <View style={styles.atRiskContainer}>
          <Text style={styles.sectionTitle}>Students Requiring Attention ({atRiskStudents.length})</Text>
          <View style={styles.atRiskList}>
            {atRiskStudents.slice(0, 3).map(st => (
              <TouchableOpacity key={st.student_id} onPress={() => navigation.navigate('StudentAttendanceDetails', { studentId: st.student_id, studentName: st.full_name })}>
                <View style={styles.atRiskRow}>
                  <Text style={styles.atRiskName}>{st.full_name}</Text>
                  <Text style={styles.atRiskPerc}>{st.attendance_percentage}%</Text>
                </View>
              </TouchableOpacity>
            ))}
            {atRiskStudents.length > 3 && (
              <TouchableOpacity onPress={() => setFilterOption('Critical')}>
                <Text style={styles.viewAllAtRisk}>View all {atRiskStudents.length} at-risk students</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>All Student Insights</Text>
      
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by PRN or Name..."
          placeholderTextColor={colors.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {renderFilterChips()}
      {renderSortOptions()}
    </View>
  ), [searchQuery, filterOption, sortOption, sortDesc, atRiskStudents, colors, styles]);

  return (
    <AppScreen backgroundColor={colors.background}>
      <ScreenHeader 
        title="Analytics" 
        subtitle="Student attendance insights"
        showBackButton
        onBackPress={() => navigation.goBack()}
      />
      <FlatList
        data={filteredAndSorted}
        keyExtractor={(item) => item.student_id}
        renderItem={renderStudentRow}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.emptyText}>No students match your criteria.</Text>
          ) : null
        }
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
      />
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  listContainer: { padding: spacing.xl, paddingBottom: spacing['4xl'] },
  sectionTitle: { fontSize: 28, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginBottom: spacing.xl, marginTop: spacing.xl },
  atRiskContainer: { 
    backgroundColor: colors.background, 
    padding: spacing.xl, 
    borderRadius: 24, 
    marginBottom: spacing.xl, 
    shadowColor: colors.error,
    shadowOpacity: 0.1,
  },
  atRiskList: { gap: spacing.sm },
  atRiskRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, padding: spacing.md, borderRadius: 12 },
  atRiskName: { fontSize: 16, fontFamily: typography.fontFamily.semiBold, color: colors.textPrimary },
  atRiskPerc: { fontSize: 16, fontFamily: typography.fontFamily.bold, color: colors.error },
  viewAllAtRisk: { fontSize: 14, color: colors.primary, textAlign: 'center', marginTop: spacing.md, fontFamily: typography.fontFamily.bold },
  searchContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: colors.surface, 
    borderRadius: 30, 
    paddingHorizontal: spacing.lg, 
    height: 56, 
    marginBottom: spacing.xl,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4
  },
  searchIcon: { marginRight: spacing.sm },
  searchInput: { flex: 1, color: colors.textPrimary, fontSize: 16, fontFamily: typography.fontFamily.medium },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  chip: { 
    paddingHorizontal: spacing.lg, 
    paddingVertical: spacing.sm, 
    borderRadius: 30, 
    backgroundColor: colors.surface,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2 
  },
  chipText: { fontSize: 14, color: colors.textSecondary, fontFamily: typography.fontFamily.semiBold },
  sortContainer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.xl, paddingBottom: spacing.md },
  sortLabel: { fontSize: 14, color: colors.textTertiary, fontFamily: typography.fontFamily.medium },
  sortBtn: { paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
  sortBtnText: { fontSize: 14, color: colors.textSecondary, fontFamily: typography.fontFamily.semiBold },
  studentCard: { 
    marginBottom: spacing.xl,
    padding: spacing.xl, 
    borderRadius: 24, 
    backgroundColor: colors.background, 
    shadowColor: colors.textPrimary, 
    shadowOffset: { width: 0, height: 8 }, 
    shadowOpacity: 0.08, 
    shadowRadius: 24,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.lg },
  studentName: { fontSize: 20, fontFamily: typography.fontFamily.bold, color: colors.textPrimary, marginBottom: spacing.xs },
  studentPrn: { fontSize: 14, fontFamily: typography.fontFamily.medium, color: colors.textSecondary, marginTop: 4 },
  percentageText: { fontSize: 24, fontFamily: typography.fontFamily.bold, color: colors.success },
  atRiskText: { color: colors.error },
  cardMetrics: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.surface, padding: spacing.lg, borderRadius: 16, marginTop: spacing.md },
  metric: { alignItems: 'center' },
  metricLabel: { fontSize: 12, fontFamily: typography.fontFamily.semiBold, color: colors.textTertiary, marginBottom: 4, textTransform: 'uppercase' },
  metricValue: { fontSize: 18, fontFamily: typography.fontFamily.bold, color: colors.textPrimary },
  emptyText: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.xl, fontSize: 16, fontFamily: typography.fontFamily.medium },
});
