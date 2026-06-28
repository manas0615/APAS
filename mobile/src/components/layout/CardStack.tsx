import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { spacing } from '../../theme/tokens';

export interface CardStackProps {
  children: React.ReactNode;
  style?: ViewStyle;
  gap?: keyof typeof spacing;
}

export const CardStack: React.FC<CardStackProps> = ({ children, style, gap = 'md' }) => {
  return (
    <View style={[styles.stack, { gap: spacing[gap] }, style]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: {
    flexDirection: 'column',
  },
});
