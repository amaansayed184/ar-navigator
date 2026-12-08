import React from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Theme } from '@/constants/theme';

// Caps how many items actually stagger — past this index items appear
// together rather than queuing up a long tail of delays on a big list (and
// caps how much a FlashList recycle-on-scroll can visually re-trigger, since
// only low-index items carry a real delay).
const MAX_STAGGER_INDEX = 8;
const STAGGER_STEP_MS = 40;

interface StaggeredListItemProps {
  index: number;
  children: React.ReactNode;
}

/** Wraps a list/grid item with the app's standard entrance spring, staggered
 * by position — used for Explore's featured rows and Search/Saved results. */
export function StaggeredListItem({ index, children }: StaggeredListItemProps) {
  const delay = Math.min(index, MAX_STAGGER_INDEX) * STAGGER_STEP_MS;

  return (
    <Animated.View
      entering={FadeInDown.delay(delay)
        .springify()
        .damping(Theme.animation.springs.entrance.damping)
        .stiffness(Theme.animation.springs.entrance.stiffness)}
    >
      {children}
    </Animated.View>
  );
}
