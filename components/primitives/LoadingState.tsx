import React from 'react';
import { View } from 'react-native';
import LottieView from 'lottie-react-native';

import { AppText } from './AppText';

interface LoadingStateProps {
  label?: string;
  fullScreen?: boolean;
}

export function LoadingState({ label, fullScreen = false }: LoadingStateProps) {
  return (
    <View className={`items-center justify-center gap-3 ${fullScreen ? 'flex-1' : 'py-12'}`}>
      <LottieView
        source={require('@/assets/animations/loading-sparkle.json')}
        autoPlay
        loop
        style={{ width: 100, height: 100 }}
      />
      {label && (
        <AppText variant="body-sm" color="muted">
          {label}
        </AppText>
      )}
    </View>
  );
}
