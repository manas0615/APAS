import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewProps } from 'react-native';
import { useTheme, useStyles, Colors } from '../../theme';

interface BLEPulseIndicatorProps extends ViewProps {
  active: boolean;
  size?: number;
}

export const BLEPulseIndicator: React.FC<BLEPulseIndicatorProps> = ({
  active,
  size = 64,
  style,
  ...rest
}) => {
  const scale1 = useRef(new Animated.Value(1)).current;
  const opacity1 = useRef(new Animated.Value(0.6)).current;
  
  const scale2 = useRef(new Animated.Value(1)).current;
  const opacity2 = useRef(new Animated.Value(0.6)).current;
  
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  useEffect(() => {
    if (active) {
      const createPulseAnimation = (scale: Animated.Value, opacity: Animated.Value, delay: number) => {
        return Animated.loop(
          Animated.parallel([
            Animated.timing(scale, {
              toValue: 2.5,
              duration: 2000,
              delay,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 2000,
              delay,
              useNativeDriver: true,
            }),
          ])
        );
      };

      const anim1 = createPulseAnimation(scale1, opacity1, 0);
      const anim2 = createPulseAnimation(scale2, opacity2, 1000);

      anim1.start();
      anim2.start();

      return () => {
        anim1.stop();
        anim2.stop();
        scale1.setValue(1);
        opacity1.setValue(0.6);
        scale2.setValue(1);
        opacity2.setValue(0.6);
      };
    } else {
      scale1.setValue(1);
      opacity1.setValue(0);
      scale2.setValue(1);
      opacity2.setValue(0);
    }
  }, [active, scale1, opacity1, scale2, opacity2]);

  return (
    <View style={[{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }, style]} {...rest}>
      {active && (
        <>
          <Animated.View
            style={[
              styles.pulse,
              {
                width: size * 0.4,
                height: size * 0.4,
                borderRadius: size * 0.2,
                transform: [{ scale: scale1 }],
                opacity: opacity1,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pulse,
              {
                width: size * 0.4,
                height: size * 0.4,
                borderRadius: size * 0.2,
                transform: [{ scale: scale2 }],
                opacity: opacity2,
              },
            ]}
          />
        </>
      )}
      <View
        style={[
          styles.core,
          {
            width: size * 0.4,
            height: size * 0.4,
            borderRadius: size * 0.2,
            backgroundColor: active ? colors.bleActive : colors.textTertiary,
          },
        ]}
      />
    </View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  pulse: {
    position: 'absolute',
    backgroundColor: colors.bleActive,
  },
  core: {
    position: 'absolute',
  },
});
