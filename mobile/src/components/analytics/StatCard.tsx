import React from 'react';
import { View, Text, StyleSheet, ViewProps } from 'react-native';
import { AppCard } from '../ui/AppCard';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

interface StatCardProps extends ViewProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  icon?: React.ReactNode;
  valueColor?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  trendValue,
  icon,
  valueColor,
  style,
  ...rest
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return colors.success;
      case 'down':
        return colors.error;
      case 'neutral':
      default:
        return colors.textSecondary;
    }
  };

  return (
    <AppCard style={[styles.container, style]} {...rest}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {icon && <View style={styles.iconContainer}>{icon}</View>}
      </View>
      <View style={styles.valueContainer}>
        <Text style={[styles.value, valueColor ? { color: valueColor } : undefined]}>{value}</Text>
      </View>
      {(subtitle || trendValue) && (
        <View style={styles.footer}>
          {trendValue && (
            <Text style={[styles.trend, { color: getTrendColor() }]}>
              {trend === 'up' ? '↑ ' : trend === 'down' ? '↓ ' : ''}
              {trendValue}
            </Text>
          )}
          {subtitle && (
            <Text style={styles.subtitle}>
              {trendValue ? ' ' : ''}
              {subtitle}
            </Text>
          )}
        </View>
      )}
    </AppCard>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 140,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: typography.sizes.bodySmall,
    color: colors.textSecondary,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
  },
  iconContainer: {
    opacity: 0.7,
  },
  valueContainer: {
    marginBottom: spacing.xs,
  },
  value: {
    fontSize: typography.sizes.h1,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trend: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
  },
  subtitle: {
    fontSize: typography.sizes.caption,
    color: colors.textTertiary,
  },
});
