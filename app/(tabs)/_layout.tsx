import { Tabs } from 'expo-router';
import { useAppTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/colors';
import { TabBar } from '@/components/composed/TabBar';

export default function TabsLayout() {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        sceneStyle: { backgroundColor: palette.background },
        animation: 'fade', // No slide transitions on tabs, pure fade for instant native feel
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explore' }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved' }} />
      <Tabs.Screen name="itinerary" options={{ title: 'Trips' }} />
      <Tabs.Screen name="ar" options={{ title: 'Navigate' }} />
      {/* Hidden tab-stack routes — reached by push, not shown in the tab bar */}
      <Tabs.Screen name="search" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ href: null }} />
    </Tabs>
  );
}
