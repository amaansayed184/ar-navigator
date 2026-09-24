import React from 'react';
import { View } from 'react-native';
import { IconAlertTriangle } from '@tabler/icons-react-native';

import { AppText } from './primitives/AppText';
import { AppIcon } from './primitives/AppIcon';
import { AppButton } from './primitives/AppButton';
import { Colors } from '@/constants/colors';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      const palette = Colors.dark; // Fallback to dark theme for error screen

      return (
        <View
          style={{
            flex: 1,
            backgroundColor: palette.background,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            gap: 16,
          }}
        >
          <View style={{ backgroundColor: palette.error, padding: 16, borderRadius: 999 }}>
            <AppIcon Icon={IconAlertTriangle} size="lg" color="inverse" />
          </View>
          <AppText variant="title-lg" align="center">
            Something went wrong!
          </AppText>
          <AppText variant="body-md" color="muted" align="center">
            {this.state.error?.message || 'An unexpected error occurred.'}
          </AppText>
          <View style={{ marginTop: 24, width: '100%' }}>
            <AppButton variant="primary" fullWidth onPress={this.handleReset}>
              Try Again
            </AppButton>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}
