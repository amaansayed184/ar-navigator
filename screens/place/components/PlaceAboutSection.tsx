import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { IconChevronDown, IconChevronUp } from '@tabler/icons-react-native';

import { AppCard } from '@/components/primitives/AppCard';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppSection } from '@/components/primitives/AppSection';
import { AppText } from '@/components/primitives/AppText';

interface PlaceAboutSectionProps {
  description?: string | null;
  expanded: boolean;
  onToggleExpanded: () => void;
}

export function PlaceAboutSection({
  description,
  expanded,
  onToggleExpanded,
}: PlaceAboutSectionProps) {
  if (!description) return null;
  return (
    <AppSection title="About">
      <AppCard variant="flat">
        <View className="gap-md p-lg">
          <AppText variant="body-md" color="muted" numberOfLines={expanded ? undefined : 4}>
            {description}
          </AppText>
          <TouchableOpacity onPress={onToggleExpanded} className="flex-row items-center gap-xs">
            <AppText variant="label-md" color="accent">
              {expanded ? 'Show less' : 'Read more'}
            </AppText>
            <AppIcon Icon={expanded ? IconChevronUp : IconChevronDown} size="sm" color="accent" />
          </TouchableOpacity>
        </View>
      </AppCard>
    </AppSection>
  );
}
