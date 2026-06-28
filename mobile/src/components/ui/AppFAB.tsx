import React from 'react';
import { TouchableOpacity, StyleSheet, StyleProp, ViewStyle, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, shadows, typography, borderRadius } from '../../theme/tokens';

interface AppFABProps {
  onPress: () => void;
  iconName?: keyof typeof Ionicons.glyphMap;
  label?: string;
  position?: 'bottom-right' | 'bottom-center' | 'absolute-bottom-right';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

export const AppFAB: React.FC<AppFABProps> = ({
  onPress,
  iconName = 'scan-outline',
  label,
  position = 'absolute-bottom-right',
  style,
  disabled,
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const positionStyle = position === 'absolute-bottom-right' 
    ? styles.absoluteBottomRight 
    : position === 'bottom-center' 
    ? styles.bottomCenter 
    : {};

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.container,
        label ? styles.extendedContainer : styles.iconOnlyContainer,
        positionStyle,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Ionicons name={iconName} size={label ? 24 : 28} color={colors.textInverse} />
      {label && <Text style={styles.label}>{label}</Text>}
    </TouchableOpacity>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg as any,
  },
  iconOnlyContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  extendedContainer: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
    minHeight: 56,
  },
  absoluteBottomRight: {
    position: 'absolute',
    bottom: spacing['2xl'],
    right: spacing['2xl'],
    zIndex: 999,
  },
  bottomCenter: {
    alignSelf: 'center',
    marginTop: spacing.xl,
  },
  label: {
    color: colors.textInverse,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    fontSize: typography.sizes.bodyLarge,
  },
  disabled: {
    opacity: 0.6,
  },
});
