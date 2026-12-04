import { project } from './projection';

/**
 * Stylized, illustrative relief of Colombia's mountains. Heights come from
 * distance to hand-placed ridge lines (the three Andean cordilleras and the
 * Sierra Nevada de Santa Marta), not from elevation data, so the shape reads
 * as "Andes here" without pretending to be a navigation map.
 */
type Ridge = { points: [number, number][]; height: number; width: number };

const RIDGES: Ridge[] = [
  // Cordillera Occidental
  { points: [[-77.9, 0.9], [-77.0, 2.4], [-76.4, 4.4], [-76.0, 6.3], [-75.9, 7.6]], height: 0.7, width: 0.55 },
  // Cordillera Central
  { points: [[-77.3, 1.0], [-76.3, 2.3], [-75.5, 3.9], [-75.35, 5.0], [-75.5, 6.4], [-75.1, 8.0]], height: 1.05, width: 0.62 },
  // Cordillera Oriental, with the Perijá branch
  { points: [[-76.5, 1.4], [-75.3, 3.0], [-74.2, 4.6], [-73.1, 6.0], [-72.6, 7.3], [-72.9, 9.2], [-72.8, 10.6]], height: 0.95, width: 0.85 },
  // Branch towards the Venezuelan Andes
  { points: [[-72.6, 7.3], [-72.2, 7.6]], height: 0.8, width: 0.5 },
];
const SIERRA_NEVADA = { lon: -73.7, lat: 10.85, height: 1.5, radius: 0.42 };

const projectedRidges = RIDGES.map((ridge) => ({ ...ridge, points: ridge.points.map(([lon, lat]) => project(lon, lat)) }));
const [snX, snY] = project(SIERRA_NEVADA.lon, SIERRA_NEVADA.lat);

function distanceToSegment(px: number, py: number, [ax, ay]: [number, number], [bx, by]: [number, number]) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Cheap deterministic texture so ridges look craggy rather than smooth tubes. */
const roughness = (x: number, y: number) =>
  0.8 + 0.12 * Math.sin(x * 1.9 + Math.sin(y * 1.3)) * Math.cos(y * 1.6 - x * 0.5) + 0.08 * Math.sin(x * 5.3 + y * 3.7) * Math.cos(x * 2.2 - y * 6.1);

/** Height above the lowland plain at a projected point (x east, y north). */
export function reliefAt(x: number, y: number) {
  // Soft union: the highest ridge wins, but neighbouring ranges partly fill the
  // valleys between them, so the Andes read as one massif instead of tubes.
  let highest = 0;
  let sum = 0;
  const add = (value: number) => {
    highest = Math.max(highest, value);
    sum += value;
  };
  for (const ridge of projectedRidges) {
    let distance = Infinity;
    for (let i = 1; i < ridge.points.length; i += 1) {
      distance = Math.min(distance, distanceToSegment(x, y, ridge.points[i - 1], ridge.points[i]));
    }
    add(ridge.height * Math.exp(-((distance / ridge.width) ** 2)));
  }
  add(SIERRA_NEVADA.height * Math.exp(-((Math.hypot(x - snX, y - snY) / SIERRA_NEVADA.radius) ** 2)));
  return (highest + 0.4 * (sum - highest)) * roughness(x, y);
}

export function pointInRing(x: number, y: number, ring: [number, number][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Distance from a point to the closest edge of a closed ring. */
export function distanceToRing(x: number, y: number, ring: [number, number][]) {
  let distance = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    distance = Math.min(distance, distanceToSegment(x, y, ring[j], ring[i]));
  }
  return distance;
}

/**
 * Crossings of a closed ring with the horizontal line at `y`, sorted. A point
 * (x, y) is inside the ring when an odd number of crossings lie to its right;
 * this matches `pointInRing`, but costs one pass per line instead of per point.
 */
export function ringCrossings(y: number, ring: [number, number][]) {
  const crossings: number[] = [];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y) crossings.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
  }
  return crossings.sort((a, b) => a - b);
}

export function insideByCrossings(x: number, crossings: number[]) {
  let right = 0;
  for (let i = crossings.length - 1; i >= 0 && crossings[i] > x; i -= 1) right += 1;
  return right % 2 === 1;
}

/**
 * Distance to the ring, capped at `limit`. Segments are bucketed on a grid of
 * `limit`-sized cells, so each query only checks the segments nearby.
 */
export function cappedRingDistance(ring: [number, number][], limit: number) {
  const buckets = new Map<string, [[number, number], [number, number]][]>();
  const key = (cx: number, cy: number) => cx + ',' + cy;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[j];
    const b = ring[i];
    const x0 = Math.floor(Math.min(a[0], b[0]) / limit);
    const x1 = Math.floor(Math.max(a[0], b[0]) / limit);
    const y0 = Math.floor(Math.min(a[1], b[1]) / limit);
    const y1 = Math.floor(Math.max(a[1], b[1]) / limit);
    for (let cx = x0; cx <= x1; cx += 1) {
      for (let cy = y0; cy <= y1; cy += 1) {
        const list = buckets.get(key(cx, cy));
        if (list) list.push([a, b]);
        else buckets.set(key(cx, cy), [[a, b]]);
      }
    }
  }
  return (x: number, y: number) => {
    const cx = Math.floor(x / limit);
    const cy = Math.floor(y / limit);
    let distance = limit;
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (const [a, b] of buckets.get(key(cx + dx, cy + dy)) ?? []) {
          distance = Math.min(distance, distanceToSegment(x, y, a, b));
        }
      }
    }
    return distance;
  };
}
