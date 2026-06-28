import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
  ViewProps,
  StatusBar,
} from 'react-native';
import { Edge, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { spacing } from '../../theme/tokens';

export interface AppScreenProps extends ViewProps {
  children: React.ReactNode;
  /**
   * Background color override. Defaults to theme.colors.background.
   */
  backgroundColor?: string;
  /**
   * Apply default horizontal padding? Defaults to true.
   */
  padded?: boolean;
  /**
   * Specific safe area edges to apply. Defaults to ['top', 'bottom', 'left', 'right'].
   */
  edges?: Edge[];
  /**
   * If true, avoids applying a background color to the root view.
   * Useful when a header has a different color.
   */
  transparentSafeArea?: boolean;
}

export const AppScreen: React.FC<AppScreenProps> = ({
  children,
  backgroundColor,
  padded = false,
  edges = ['top', 'bottom', 'left', 'right'],
  transparentSafeArea = false,
  style,
  ...rest
}) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const actualBackgroundColor = backgroundColor || colors.background;

  // Explicit padding guarantees consistent behavior across devices vs SafeAreaView
  const safeAreaPadding = {
    paddingTop: edges.includes('top') ? Math.max(insets.top, Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0) : 0,
    paddingBottom: edges.includes('bottom') ? Math.max(insets.bottom, 0) : 0,
    paddingLeft: edges.includes('left') ? Math.max(insets.left, 0) : 0,
    paddingRight: edges.includes('right') ? Math.max(insets.right, 0) : 0,
  };

  return (
    <View
      style={[
        styles.safeArea,
        !transparentSafeArea && { backgroundColor: actualBackgroundColor },
        safeAreaPadding,
      ]}
    >
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.inner, padded && styles.padded, style]} {...rest}>
          {children}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  inner: {
    flex: 1,
  },
  padded: {
    paddingHorizontal: spacing.lg,
  },
});
