import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography, borderRadius, shadows, animation } from '../../theme/tokens';

export interface AppToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  visible: boolean;
  onHide?: () => void;
  duration?: number;
}

export const AppToast: React.FC<AppToastProps> = ({
  message,
  type = 'info',
  visible,
  onHide,
  duration = 3000,
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: spacing['3xl'], // Slide down into safe area
          duration: animation.standard,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: animation.standard,
          useNativeDriver: true,
        }),
      ]).start();

      if (duration > 0) {
        const timer = setTimeout(() => {
          hideToast();
        }, duration);
        return () => clearTimeout(timer);
      }
    } else {
      hideToast();
    }
  }, [visible]);

  const hideToast = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: animation.fast,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: animation.fast,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (onHide) onHide();
    });
  };

  const getIconAndColor = () => {
    switch (type) {
      case 'success':
        return { icon: 'checkmark-circle', color: colors.success };
      case 'error':
        return { icon: 'alert-circle', color: colors.error };
      case 'info':
      default:
        return { icon: 'information-circle', color: colors.primary };
    }
  };

  const { icon, color } = getIconAndColor();

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY }],
          opacity,
          borderLeftColor: color,
        },
      ]}
      pointerEvents="none"
    >
      <Ionicons name={icon as any} size={24} color={color} style={styles.icon} />
      <Text style={styles.message}>{message}</Text>
    </Animated.View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: spacing.md,
    right: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    zIndex: 9999,
    ...shadows.lg as any,
  },
  icon: {
    marginRight: spacing.sm,
  },
  message: {
    flex: 1,
    color: colors.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium,
    fontSize: typography.sizes.bodySmall,
  },
});
