import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { AppCard } from '../ui/AppCard';
import { spacing } from '../../theme/tokens';

export interface HeroSectionProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ children, style }) => {
  return (
    <AppCard style={[styles.hero, style]}>
      {children}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  hero: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
});
