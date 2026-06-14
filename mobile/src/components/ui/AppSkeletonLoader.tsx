import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, ViewProps, DimensionValue } from 'react-native';
import { useTheme, useStyles, Colors } from '../../theme';
import { borderRadius } from '../../theme/tokens';

interface AppSkeletonLoaderProps extends ViewProps {
  width?: DimensionValue;
  height?: DimensionValue;
  circle?: boolean;
}

export const AppSkeletonLoader: React.FC<AppSkeletonLoaderProps> = ({
  width = '100%',
  height = 20,
  circle = false,
  style,
  ...rest
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { width, height, opacity },
        circle && { borderRadius: (typeof height === 'number' ? height : 50) / 2 },
        style,
      ]}
      {...rest}
    />
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  skeleton: {
    backgroundColor: colors.borderDark,
    borderRadius: borderRadius.sm,
  },
});
