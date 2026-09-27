import { IconAugmentedReality } from '@tabler/icons-react-native';
import { useRouter } from 'expo-router';

import { EmptyState } from '@/components/primitives/EmptyState';

/** Web build: camera AR (camera + motion sensors) runs in the phone app only. */
export default function ArNavigator() {
  const router = useRouter();
  return (
    <EmptyState
      fullScreen
      icon={IconAugmentedReality}
      title="AR camera runs on your phone"
      message="Camera AR uses your phone's camera and motion sensors, so it runs in the AR Navigator app. In the browser, use 3D navigation."
      action={{ label: 'Use 3D navigation', onPress: () => router.navigate('/(tabs)/navigate') }}
    />
  );
}
