import React from 'react';
import {
  IconUsers,
  IconHeart,
  IconWallet,
  IconDiamond,
  IconTrees,
  IconMountain,
  IconBuildingMonument,
  IconHistory,
  IconSparkles,
  IconMoon,
  IconCamera,
  IconShoppingBag,
  IconToolsKitchen2,
  IconPaw,
  IconAccessible,
  IconCloudRain,
  IconDeviceLaptop,
  IconMoodKid,
  IconUser,
  IconThumbUp,
  IconMapPin,
  IconSunrise,
  IconSunset,
  IconStar,
} from '@tabler/icons-react-native';
import { AppIcon } from '../primitives/AppIcon';
import type { AppIconProps } from '../primitives/AppIcon';

export interface AppThemeIconProps extends Omit<AppIconProps, 'Icon'> {
  slug: string;
}

export function AppThemeIcon({ slug, size = 'sm', color = 'default', ...rest }: AppThemeIconProps) {
  let Icon = IconStar; // default

  switch (slug) {
    case 'family-friendly':
      Icon = IconUsers;
      break;
    case 'romantic':
      Icon = IconHeart;
      break;
    case 'budget-friendly':
      Icon = IconWallet;
      break;
    case 'luxury':
      Icon = IconDiamond;
      break;
    case 'nature':
      Icon = IconTrees;
      break;
    case 'adventure':
      Icon = IconMountain;
      break;
    case 'cultural':
      Icon = IconBuildingMonument;
      break;
    case 'historical':
      Icon = IconHistory;
      break;
    case 'spiritual':
      Icon = IconSparkles;
      break;
    case 'nightlife':
      Icon = IconMoon;
      break;
    case 'photography':
      Icon = IconCamera;
      break;
    case 'shopping':
      Icon = IconShoppingBag;
      break;
    case 'foodie':
      Icon = IconToolsKitchen2;
      break;
    case 'pet-friendly':
      Icon = IconPaw;
      break;
    case 'accessible':
      Icon = IconAccessible;
      break;
    case 'rainy-day':
      Icon = IconCloudRain;
      break;
    case 'work-friendly':
      Icon = IconDeviceLaptop;
      break;
    case 'hidden-gem':
      Icon = IconDiamond;
      break;
    case 'kids':
      Icon = IconMoodKid;
      break;
    case 'group-friendly':
      Icon = IconUsers;
      break;
    case 'solo-friendly':
      Icon = IconUser;
      break;
    case 'local-favorite':
      Icon = IconThumbUp;
      break;
    case 'tourist-favorite':
      Icon = IconMapPin;
      break;
    case 'sunrise-spot':
      Icon = IconSunrise;
      break;
    case 'sunset-spot':
      Icon = IconSunset;
      break;
  }

  return <AppIcon Icon={Icon} size={size} color={color} {...rest} />;
}
