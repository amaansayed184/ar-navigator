import { View } from 'react-native';

import { LoadingState } from '@/components/primitives/LoadingState';

// This is a dummy index file.
// Our global auth guard in _layout.tsx instantly catches any request to '/'
// and aggressively routes it to either '/(auth)/login' or '/(tabs)' (Explore).
// This component simply shows a spinner for the split second before the layout guard kicks in.
export default function Index() {
  return (
    <View className="flex-1 bg-background">
      <LoadingState fullScreen />
    </View>
  );
}
