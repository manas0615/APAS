import React from 'react';
import { StyleSheet, ScrollView, ScrollViewProps } from 'react-native';
import { spacing } from '../../theme/tokens';

export interface ScreenContentProps extends ScrollViewProps {
  children: React.ReactNode;
  /**
   * Apply default horizontal padding to content. Defaults to true.
   * Set to false only for full-bleed screens (e.g., camera, maps).
   */
  padded?: boolean;
}

export const ScreenContent: React.FC<ScreenContentProps> = ({
  children,
  style,
  contentContainerStyle,
  padded = true,
  ...rest
}) => {
  return (
    <ScrollView
      style={[styles.container, style]}
      contentContainerStyle={[
        styles.scrollContent,
        padded && styles.padded,
        contentContainerStyle,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...rest}
    >
      {children}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
  },
  padded: {
    paddingHorizontal: spacing.xl,
  },
});
