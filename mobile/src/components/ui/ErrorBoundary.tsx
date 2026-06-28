import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AppButton } from './AppButton';
import { useTheme } from '../../theme';
import { spacing, typography, borderRadius } from '../../theme/tokens';
import { AppScreen } from '../layout';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

const ErrorContent: React.FC<{ error: Error; onReset: () => void }> = ({ error, onReset }) => {
  const { colors } = useTheme();

  return (
    <AppScreen padded backgroundColor={colors.background}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Something went wrong</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          The application encountered an unexpected error.
        </Text>
        <View style={[styles.errorContainer, { backgroundColor: colors.surfaceDark }]}>
          <Text style={[styles.errorText, { color: colors.error }]}>{error.message}</Text>
        </View>
        <AppButton
          title="Try Again"
          onPress={onReset}
          fullWidth
        />
      </View>
    </AppScreen>
  );
};

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught render error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError && this.state.error) {
      return <ErrorContent error={this.state.error} onReset={this.handleReset} />;
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold as any,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.body,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  errorContainer: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.xl,
    width: '100%',
  },
  errorText: {
    fontSize: typography.sizes.caption,
    fontFamily: 'monospace',
  },
});
