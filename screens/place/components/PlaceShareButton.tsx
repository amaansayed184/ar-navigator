import React from 'react';
import { Alert, Share, TouchableOpacity } from 'react-native';
import * as ExpoLinking from 'expo-linking';
import { IconShare } from '@tabler/icons-react-native';

import { AppIcon } from '@/components/primitives/AppIcon';

interface PlaceShareButtonProps {
  topInset: number;
  placeId: string;
  placeName: string;
}

export function PlaceShareButton({ topInset, placeId, placeName }: PlaceShareButtonProps) {
  const handleShare = async () => {
    try {
      const url = ExpoLinking.createURL(`place/${placeId}`);
      await Share.share({
        message: `Check out ${placeName} on Tourism App!`,
        url, // iOS handles URL automatically
        title: placeName,
      });
    } catch {
      Alert.alert('Error', 'Could not share this place.');
    }
  };

  return (
    <TouchableOpacity
      onPress={handleShare}
      className="absolute right-4 z-10 h-10 w-10 items-center justify-center rounded-full bg-surface shadow"
      style={{ top: topInset + 8 }}
    >
      <AppIcon Icon={IconShare} size="md" color="default" />
    </TouchableOpacity>
  );
}
