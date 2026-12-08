import React from 'react';
import { View } from 'react-native';
import dayjs from 'dayjs';

import { AppInput } from '@/components/primitives/AppInput';
import { AppChip } from '@/components/primitives/AppChip';
import { AppText } from '@/components/primitives/AppText';
import type { ItineraryPace } from '@/types/api';

const PACE_OPTIONS: { label: string; value: ItineraryPace }[] = [
  { label: 'Relaxed', value: 'relaxed' },
  { label: 'Medium', value: 'medium' },
  { label: 'Fast', value: 'fast' },
];

// Quick-pick chips instead of a raw date input — no date-picker dependency is
// installed yet, and typed-out dates are error-prone against the backend's
// strict YYYY-MM-DD format. Values are computed at render (cheap, and this
// form re-renders rarely) so "Today" always resolves to the current day.
function getDateOptions(): { label: string; value: string | undefined }[] {
  const today = dayjs();
  const daysUntilSaturday = (6 - today.day() + 7) % 7 || 7;
  return [
    { label: 'No date', value: undefined },
    { label: 'Today', value: today.format('YYYY-MM-DD') },
    { label: 'This weekend', value: today.add(daysUntilSaturday, 'day').format('YYYY-MM-DD') },
    { label: 'Next week', value: today.add(7, 'day').format('YYYY-MM-DD') },
  ];
}

interface ItineraryFieldsEditorProps {
  title: string;
  onTitleChange: (value: string) => void;
  startDate?: string;
  onStartDateChange: (value: string | undefined) => void;
  pace?: ItineraryPace;
  onPaceChange: (value: ItineraryPace) => void;
}

/** Title/date/pace fields shared by the manual-create flow and the itinerary
 * detail screen's inline edit. */
export function ItineraryFieldsEditor({
  title,
  onTitleChange,
  startDate,
  onStartDateChange,
  pace,
  onPaceChange,
}: ItineraryFieldsEditorProps) {
  const dateOptions = getDateOptions();

  return (
    <View className="gap-lg">
      <AppInput
        label="Title"
        placeholder="e.g. Weekend in Mumbai"
        value={title}
        onChangeText={onTitleChange}
      />

      <View className="gap-sm">
        <AppText variant="label-md" color="muted">
          Date
        </AppText>
        <View className="flex-row flex-wrap gap-sm">
          {dateOptions.map((opt) => (
            <AppChip
              key={opt.label}
              label={opt.label}
              variant="filter"
              active={startDate === opt.value}
              onPress={() => onStartDateChange(opt.value)}
            />
          ))}
        </View>
      </View>

      <View className="gap-sm">
        <AppText variant="label-md" color="muted">
          Pace
        </AppText>
        <View className="flex-row gap-sm">
          {PACE_OPTIONS.map((opt) => (
            <AppChip
              key={opt.value}
              label={opt.label}
              variant="filter"
              active={pace === opt.value}
              onPress={() => onPaceChange(opt.value)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}
