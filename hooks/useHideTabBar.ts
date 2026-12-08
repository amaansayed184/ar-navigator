import { useCallback } from 'react';
import { useNavigation, useFocusEffect } from 'expo-router';

// Loosely typed on purpose: react-navigation's NavigationProp is generic per
// navigator, but this walks the ancestor chain generically across whatever
// navigator types happen to be nested here, so there's no single concrete
// param list to type it against.
type AnyNavigation = {
  getState?: () => { type?: string } | undefined;
  getParent?: () => AnyNavigation | undefined;
  setOptions: (options: Record<string, unknown>) => void;
};

// Walks up from `nav` to the nearest ancestor that's actually the Tabs
// navigator (state.type === 'tab') — setOptions({ tabBarStyle }) only means
// anything called on that one. How many hops that takes depends on where
// this hook is called from: zero for a leaf Tabs.Screen (search.tsx,
// place/[id].tsx) or a nested Stack's `_layout.tsx` (useNavigation() in a
// layout component already resolves to its *parent*, i.e. Tabs); one or more
// for an individual screen nested inside a Stack that's itself a Tabs.Screen
// (e.g. itinerary/plan.tsx, inside itinerary's own Stack).
function findTabsNavigator(nav: AnyNavigation): AnyNavigation {
  let current: AnyNavigation | undefined = nav;
  while (current) {
    if (current.getState?.()?.type === 'tab') return current;
    current = current.getParent?.();
  }
  return nav;
}

/**
 * Hides the custom TabBar (components/composed/TabBar.tsx) while this screen
 * is focused, restoring it on blur/unmount. Safe to call from any depth —
 * see findTabsNavigator above.
 */
export function useHideTabBar() {
  const navigation = useNavigation();

  useFocusEffect(
    useCallback(() => {
      const tabsNavigation = findTabsNavigator(navigation);
      tabsNavigation.setOptions({ tabBarStyle: { display: 'none' } });
      return () => {
        tabsNavigation.setOptions({ tabBarStyle: undefined });
      };
    }, [navigation]),
  );
}
