import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

export interface ScreenSectionProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  style?: ViewStyle;
  noMargin?: boolean;
}

export const ScreenSection: React.FC<ScreenSectionProps> = ({
  children,
  title,
  subtitle,
  action,
  style,
  noMargin = false,
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  return (
    <View style={[styles.container, !noMargin && styles.withMargin, style]}>
      {(title || subtitle || action) && (
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            {title && <Text style={styles.title} numberOfLines={1}>{title}</Text>}
            {subtitle && <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>}
          </View>
          {action && <View style={styles.actionContainer}>{action}</View>}
        </View>
      )}
      {children}
    </View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    // Inherits width from padded parent (ScreenContent)
  },
  withMargin: {
    marginTop: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: spacing.md,
  },
  titleContainer: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  title: {
    fontSize: 20,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold as any,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium as any,
    color: colors.textSecondary,
    marginTop: 2,
  },
  actionContainer: {
    marginLeft: spacing.md,
  },
});
