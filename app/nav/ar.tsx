import ArNavigator from '@/components/ar/ArNavigator';
import { NoDestination } from '@/components/composed/NoDestination';
import { AppScreen } from '@/components/primitives/AppScreen';
import { useNavStore } from '@/store/navStore';

/** Version 2 — AR camera navigation. */
export default function ArScreen() {
  const destination = useNavStore((s) => s.destination);

  if (!destination) {
    return (
      <AppScreen>
        <NoDestination mode="AR" />
      </AppScreen>
    );
  }

  return <ArNavigator />;
}
