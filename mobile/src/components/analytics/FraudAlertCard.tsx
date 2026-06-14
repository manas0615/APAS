import React from 'react';
import { View, Text, StyleSheet, ViewProps } from 'react-native';
import { AppCard } from '../ui/AppCard';
import { AppButton } from '../ui/AppButton';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

interface FraudAlertCardProps extends ViewProps {
  studentName: string;
  reason: string;
  time: string;
  onDismiss?: () => void;
  onInvestigate?: () => void;
}

export const FraudAlertCard: React.FC<FraudAlertCardProps> = ({
  studentName,
  reason,
  time,
  onDismiss,
  onInvestigate,
  style,
  ...rest
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  return (
    <AppCard style={[styles.container, style]} elevation="md" {...rest}>
      <View style={styles.indicator} />
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Potential Fraud Detected</Text>
          <Text style={styles.time}>{time}</Text>
        </View>
        <Text style={styles.studentName}>{studentName}</Text>
        <Text style={styles.reason}>{reason}</Text>
        
        <View style={styles.actions}>
          {onDismiss && (
            <AppButton
              title="Dismiss"
              variant="text"
              size="sm"
              onPress={onDismiss}
              style={styles.actionButton}
            />
          )}
          {onInvestigate && (
            <AppButton
              title="Investigate"
              variant="outline"
              size="sm"
              onPress={onInvestigate}
              style={styles.actionButton}
            />
          )}
        </View>
      </View>
    </AppCard>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 0,
    overflow: 'hidden',
    borderColor: colors.errorLight,
    borderWidth: 1,
  },
  indicator: {
    width: 4,
    backgroundColor: colors.error,
  },
  content: {
    flex: 1,
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.error,
  },
  time: {
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
  },
  studentName: {
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  reason: {
    fontSize: typography.sizes.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  actionButton: {
    minWidth: 80,
  },
});
