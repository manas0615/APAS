import React from 'react';
import { View, Text, StyleSheet, ViewProps, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, borderRadius, typography } from '../../theme/tokens';

type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface AppBadgeProps extends ViewProps {
  label: string;
  variant?: BadgeVariant;
}

export const AppBadge: React.FC<AppBadgeProps> = ({ label, variant = 'neutral', style, ...rest }) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const getVariantStyles = (): { container: StyleProp<ViewStyle>; text: StyleProp<TextStyle> } => {
    switch (variant) {
      case 'success':
        return {
          container: { backgroundColor: colors.successLight },
          text: { color: colors.success },
        };
      case 'warning':
        return {
          container: { backgroundColor: colors.warningLight },
          text: { color: colors.warning },
        };
      case 'error':
        return {
          container: { backgroundColor: colors.errorLight },
          text: { color: colors.error },
        };
      case 'info':
        return {
          container: { backgroundColor: 'rgba(59, 130, 246, 0.1)' },
          text: { color: colors.info },
        };
      case 'neutral':
      default:
        return {
          container: { backgroundColor: colors.surfaceDark },
          text: { color: colors.textSecondary },
        };
    }
  };

  const variantStyles = getVariantStyles();

  return (
    <View style={[styles.container, variantStyles.container, style]} {...rest}>
      <Text style={[styles.text, variantStyles.text]}>{label}</Text>
    </View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: typography.sizes.caption,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
  },
});
