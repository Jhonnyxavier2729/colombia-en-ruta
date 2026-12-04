import { cappedRingDistance, insideByCrossings, reliefAt, ringCrossings } from './terrain';

/**
 * Low-poly relief mesh data, free of Three.js so it can be built in a Web
 * Worker. Heights are sampled once per grid point and fade to zero towards
 * the coast, so mountains never end in a cliff at the jagged clipping edge.
 */
export const BASE_HEIGHT = 0.28;
export const RELIEF_SCALE = 0.85;
const GRID_STEP = 0.06;
const COAST_FADE = 0.45;

export type ReliefArrays = { positions: Float32Array; colors: Float32Array };

const srgbToLinear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const linearRgb = (hex: string) => [1, 3, 5].map((start) => srgbToLinear(parseInt(hex.slice(start, start + 2), 16) / 255));

// Lowland → foothills → páramo → snow, from height 0 to the highest peaks.
// Linear RGB, as Three.js stores colours, so vertex colours blend the same way.
const RELIEF_STOPS: [number, number[]][] = [
  [0, linearRgb('#2c4a37')],
  [0.25, linearRgb('#3f6a46')],
  [0.6, linearRgb('#7f9a5c')],
  [0.95, linearRgb('#c5c99a')],
  [1.25, linearRgb('#f1f2e4')],
];

function reliefColor(height: number, out: Float32Array, at: number) {
  for (let i = 1; i < RELIEF_STOPS.length; i += 1) {
    const [top, color] = RELIEF_STOPS[i];
    if (height <= top || i === RELIEF_STOPS.length - 1) {
      const [bottom, previous] = RELIEF_STOPS[i - 1];
      const t = Math.min(1, Math.max(0, (height - bottom) / (top - bottom)));
      for (let k = 0; k < 3; k += 1) out[at + k] = previous[k] + (color[k] - previous[k]) * t;
      return;
    }
  }
}

const smoothstep = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Triangles of the relief for one outline ring, as flat position and colour arrays. */
export function buildReliefArrays(ring: [number, number][]): ReliefArrays {
  const xs = ring.map(([x]) => x);
  const ys = ring.map(([, y]) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const columns = Math.ceil((Math.max(...xs) - minX) / GRID_STEP) + 1;
  const rows = Math.ceil((Math.max(...ys) - minY) / GRID_STEP) + 1;

  const heights = new Float32Array(columns * rows);
  const coastDistance = cappedRingDistance(ring, COAST_FADE);
  for (let c = 0; c < columns; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      const x = minX + c * GRID_STEP;
      const y = minY + r * GRID_STEP;
      let height = reliefAt(x, y);
      if (height > 0.005) height *= smoothstep(coastDistance(x, y) / COAST_FADE);
      heights[c * rows + r] = height;
    }
  }

  const capacity = (columns - 1) * (rows - 1) * 2 * 9;
  const positions = new Float32Array(capacity);
  const colors = new Float32Array(capacity);
  let length = 0;
  const pushVertex = (c: number, r: number) => {
    const height = heights[c * rows + r];
    positions[length] = minX + c * GRID_STEP;
    positions[length + 1] = BASE_HEIGHT + 0.01 + height * RELIEF_SCALE;
    positions[length + 2] = -(minY + r * GRID_STEP);
    reliefColor(height, colors, length);
    length += 3;
  };
  // A triangle is kept when its centroid is inside the outline. Each row's two
  // triangles have centroids one third and two thirds of the way up the row.
  const lowerCrossings = Array.from({ length: rows - 1 }, (_, r) => ringCrossings(minY + (r + 1 / 3) * GRID_STEP, ring));
  const upperCrossings = Array.from({ length: rows - 1 }, (_, r) => ringCrossings(minY + (r + 2 / 3) * GRID_STEP, ring));
  for (let c = 0; c < columns - 1; c += 1) {
    for (let r = 0; r < rows - 1; r += 1) {
      // Counter-clockwise when seen from above (world -z is north).
      if (insideByCrossings(minX + (c + 2 / 3) * GRID_STEP, lowerCrossings[r])) {
        pushVertex(c, r);
        pushVertex(c + 1, r);
        pushVertex(c + 1, r + 1);
      }
      if (insideByCrossings(minX + (c + 1 / 3) * GRID_STEP, upperCrossings[r])) {
        pushVertex(c, r);
        pushVertex(c + 1, r + 1);
        pushVertex(c, r + 1);
      }
    }
  }
  return { positions: positions.slice(0, length), colors: colors.slice(0, length) };
}
