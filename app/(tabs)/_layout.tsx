import { Tabs } from 'expo-router';

import { TabBar } from '@/components/composed/TabBar';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';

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
        animation: 'fade',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explore' }} />
      <Tabs.Screen name="navigate" options={{ title: 'Navigate' }} />
      <Tabs.Screen name="ar" options={{ title: 'AR' }} />
    </Tabs>
  );
}
