import type { Place } from '@/types/navigation';

/**
 * Demo destinations (coordinates from OpenStreetMap) so the flow can be tried without the IPD-27
 * backend: a walkable South Mumbai cluster, plus test spots in Kalyan and Vile Parle.
 * In IPD-27 these come from `GET /places/nearby`. Explore sorts them by distance from you.
 */
export const SAMPLE_PLACES: Place[] = [
  {
    // OSM building "metro" in the Metro Junction complex (next to Metro Tower), Netivali
    id: 'sample-metro-junction-mall',
    name: 'Metro Junction Mall',
    category: 'mall',
    address: 'Netivali, Kalyan East',
    city: 'Kalyan',
    latitude: 19.2244697,
    longitude: 73.1255434,
    source: 'sample',
  },
  {
    // nearest Starbucks to D. J. Sanghvi College of Engineering (~320 m walk)
    id: 'sample-starbucks-dj-sanghvi',
    name: 'Starbucks (near D. J. Sanghvi)',
    category: 'cafe',
    address: 'East West Road No 1, Vile Parle West',
    city: 'Mumbai',
    latitude: 19.1045989,
    longitude: 72.8366387,
    source: 'sample',
  },
  {
    id: 'sample-gateway',
    name: 'Gateway of India',
    category: 'monument',
    address: 'Apollo Bandar, Colaba',
    city: 'Mumbai',
    latitude: 18.9219661,
    longitude: 72.8345657,
    source: 'sample',
  },
  {
    id: 'sample-taj',
    name: 'Taj Mahal Palace',
    category: 'hotel',
    address: 'Prem J. Ramchandani Road, Apollo Bandar',
    city: 'Mumbai',
    latitude: 18.921778,
    longitude: 72.8332848,
    source: 'sample',
  },
  {
    id: 'sample-regal',
    name: 'Regal Cinema',
    category: 'cinema',
    address: 'Nanabhai Moos Marg, Colaba',
    city: 'Mumbai',
    latitude: 18.9245757,
    longitude: 72.8325255,
    source: 'sample',
  },
  {
    id: 'sample-csmvs',
    name: 'Chhatrapati Shivaji Maharaj Vastu Sangrahalaya',
    category: 'museum',
    address: 'Mahatma Gandhi Road, Kala Ghoda',
    city: 'Mumbai',
    latitude: 18.9269268,
    longitude: 72.8326498,
    source: 'sample',
  },
  {
    id: 'sample-jehangir',
    name: 'Jehangir Art Gallery',
    category: 'gallery',
    address: 'Mahatma Gandhi Road, Kala Ghoda',
    city: 'Mumbai',
    latitude: 18.9271353,
    longitude: 72.8316049,
    source: 'sample',
  },
  {
    id: 'sample-csmt',
    name: 'Chhatrapati Shivaji Maharaj Terminus',
    category: 'attraction',
    address: 'Bori Bunder, Fort',
    city: 'Mumbai',
    latitude: 18.939856,
    longitude: 72.8355191,
    source: 'sample',
  },
];
