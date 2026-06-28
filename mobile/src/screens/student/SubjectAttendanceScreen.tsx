import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AppScreen } from '../../components/layout/AppScreen';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

export const SubjectAttendanceScreen = () => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  return (
    <AppScreen backgroundColor={colors.background}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Subject Attendance</Text>
        </View>
        <View style={styles.center}>
          <AppEmptyState
            title="Coming Soon"
            description="This feature is scheduled for Phase 5B."
          />
        </View>
      </View>
    </AppScreen>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  title: {
    fontSize: 28,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
});
