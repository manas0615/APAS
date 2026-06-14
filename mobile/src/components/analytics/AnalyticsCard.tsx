import React from 'react';
import { View, Text, StyleSheet, ViewProps } from 'react-native';
import { AppCard } from '../ui/AppCard';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

interface AnalyticsCardProps extends ViewProps {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export const AnalyticsCard: React.FC<AnalyticsCardProps> = ({
  title,
  action,
  children,
  style,
  ...rest
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  return (
    <AppCard style={[styles.container, style]} {...rest}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {action && <View>{action}</View>}
      </View>
      <View style={styles.content}>{children}</View>
    </AppCard>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
  },
  content: {
    minHeight: 150, // Ensures chart area doesn't collapse
  },
});
