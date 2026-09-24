import { IconAugmentedReality } from '@tabler/icons-react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useRouter } from 'expo-router';

import { NoDestination } from '@/components/composed/NoDestination';
import { AppScreen } from '@/components/primitives/AppScreen';
import { EmptyState } from '@/components/primitives/EmptyState';
import { useNavStore } from '@/store/navStore';

// Expo Go has no ViroReact native code — only the development build can load the AR screen.
const IN_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Version 2 — AR camera navigation. */
export default function ArScreen() {
  const router = useRouter();
  const destination = useNavStore((s) => s.destination);

  if (!destination) {
    return (
      <AppScreen>
        <NoDestination mode="AR" />
      </AppScreen>
    );
  }

  if (IN_EXPO_GO) {
    return (
      <AppScreen>
        <EmptyState
          fullScreen
          icon={IconAugmentedReality}
          title="AR needs the development build"
          message="Expo Go can't load the AR engine. Install the AR Navigator development build (see README), or use 3D navigation."
          action={{
            label: 'Use 3D navigation',
            onPress: () => router.navigate('/(tabs)/navigate'),
          }}
        />
      </AppScreen>
    );
  }

  // required lazily so Expo Go never evaluates the native AR module
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ArNavigator = require('@/components/ar/ArNavigator').default as React.ComponentType;
  return <ArNavigator />;
}
