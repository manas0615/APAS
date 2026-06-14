import React from 'react';
import { View, Text, StyleSheet, ViewProps } from 'react-native';
import { AppCard } from '../ui/AppCard';
import { BLEPulseIndicator } from './BLEPulseIndicator';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

interface BroadcastStatusCardProps extends ViewProps {
  isBroadcasting: boolean;
  courseName: string;
  sessionTime?: string;
  attendeeCount: number;
}

export const BroadcastStatusCard: React.FC<BroadcastStatusCardProps> = ({
  isBroadcasting,
  courseName,
  sessionTime,
  attendeeCount,
  style,
  ...rest
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  return (
    <AppCard style={[styles.container, style]} elevation="md" {...rest}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.courseName} numberOfLines={1}>
            {courseName}
          </Text>
          {sessionTime && <Text style={styles.sessionTime}>{sessionTime}</Text>}
        </View>
        <BLEPulseIndicator active={isBroadcasting} size={48} />
      </View>
      
      <View style={styles.footer}>
        <View style={styles.statusContainer}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isBroadcasting ? colors.bleActive : colors.textTertiary },
            ]}
          />
          <Text
            style={[
              styles.statusText,
              { color: isBroadcasting ? colors.bleActive : colors.textSecondary },
            ]}
          >
            {isBroadcasting ? 'Broadcasting BLE Signal' : 'Broadcast Stopped'}
          </Text>
        </View>
        <View style={styles.countContainer}>
          <Text style={styles.countText}>
            <Text style={styles.countHighlight}>{attendeeCount}</Text> Present
          </Text>
        </View>
      </View>
    </AppCard>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    padding: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  titleContainer: {
    flex: 1,
    paddingRight: spacing.md,
  },
  courseName: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sessionTime: {
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: typography.sizes.bodySmall,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
  },
  countContainer: {},
  countText: {
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
  },
  countHighlight: {
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
});
