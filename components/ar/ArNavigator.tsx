import { IconAugmentedReality } from '@tabler/icons-react-native';
import { useRouter } from 'expo-router';

import { EmptyState } from '@/components/primitives/EmptyState';

/** Web build: camera AR needs ARCore/ARKit through the native app (development build). */
export default function ArNavigator() {
  const router = useRouter();
  return (
    <EmptyState
      fullScreen
      icon={IconAugmentedReality}
      title="AR camera runs on your phone"
      message="Camera AR needs the AR Navigator app (development build) on an ARCore Android phone or an iPhone. In the browser, use 3D navigation."
      action={{ label: 'Use 3D navigation', onPress: () => router.navigate('/(tabs)/navigate') }}
    />
  );
}
