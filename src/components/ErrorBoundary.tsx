import { Component, type PropsWithChildren, type ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/ui/EmptyState';

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Top-level crash guard. React error boundaries must be class components —
 * there's no hook equivalent. Resets by clearing local state and letting
 * React re-render the subtree; if the same error is stateful (not transient)
 * it'll just reappear, which is an acceptable fallback short of a full app
 * reload (would need expo-updates, not installed).
 */
export class ErrorBoundary extends Component<PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }): void {
    console.error('Unhandled error caught by ErrorBoundary', error, info.componentStack);
  }

  handleReset = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    if (this.state.error) {
      return (
        <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
          <View className="flex-1 px-6 py-4">
            <EmptyState
              icon="alert-circle-outline"
              title="Something went wrong"
              description="Jack hit an unexpected error. Try again — if it keeps happening, restart the app."
              actionLabel="Try again"
              onAction={this.handleReset}
            />
          </View>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}
