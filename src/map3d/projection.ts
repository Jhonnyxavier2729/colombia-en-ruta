import colombiaShape from '../data/colombiaShape.json';

/**
 * Equirectangular projection centred on Colombia. One unit is one degree;
 * at these latitudes longitude scaling is close enough to 1 for an
 * illustrative map. +x is east, +y is north.
 */
const ORIGIN = { lon: -74.5, lat: 4.5 };

export function project(lon: number, lat: number): [number, number] {
  return [lon - ORIGIN.lon, lat - ORIGIN.lat];
}

export const colombiaRings: [number, number][][] = colombiaShape.rings.map((ring) =>
  ring.map(([lon, lat]) => project(lon, lat)),
);
