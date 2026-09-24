import { IconCurrentLocation, IconMapPinOff } from '@tabler/icons-react-native';
import { Pressable, View } from 'react-native';

import { AppIcon } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';

interface LocationStatusProps {
  permission: 'unknown' | 'granted' | 'denied';
  accuracy: number | null;
  error: string | null;
  onRetry: () => void;
}

/** Small pill: "GPS ±6 m", "Finding you…", or a tappable permission error. */
export function LocationStatus({ permission, accuracy, error, onRetry }: LocationStatusProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const problem = permission === 'denied' || !!error;
  const text = problem
    ? (error ?? 'Location needed — tap to allow')
    : accuracy == null
      ? 'Finding your location…'
      : `GPS ±${Math.round(accuracy)} m`;

  return (
    <Pressable onPress={problem ? onRetry : undefined} disabled={!problem}>
      <View
        className="flex-row items-center gap-xs self-start rounded-full px-md py-xs"
        style={{
          backgroundColor: problem ? palette.surfaceRaised : palette.surfaceSubtle,
          borderWidth: 1,
          borderColor: problem ? palette.error : palette.outline,
        }}
      >
        <AppIcon
          Icon={problem ? IconMapPinOff : IconCurrentLocation}
          size="sm"
          color={problem ? 'error' : accuracy != null && accuracy <= 20 ? 'success' : 'muted'}
        />
        <AppText variant="label-md" color={problem ? 'error' : 'muted'} numberOfLines={2}>
          {text}
        </AppText>
      </View>
    </Pressable>
  );
}
