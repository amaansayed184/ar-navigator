import { Stack } from 'expo-router';

import { useHideTabBar } from '@/hooks/useHideTabBar';

// Hidden tab-stack route (app/(tabs)/_layout.tsx sets href: null on 'profile') —
// reached via the avatar icon on Explore, not the tab bar. Has its own back nav.
export default function ProfileLayout() {
  // Called here (not in each subpage) because useNavigation() inside a layout
  // component resolves to the *parent* Tabs navigator — one call covers every
  // subpage in this stack (index/preferences/contributions/settings).
  useHideTabBar();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="preferences" />
      <Stack.Screen name="contributions" />
      <Stack.Screen name="settings" />
    </Stack>
  );
}
