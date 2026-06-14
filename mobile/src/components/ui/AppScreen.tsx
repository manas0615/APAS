import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  ViewProps,
  ScrollViewProps,
} from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { spacing } from '../../theme/tokens';

interface AppScreenProps extends ViewProps {
  children: React.ReactNode;
  /**
   * If true, wraps the content in a ScrollView.
   * Use false if you are rendering a FlatList/FlashList.
   */
  scrollable?: boolean;
  /**
   * Apply default horizontal padding? Defaults to true.
   */
  padded?: boolean;
  /**
   * Background color override. Defaults to theme.colors.background.
   */
  backgroundColor?: string;
  /**
   * Optional ScrollView props.
   */
  scrollViewProps?: ScrollViewProps;
  /**
   * Specific safe area edges to apply. Defaults to ['top', 'bottom', 'left', 'right'].
   */
  edges?: Edge[];
  /**
   * If true, avoids applying a background color to the SafeAreaView.
   * Useful when a header has a different color.
   */
  transparentSafeArea?: boolean;
}

export const AppScreen: React.FC<AppScreenProps> = ({
  children,
  scrollable = false,
  padded = true,
  backgroundColor,
  scrollViewProps,
  edges = ['top', 'bottom', 'left', 'right'],
  transparentSafeArea = false,
  style,
  ...rest
}) => {
  const { colors } = useTheme();
  const actualBackgroundColor = backgroundColor || colors.background;

  const content = (
    <View
      style={[
        styles.inner,
        padded && styles.padded,
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );

  const MainContainer = scrollable ? ScrollView : View;

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        !transparentSafeArea && { backgroundColor: actualBackgroundColor },
      ]}
      edges={edges}
    >
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <MainContainer
          style={styles.mainContainer}
          contentContainerStyle={scrollable ? styles.scrollContent : undefined}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          {...(scrollable ? scrollViewProps : {})}
        >
          {content}
        </MainContainer>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  mainContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  inner: {
    flex: 1,
  },
  padded: {
    paddingHorizontal: spacing.lg,
  },
});
