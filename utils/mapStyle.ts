import { Colors, type ColorScheme } from '@/constants/colors';

/**
 * Google Maps custom style JSON, derived from the app's theme palette so the
 * map's chrome (land/roads/water/labels) matches the rest of the UI in both
 * themes, instead of a generic off-the-shelf Google Maps skin.
 */
export function getMapStyle(scheme: ColorScheme) {
  const c = Colors[scheme];

  return [
    { elementType: 'geometry', stylers: [{ color: c.background }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: c.background }] },
    { elementType: 'labels.text.fill', stylers: [{ color: c.onSurfaceMuted }] },
    { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
    {
      featureType: 'administrative.locality',
      elementType: 'labels.text.fill',
      stylers: [{ color: c.primary }],
    },
    { featureType: 'poi', stylers: [{ visibility: 'off' }] },
    {
      featureType: 'poi.park',
      elementType: 'geometry',
      stylers: [{ color: c.surfaceRaised }],
    },
    {
      featureType: 'poi.park',
      elementType: 'labels.text.fill',
      stylers: [{ color: c.secondary }],
    },
    {
      featureType: 'road',
      elementType: 'geometry',
      stylers: [{ color: c.surfaceRaised }],
    },
    {
      featureType: 'road',
      elementType: 'geometry.stroke',
      stylers: [{ color: c.outline }],
    },
    {
      featureType: 'road',
      elementType: 'labels.text.fill',
      stylers: [{ color: c.onSurfaceMuted }],
    },
    {
      featureType: 'road.highway',
      elementType: 'geometry',
      stylers: [{ color: c.outline }],
    },
    {
      featureType: 'road.highway',
      elementType: 'geometry.stroke',
      stylers: [{ color: c.background }],
    },
    {
      featureType: 'road.highway',
      elementType: 'labels.text.fill',
      stylers: [{ color: c.primary }],
    },
    {
      featureType: 'transit',
      elementType: 'geometry',
      stylers: [{ color: c.surfaceSubtle }],
    },
    {
      featureType: 'transit.station',
      elementType: 'labels.text.fill',
      stylers: [{ color: c.primary }],
    },
    {
      featureType: 'water',
      elementType: 'geometry',
      stylers: [{ color: c.surface }],
    },
    {
      featureType: 'water',
      elementType: 'labels.text.fill',
      stylers: [{ color: c.onSurfaceMuted }],
    },
    {
      featureType: 'water',
      elementType: 'labels.text.stroke',
      stylers: [{ color: c.background }],
    },
  ];
}
