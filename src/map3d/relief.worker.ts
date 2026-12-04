/// <reference lib="webworker" />
import { colombiaRings } from './projection';
import { buildReliefArrays } from './relief';

// Builds the relief off the main thread as soon as the worker starts.
const reliefs = colombiaRings.map(buildReliefArrays);
(self as unknown as DedicatedWorkerGlobalScope).postMessage(
  reliefs,
  reliefs.flatMap(({ positions, colors }) => [positions.buffer, colors.buffer]),
);
