import React, { useContext, useEffect, useMemo } from 'react';
import { View, TouchableOpacity, useWindowDimensions } from 'react-native';
import { BottomTabBarHeightCallbackContext, BottomTabBarProps } from 'expo-router/js-tabs';
import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import {
  IconMapPin,
  IconBookmark,
  IconMapRoute,
  IconAugmentedReality,
} from '@tabler/icons-react-native';
import Animated, { useAnimatedStyle, withTiming, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/colors';

export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colorScheme } = useAppTheme();

  // The 4 visible tabs — 'search' and 'profile' are hidden
  // tab-stack routes (href: null in app/(tabs)/_layout.tsx), reached by push,
  // not shown here.
  const validRoutes = useMemo(
    () => state.routes.filter((r) => ['index', 'saved', 'itinerary', 'ar'].includes(r.name)),
    [state.routes],
  );

  const tabWidth = width / validRoutes.length;
  const translateX = useSharedValue(0);

  useEffect(() => {
    const activeRouteName = state.routes[state.index]?.name;
    const activeValidIndex = validRoutes.findIndex((r) => r.name === activeRouteName);

    if (activeValidIndex !== -1) {
      translateX.value = withTiming(activeValidIndex * tabWidth, { duration: 150 });
    }
  }, [state.index, tabWidth, validRoutes, translateX, state.routes]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    width: tabWidth,
  }));

  // Hidden tab-stack routes (search, profile, place/[id]) call useHideTabBar()
  // to set tabBarStyle: { display: 'none' } on the focused route's options —
  // a custom `tabBar` render prop has to check for that itself, since only the
  // default BottomTabBar reacts to it automatically.
  const focusedOptions = descriptors[state.routes[state.index].key]?.options;
  const isHidden =
    (focusedOptions?.tabBarStyle as { display?: string } | undefined)?.display === 'none';

  // useBottomTabBarHeight() (used by screens with a sticky bottom bar to clear
  // this tab bar) reads from this context — but it's only wired up by the
  // library's *default* BottomTabBar, not a custom `tabBar` prop like this one.
  // Report our own measured height (and 0 while hidden, since onLayout won't
  // fire for a component that returns null) so that hook stays accurate here.
  const onHeightChange = useContext(BottomTabBarHeightCallbackContext);
  useEffect(() => {
    if (isHidden) {
      onHeightChange?.(0);
    }
  }, [isHidden, onHeightChange]);

  if (isHidden) {
    return null;
  }

  return (
    <View
      className="elevation-md absolute bottom-0 left-0 right-0 rounded-t-[36px] bg-surface shadow-lg"
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      onLayout={(e) => onHeightChange?.(e.nativeEvent.layout.height)}
    >
      <View className="relative w-full flex-row pb-2 pt-3">
        <Animated.View
          className="absolute bottom-0 left-0 top-0 items-center justify-center pt-1"
          style={[pillStyle, { zIndex: 0 }]}
          pointerEvents="none"
        >
          <View
            className="h-[80%] w-[75%] rounded-full"
            style={{ backgroundColor: Colors[colorScheme ?? 'dark'].primary, opacity: 0.25 }}
          />
        </Animated.View>

        {validRoutes.map((route) => {
          const { options } = descriptors[route.key];
          const isFocused = state.routes[state.index].key === route.key;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              Haptics.selectionAsync();
              navigateToTab(route.key);
            }
          };

          let TabIcon = IconMapPin;
          let label = 'Explore';
          if (route.name === 'itinerary') {
            TabIcon = IconMapRoute;
            label = 'Trips';
          }
          if (route.name === 'saved') {
            TabIcon = IconBookmark;
            label = 'Saved';
          }
          if (route.name === 'ar') {
            TabIcon = IconAugmentedReality;
            label = 'Navigate';
          }

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              className="z-10 flex-1 items-center justify-center py-sm"
              activeOpacity={1}
            >
              <Animated.View className="items-center justify-center">
                <AppIcon Icon={TabIcon} size="md" color={isFocused ? 'accent' : 'muted'} />
              </Animated.View>
              <View className="mt-1">
                <AppText variant="label-sm" color={isFocused ? 'accent' : 'muted'}>
                  {label}
                </AppText>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
