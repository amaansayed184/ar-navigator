import {
  IconParking,
  IconWifi,
  IconToolsKitchen2,
  IconWheelchair,
  IconCreditCard,
  IconAirConditioning,
  IconBabyCarriage,
  IconBottle,
  IconCamera,
  IconFirstAidKit,
  IconShoppingCart,
  IconMoodKid,
  IconUsers,
  IconBuildingStore,
  IconCash,
  IconMapPin,
} from '@tabler/icons-react-native';

export function formatVisitDuration(min?: number | null, max?: number | null): string | null {
  if (!min && !max) return null;
  if (min && max) return `${min}-${max} min`;
  return `${min ?? max} min`;
}

export function getFacilityIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes('parking')) return IconParking;
  if (n.includes('wifi') || n.includes('internet')) return IconWifi;
  if (n.includes('restaurant') || n.includes('food') || n.includes('kitchen'))
    return IconToolsKitchen2;
  if (n.includes('wheelchair') || n.includes('accessible')) return IconWheelchair;
  if (n.includes('card') || n.includes('upi') || n.includes('payment')) return IconCreditCard;
  if (n.includes('cash')) return IconCash;
  if (n.includes('air') || n.includes('ac')) return IconAirConditioning;
  if (n.includes('baby') || n.includes('stroller') || n.includes('pram')) return IconBabyCarriage;
  if (n.includes('water') || n.includes('bottle') || n.includes('drinking')) return IconBottle;
  if (n.includes('camera') || n.includes('photo')) return IconCamera;
  if (n.includes('aid') || n.includes('medical') || n.includes('first')) return IconFirstAidKit;
  if (n.includes('shop') || n.includes('souvenir') || n.includes('store')) return IconBuildingStore;
  if (n.includes('restroom') || n.includes('toilet') || n.includes('washroom'))
    return IconShoppingCart;
  if (n.includes('child') || n.includes('kid') || n.includes('family')) return IconMoodKid;
  if (n.includes('guide') || n.includes('tour') || n.includes('staff')) return IconUsers;
  return IconMapPin;
}

export const HERO_HEIGHT = 300;
