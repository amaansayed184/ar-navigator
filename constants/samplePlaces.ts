import type { Place } from '@/types/navigation';

/**
 * A few walkable South Mumbai landmarks (coordinates from OpenStreetMap) so the flow can be demoed
 * without the IPD-27 backend. In IPD-27 these come from `GET /places/nearby`.
 */
export const SAMPLE_PLACES: Place[] = [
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
