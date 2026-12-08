import React from 'react';
import { Linking, TouchableOpacity, View } from 'react-native';
import { IconClock, IconEdit, IconMapPin, IconPhone, IconWorld } from '@tabler/icons-react-native';

import { AppIcon } from '@/components/primitives/AppIcon';
import { AppSection } from '@/components/primitives/AppSection';
import { AppText } from '@/components/primitives/AppText';

interface PlaceDetailsSectionProps {
  place: any;
  onSuggestEdit: () => void;
}

export function PlaceDetailsSection({ place, onSuggestEdit }: PlaceDetailsSectionProps) {
  return (
    <AppSection title="Details">
      <View className="gap-3">
        {place.address && (
          <View className="flex-row items-start gap-3">
            <AppIcon Icon={IconMapPin} size="sm" color="muted" />
            <View className="flex-1">
              <AppText variant="body-sm" color="muted">
                {place.address}
              </AppText>
            </View>
          </View>
        )}
        {place.phone && (
          <TouchableOpacity
            className="flex-row items-center gap-3"
            onPress={() => Linking.openURL(`tel:${place.phone}`)}
          >
            <AppIcon Icon={IconPhone} size="sm" color="muted" />
            <AppText variant="body-sm" color="accent">
              {place.phone}
            </AppText>
          </TouchableOpacity>
        )}
        {place.website && (
          <TouchableOpacity
            className="flex-row items-center gap-3"
            onPress={() => Linking.openURL(place.website!)}
          >
            <AppIcon Icon={IconWorld} size="sm" color="muted" />
            <AppText variant="body-sm" color="accent" numberOfLines={1}>
              {place.website}
            </AppText>
          </TouchableOpacity>
        )}
        {place.metadata?.best_visit_time && (
          <View className="flex-row items-center gap-3">
            <AppIcon Icon={IconClock} size="sm" color="muted" />
            <AppText variant="body-sm" color="muted">
              Best time: {place.metadata.best_visit_time}
            </AppText>
          </View>
        )}
        <TouchableOpacity className="flex-row items-center gap-3" onPress={onSuggestEdit}>
          <AppIcon Icon={IconEdit} size="sm" color="muted" />
          <AppText variant="body-sm" color="accent">
            Suggest an edit
          </AppText>
        </TouchableOpacity>
      </View>
    </AppSection>
  );
}
