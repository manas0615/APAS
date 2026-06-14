import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Easing } from 'react-native';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

type ScanState = 'idle' | 'searching' | 'found' | 'success' | 'error';

interface ScanAnimationProps {
  state: ScanState;
  size?: number;
}

export const ScanAnimation: React.FC<ScanAnimationProps> = ({ state, size = 200 }) => {
  const rotation = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  useEffect(() => {
    let rotationAnim: Animated.CompositeAnimation | null = null;

    if (state === 'searching') {
      rotationAnim = Animated.loop(
        Animated.timing(rotation, {
          toValue: 1,
          duration: 3000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      rotationAnim.start();

      Animated.loop(
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.1, duration: 1000, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 1, duration: 1000, useNativeDriver: true }),
        ])
      ).start();
    } else if (state === 'success') {
      Animated.spring(scale, {
        toValue: 1.2,
        friction: 4,
        useNativeDriver: true,
      }).start();
    } else {
      rotation.setValue(0);
      scale.setValue(1);
    }

    return () => {
      if (rotationAnim) rotationAnim.stop();
    };
  }, [state, rotation, scale]);

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getStatusText = () => {
    switch (state) {
      case 'idle': return 'Ready to Scan';
      case 'searching': return 'Searching for Session...';
      case 'found': return 'Session Found. Validating...';
      case 'success': return 'Attendance Recorded!';
      case 'error': return 'Scan Failed';
      default: return '';
    }
  };

  const getCoreColor = () => {
    switch (state) {
      case 'searching': return colors.bleActive;
      case 'found': return colors.warning;
      case 'success': return colors.success;
      case 'error': return colors.error;
      default: return colors.borderDark;
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.radarContainer, { width: size, height: size }]}>
        {/* Background rings */}
        <View style={[styles.ring, { width: size, height: size, borderRadius: size / 2 }]} />
        <View style={[styles.ring, { width: size * 0.6, height: size * 0.6, borderRadius: size * 0.3 }]} />
        
        {/* Scanner sweep (only visible when searching) */}
        {state === 'searching' && (
          <Animated.View
            style={[
              styles.sweep,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                transform: [{ rotate: spin }],
              },
            ]}
          >
            <View style={[styles.sweepGradient, { width: size / 2, height: size / 2 }]} />
          </Animated.View>
        )}

        {/* Center core */}
        <Animated.View
          style={[
            styles.core,
            {
              backgroundColor: getCoreColor(),
              transform: [{ scale }],
            },
          ]}
        />
      </View>
      
      <Text style={styles.statusText}>{getStatusText()}</Text>
    </View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  radarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  ring: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: colors.border,
  },
  sweep: {
    position: 'absolute',
    overflow: 'hidden',
  },
  sweepGradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: colors.blePulse,
    borderBottomLeftRadius: 1000,
  },
  core: {
    width: 24,
    height: 24,
    borderRadius: 12,
    position: 'absolute',
  },
  statusText: {
    fontSize: typography.sizes.bodyLarge,
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
  },
});
