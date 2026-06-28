import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacityProps,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, borderRadius, typography, shadows } from '../../theme/tokens';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'text' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  style,
  ...rest
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const getContainerStyle = (): StyleProp<ViewStyle> => {
    const baseStyle: StyleProp<ViewStyle>[] = [
      styles.container,
      styles[`${size}Container`],
      fullWidth && styles.fullWidth,
    ];

    switch (variant) {
      case 'primary':
        baseStyle.push({ backgroundColor: colors.primary }, shadows.sm as any);
        break;
      case 'secondary':
        baseStyle.push({ backgroundColor: colors.surfaceDark });
        break;
      case 'outline':
        baseStyle.push({
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: colors.borderDark,
        });
        break;
      case 'danger':
        baseStyle.push({ backgroundColor: colors.error }, shadows.sm as any);
        break;
      case 'text':
        baseStyle.push({ backgroundColor: 'transparent', paddingHorizontal: 0 });
        break;
    }

    if (disabled || loading) {
      baseStyle.push(styles.disabled);
    }

    return [baseStyle, style];
  };

  const getTextStyle = (): StyleProp<TextStyle> => {
    const baseStyle: TextStyle[] = [
      styles.text,
      styles[`${size}Text`],
    ];

    switch (variant) {
      case 'primary':
      case 'danger':
        baseStyle.push({ color: colors.textInverse });
        break;
      case 'secondary':
      case 'outline':
        baseStyle.push({ color: colors.textPrimary });
        break;
      case 'text':
        baseStyle.push({ color: colors.primary });
        break;
    }

    return baseStyle;
  };

  return (
    <TouchableOpacity
      style={getContainerStyle()}
      disabled={disabled || loading}
      activeOpacity={0.8}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={
            variant === 'primary' || variant === 'danger'
              ? colors.textInverse
              : colors.primary
          }
        />
      ) : (
        <>
          {leftIcon && <React.Fragment>{leftIcon}</React.Fragment>}
          <Text style={getTextStyle()}>{title}</Text>
          {rightIcon && <React.Fragment>{rightIcon}</React.Fragment>}
        </>
      )}
    </TouchableOpacity>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
    gap: spacing.sm,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
  },
  // Sizes
  smContainer: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    minHeight: 40,
  },
  mdContainer: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    minHeight: 48,
  },
  lgContainer: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    minHeight: 56,
  },
  smText: {
    fontSize: typography.sizes.bodySmall,
  },
  mdText: {
    fontSize: typography.sizes.body,
  },
  lgText: {
    fontSize: typography.sizes.bodyLarge,
  },
});
