import React from 'react';
import { View, ViewProps, StyleSheet, StyleProp, ViewStyle, TouchableOpacity } from 'react-native';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, borderRadius, shadows, components } from '../../theme/tokens';

interface AppCardProps extends ViewProps {
  children: React.ReactNode;
  /**
   * Elevation level for shadow. Defaults to 'lg'.
   */
  elevation?: keyof typeof shadows | 'none';
  /**
   * Apply default padding? Defaults to true.
   */
  padded?: boolean;
  /**
   * Override internal style
   */
  style?: StyleProp<ViewStyle>;
  /**
   * If provided, the card becomes pressable.
   */
  onPress?: () => void;
  /**
   * Disable press.
   */
  disabled?: boolean;
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  elevation = components.card.elevation,
  padded = true,
  style,
  onPress,
  disabled,
  ...rest
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const cardStyle: StyleProp<ViewStyle> = [
    styles.card,
    elevation !== 'none' && shadows[elevation],
    padded && styles.padded,
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        disabled={disabled}
        style={[cardStyle, disabled && styles.disabled]}
        {...(rest as any)}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={cardStyle} {...rest}>
      {children}
    </View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: components.card.borderRadius,
    borderWidth: 1,
    borderColor: colors.border,
  },
  padded: {
    padding: components.card.padding,
  },
  disabled: {
    opacity: 0.6,
  },
});
