import { IconMapPin } from '@tabler/icons-react-native';
import { useRouter } from 'expo-router';

import { EmptyState } from '@/components/primitives/EmptyState';

/** Shown by the Navigate / AR tabs until a destination is chosen in Explore. */
export function NoDestination({ mode }: { mode: '3D' | 'AR' }) {
  const router = useRouter();
  return (
    <EmptyState
      fullScreen
      icon={IconMapPin}
      title="No destination yet"
      message={`Choose where you want to go, then start ${mode === '3D' ? '3D navigation' : 'AR navigation'}.`}
      action={{ label: 'Choose a destination', onPress: () => router.navigate('/(tabs)/ar') }}
    />
  );
}
