import { colombiaRings, project } from '../map3d/projection';
import type { Region } from '../data/catalog';

// View box in projected degrees, wide enough to include San Andrés to the north-west.
const VIEW = { minX: -8.2, minY: -9.2, width: 16, height: 22.4 };
const toSvg = ([x, y]: [number, number]) => [x, -y] as const;
const outline = colombiaRings
  .map((ring) => 'M' + ring.map((point) => toSvg(point).map((n) => n.toFixed(2)).join(' ')).join('L') + 'Z')
  .join('');

/**
 * Flat map used as the poster before the 3D scene loads and as the fallback
 * when WebGL is unavailable or the 3D module fails.
 */
export default function ColombiaSvg({ regions, activeId, label }: { regions: Region[]; activeId: string | null; label: string }) {
  return (
    <svg
      className="colombia-svg"
      viewBox={`${VIEW.minX} ${-VIEW.minY - VIEW.height} ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={label}
    >
      <path className="colombia-land" d={outline} />
      {regions.map((region) => {
        const [x, y] = toSvg(project(region.lon, region.lat));
        const active = region.id === activeId;
        return (
          <g key={region.id} className={active ? 'map-pin is-active' : 'map-pin'} transform={`translate(${x} ${y})`}>
            {region.id === 'san-andres' && <circle className="map-island" r=".22" />}
            <circle className="map-pin-halo" r={active ? 0.75 : 0} />
            <circle className="map-pin-dot" r={active ? 0.32 : 0.22} />
          </g>
        );
      })}
    </svg>
  );
}
