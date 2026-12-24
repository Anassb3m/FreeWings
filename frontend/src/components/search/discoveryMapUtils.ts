import { Destination, DiscoveryBounds, Hotel, Tour } from '../../types';

type DiscoveryEntityType = 'destinations' | 'hotels' | 'tours';

export type DiscoveryPoint = {
  id: string;
  type: DiscoveryEntityType;
  label: string;
  latitude: number;
  longitude: number;
  meta?: string;
};

export type DiscoveryCluster = {
  id: string;
  count: number;
  latitude: number;
  longitude: number;
  types: Record<string, number>;
  bounds: DiscoveryBounds;
  sample: Array<{ id?: string | null; type: string; label: string; latitude: number; longitude: number }>;
};

export const MOROCCO_BOUNDS: DiscoveryBounds = {
  west: -13.35,
  south: 27.55,
  east: -0.95,
  north: 36.15,
};

export const MARRAKECH_MEDINA_BOUNDS: DiscoveryBounds = {
  west: -8.02,
  south: 31.6,
  east: -7.94,
  north: 31.66,
};

export const CHEFCHAOUEN_BOUNDS: DiscoveryBounds = {
  west: -5.285,
  south: 35.155,
  east: -5.245,
  north: 35.18,
};

export function discoveryPoints(results?: {
  destinations?: Destination[];
  hotels?: Hotel[];
  tours?: Tour[];
}): DiscoveryPoint[] {
  const destinations = (results?.destinations ?? [])
    .filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
    .map((item) => ({
      id: item.id,
      type: 'destinations' as const,
      label: item.name,
      latitude: item.latitude,
      longitude: item.longitude,
      meta: item.region,
    }));

  const hotels = (results?.hotels ?? [])
    .filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
    .map((item) => ({
      id: item.id,
      type: 'hotels' as const,
      label: item.name,
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      meta: item.address,
    }));

  const tours = (results?.tours ?? [])
    .filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
    .map((item) => ({
      id: item.id,
      type: 'tours' as const,
      label: item.title,
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      meta: item.meeting_point,
    }));

  return [...destinations, ...hotels, ...tours];
}
