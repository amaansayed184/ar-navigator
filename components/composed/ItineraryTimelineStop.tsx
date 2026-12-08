import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { IconWalk, IconX } from '@tabler/icons-react-native';
import dayjs from 'dayjs';

import { AppCard } from '@/components/primitives/AppCard';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { ThemeChip } from '@/components/composed/ThemeChip';
import type { ItineraryPlace } from '@/types/api';

interface ItineraryTimelineStopProps {
  stop: ItineraryPlace;
  isLast: boolean;
  onOpenPlace: (placeId: string) => void;
  onRemove: (placeId: string) => void;
}

/** One row in the itinerary detail screen's vertical timeline — the dot/line
 * column, the place card, its themes, and the walk-time indicator to the next
 * stop. */
export function ItineraryTimelineStop({
  stop,
  isLast,
  onOpenPlace,
  onRemove,
}: ItineraryTimelineStopProps) {
  const place = stop.place;
  // itinerary_places only has arrival_time/departure_time (no separate
  // duration_minutes column) — derive duration from the gap between them.
  const arrivalTime = stop.arrival_time ? dayjs(stop.arrival_time).format('h:mm A') : null;
  const duration =
    stop.arrival_time && stop.departure_time
      ? `${dayjs(stop.departure_time).diff(dayjs(stop.arrival_time), 'minute')} min`
      : null;
  const themes = (place as any)?.place_themes || (place as any)?.themes;

  return (
    <View className="flex-row">
      {/* Timeline Column */}
      <View className="mr-md w-12 items-center">
        <View className="bg-accent mt-6 h-4 w-4 rounded-full" />
        {!isLast && (
          <View className="my-1 w-0.5 flex-1 border-l-2 border-dashed border-surface-raised" />
        )}
      </View>

      {/* Card Column */}
      <View className="flex-1 pb-lg">
        {arrivalTime && (
          <View className="mb-xs">
            <AppText variant="label-sm" color="muted">
              {arrivalTime}
            </AppText>
          </View>
        )}
        <View className="flex-row items-start gap-2">
          <View className="flex-1">
            <AppCard onPress={() => place && onOpenPlace(place.id)}>
              <View className="p-md">
                <AppText variant="title-sm" numberOfLines={1}>
                  {place?.name ?? 'Unknown Location'}
                </AppText>
                {duration && (
                  <View className="mb-sm">
                    <AppText variant="body-sm" color="muted">
                      Duration: {duration}
                    </AppText>
                  </View>
                )}
                {themes?.length > 0 && (
                  <View className="flex-row flex-wrap gap-xs">
                    {themes.slice(0, 3).map((pt: any) => (
                      <ThemeChip
                        key={pt.id}
                        theme={
                          {
                            id: pt.id,
                            name:
                              pt.theme?.name ||
                              pt.theme?.slug?.replace('-', ' ') ||
                              pt.slug?.replace('-', ' ') ||
                              'Theme',
                            icon: pt.theme?.icon || pt.icon || '',
                          } as any
                        }
                        score={pt.strength}
                      />
                    ))}
                  </View>
                )}
              </View>
            </AppCard>
          </View>
          <TouchableOpacity onPress={() => onRemove(stop.place_id)} hitSlop={8} className="p-2">
            <AppIcon Icon={IconX} size="sm" color="muted" />
          </TouchableOpacity>
        </View>

        {/* Transport Indicator */}
        {!isLast && (
          <View className="-ml-8 mt-md flex-row items-center">
            <View className="h-6 w-6 items-center justify-center rounded-full border border-surface-raised bg-surface-subtle">
              <AppIcon Icon={IconWalk} size="sm" color="muted" />
            </View>
            <View className="ml-sm">
              <AppText variant="label-sm" color="muted">
                ~15 min walk
              </AppText>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
