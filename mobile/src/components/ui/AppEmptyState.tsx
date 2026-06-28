import React from 'react';
import { View, Text, StyleSheet, ViewProps } from 'react-native';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';
import { AppButton } from './AppButton';

interface AppEmptyStateProps extends ViewProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actionTitle?: string;
  onAction?: () => void;
}

import { Ionicons } from '@expo/vector-icons';

export const AppEmptyState: React.FC<AppEmptyStateProps> = ({
  title,
  description,
  icon,
  actionTitle,
  onAction,
  style,
  ...rest
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  return (
    <View style={[styles.container, style]} {...rest}>
      <View style={styles.iconContainer}>
        {icon ? icon : <Ionicons name="folder-open-outline" size={64} color={colors.border} />}
      </View>
      <Text style={styles.title}>{title}</Text>
      {description && <Text style={styles.description}>{description}</Text>}
      {actionTitle && onAction && (
        <View style={styles.actionContainer}>
          <AppButton title={actionTitle} onPress={onAction} variant="outline" />
        </View>
      )}
    </View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing['2xl'],
    minHeight: 200,
  },
  iconContainer: {
    marginBottom: spacing.lg,
    opacity: 0.8,
  },
  title: {
    fontSize: typography.sizes.h3,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  description: {
    fontSize: typography.sizes.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  actionContainer: {
    marginTop: spacing.md,
  },
});
