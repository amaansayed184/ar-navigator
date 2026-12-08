import { View } from 'react-native';
import React, { useState } from 'react';
import { AppText } from '@/components/primitives/AppText';
import { AppCard } from '@/components/primitives/AppCard';
import { AppButton } from '@/components/primitives/AppButton';
import { AppChip } from '@/components/primitives/AppChip';
import { AppInput } from '@/components/primitives/AppInput';
import { SkeletonBox } from '@/components/primitives/SkeletonBox';
import { AppBadge } from '@/components/primitives/AppBadge';
import { AppScreen } from '@/components/primitives/AppScreen';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function PrimitiveShowcaseScreen() {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const [filter1Active, setFilter1Active] = useState(true);
  const [filter2Active, setFilter2Active] = useState(false);

  return (
    <AppScreen scroll keyboardAware padded>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 24 }}>
        <ThemeToggle />
      </View>

      {/* Components will be added here one by one during Phase 2 */}

      <View style={{ gap: 24, paddingVertical: 16 }}>
        <View style={{ gap: 8 }}>
          <AppText variant="display">AppText Showcase</AppText>
          <AppText variant="body-md" color="muted">
            The new AppText primitive with strictly enforced variants and colors.
          </AppText>
        </View>

        <View
          style={{
            gap: 8,
            padding: 16,
            backgroundColor: palette.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: palette.outline,
          }}
        >
          <AppText variant="title-md">Variants</AppText>
          <AppText variant="display">Display</AppText>
          <AppText variant="title-lg">Title Large</AppText>
          <AppText variant="title-md">Title Medium</AppText>
          <AppText variant="title-sm">Title Small</AppText>
          <AppText variant="body-lg">Body Large</AppText>
          <AppText variant="body-md">Body Medium</AppText>
          <AppText variant="body-sm">Body Small</AppText>
          <AppText variant="label-md">Label Medium</AppText>
          <AppText variant="label-sm">Label Small</AppText>
        </View>

        <View
          style={{
            gap: 8,
            padding: 16,
            backgroundColor: palette.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: palette.outline,
          }}
        >
          <AppText variant="title-md">Colors</AppText>
          <AppText color="default">Default Text</AppText>
          <AppText color="muted">Muted Text</AppText>
          <AppText color="accent">Accent Text</AppText>
          <AppText color="error">Error Text</AppText>
          <AppText color="success">Success Text</AppText>

          <View
            style={{
              backgroundColor: palette.onBackground,
              padding: 8,
              borderRadius: 4,
              alignSelf: 'flex-start',
            }}
          >
            <AppText color="inverse">Inverse Text</AppText>
          </View>
        </View>
      </View>

      <View style={{ gap: 24, paddingVertical: 16 }}>
        <View style={{ gap: 8 }}>
          <AppText variant="display">AppCard Showcase</AppText>
          <AppText variant="body-md" color="muted">
            The new AppCard primitive with reanimated press scale, haptics, and elevation.
          </AppText>
        </View>

        <AppCard variant="default" style={{ padding: 24 }}>
          <AppText variant="title-md">Default (Raised)</AppText>
          <AppText variant="body-md" color="muted">
            Has shadow in light mode, uses surfaceRaised in dark mode.
          </AppText>
        </AppCard>

        <AppCard variant="flat" style={{ padding: 24 }}>
          <AppText variant="title-md">Flat</AppText>
          <AppText variant="body-md" color="muted">
            Uses surfaceSubtle background, no shadow.
          </AppText>
        </AppCard>

        <AppCard variant="outlined" style={{ padding: 24 }}>
          <AppText variant="title-md">Outlined</AppText>
          <AppText variant="body-md" color="muted">
            Border matching outline token, surface background.
          </AppText>
        </AppCard>

        <AppCard variant="hero" style={{ padding: 24 }}>
          <AppText variant="title-md">Hero</AppText>
          <AppText variant="body-md" color="muted">
            No border radius, full bleed.
          </AppText>
        </AppCard>

        <AppCard variant="default" onPress={() => {}} style={{ padding: 24 }}>
          <AppText variant="title-md" color="accent">
            Press Me!
          </AppText>
          <AppText variant="body-md" color="muted">
            Notice the spring scale animation and haptic feedback.
          </AppText>
        </AppCard>
      </View>

      <View style={{ gap: 24, paddingVertical: 16 }}>
        <View style={{ gap: 8 }}>
          <AppText variant="display">AppButton Showcase</AppText>
          <AppText variant="body-md" color="muted">
            The new AppButton primitive with sizes, variants, loading state, and haptics.
          </AppText>
        </View>

        <View style={{ gap: 16 }}>
          <AppText variant="title-sm">Variants (Default md size)</AppText>
          <AppButton variant="primary">Primary Button</AppButton>
          <AppButton variant="secondary">Secondary Button</AppButton>
          <AppButton variant="ghost">Ghost Button</AppButton>
          <AppButton variant="danger">Danger Button</AppButton>
        </View>

        <View style={{ gap: 16 }}>
          <AppText variant="title-sm">Sizes</AppText>
          <AppButton size="sm">Small (sm)</AppButton>
          <AppButton size="md">Medium (md)</AppButton>
          <AppButton size="lg">Large (lg)</AppButton>
        </View>

        <View style={{ gap: 16 }}>
          <AppText variant="title-sm">States</AppText>
          <AppButton loading>Loading Button</AppButton>
          <AppButton disabled>Disabled Button</AppButton>
          <AppButton fullWidth>Full Width Button</AppButton>
        </View>
      </View>

      <View style={{ gap: 24, paddingVertical: 16 }}>
        <View style={{ gap: 8 }}>
          <AppText variant="display">AppChip Showcase</AppText>
          <AppText variant="body-md" color="muted">
            The new AppChip primitive with variants and snappier animations.
          </AppText>
        </View>

        <View style={{ gap: 16 }}>
          <AppText variant="title-sm">Filter Chips (Toggle)</AppText>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <AppChip
              label="Active Filter"
              variant="filter"
              active={filter1Active}
              onPress={() => setFilter1Active((prev) => !prev)}
            />
            <AppChip
              label="Inactive Filter"
              variant="filter"
              active={filter2Active}
              onPress={() => setFilter2Active((prev) => !prev)}
            />
          </View>
        </View>

        <View style={{ gap: 16 }}>
          <AppText variant="title-sm">Tag Chips (Display)</AppText>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <AppChip label="family_friendly" variant="tag" />
            <AppChip label="wheelchair_accessible" variant="tag" />
          </View>
        </View>

        <View style={{ gap: 16 }}>
          <AppText variant="title-sm">Score Chips</AppText>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <AppChip label="Match" variant="score" value="98%" />
            <AppChip label="Rating" variant="score" value={4.8} />
          </View>
        </View>
      </View>

      <View style={{ gap: 24, paddingVertical: 16 }}>
        <View style={{ gap: 8 }}>
          <AppText variant="display">AppInput Showcase</AppText>
          <AppText variant="body-md" color="muted">
            The new AppInput primitive with reanimated border glow, error states, and multiline.
          </AppText>
        </View>

        <AppInput label="Default Input" placeholder="Enter something..." />

        <AppInput
          label="With Helper Text"
          placeholder="example@email.com"
          helper="We'll never share your email."
        />

        <AppInput label="Error State" placeholder="Invalid input" error="This field is required" />

        <AppInput label="Secure Input" placeholder="Password" secure />

        <AppInput label="Multiline Input" placeholder="Write a review..." multiline />
      </View>

      <View style={{ gap: 24, paddingVertical: 16 }}>
        <View style={{ gap: 8 }}>
          <AppText variant="display">SkeletonBox Showcase</AppText>
          <AppText variant="body-md" color="muted">
            Shimmer sweep skeletons using expo-linear-gradient.
          </AppText>
        </View>

        <View style={{ gap: 16 }}>
          <AppText variant="title-sm">Avatar & Title</AppText>
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <SkeletonBox width={64} height={64} radius="full" />
            <View style={{ gap: 8, flex: 1 }}>
              <SkeletonBox width="70%" height={24} radius="sm" />
              <SkeletonBox width="40%" height={16} radius="xs" />
            </View>
          </View>
        </View>

        <View style={{ gap: 16 }}>
          <AppText variant="title-sm">Card Skeleton</AppText>
          <View style={{ gap: 12 }}>
            <SkeletonBox width="100%" height={150} radius="lg" />
            <SkeletonBox width="90%" height={20} radius="sm" />
            <SkeletonBox width="60%" height={20} radius="sm" />
          </View>
        </View>
      </View>

      <View style={{ gap: 24, paddingVertical: 16 }}>
        <View style={{ gap: 8 }}>
          <AppText variant="display">AppBadge Showcase</AppText>
          <AppText variant="body-md" color="muted">
            Small semantic pills used for tags.
          </AppText>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <AppBadge label="Local Gem" variant="gem" />
          <AppBadge label="Verified" variant="verified" />
          <AppBadge label="Family Friendly" variant="family" />
          <AppBadge label="Wheelchair Accessible" variant="accessible" />
          <AppBadge label="Default Badge" variant="default" />
        </View>
      </View>
    </AppScreen>
  );
}
