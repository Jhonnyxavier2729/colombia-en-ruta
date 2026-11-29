import { Component, lazy, Suspense, useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { FiBox, FiCompass, FiRotateCcw, FiRotateCw } from 'react-icons/fi';
import type { Tour } from './App';
import { photos } from './photoCredits';

const RouteScene = lazy(() => import('./RouteScene'));
const schematic = {
  frailes: { line: 'M91 229C156 233 163 160 225 159S323 179 359 107 442 72 491 64', end: [491, 64] },
  pastora: { line: 'M91 229C156 233 163 160 225 159S285 104 304 73 342 60 387 51', end: [387, 51] },
  'cafe-termales': { line: 'M91 229C170 251 227 261 284 226S386 228 459 181 485 152 509 152', end: [509, 152] },
};

function FlatMap({ tourId }: { tourId: string }) {
  const path = schematic[tourId as keyof typeof schematic] ?? schematic.frailes;
  return (
    <svg className="flat-map" viewBox="0 0 600 300" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="terrain-glow" cx="66%" cy="35%" r="75%">
          <stop stopColor="#385a49" /><stop offset="1" stopColor="#152b22" />
        </radialGradient>
        <pattern id="map-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0v24" fill="none" stroke="#a7c9b4" strokeOpacity=".10" />
        </pattern>
      </defs>
      <rect width="600" height="300" fill="url(#terrain-glow)" />
      <rect width="600" height="300" fill="url(#map-grid)" />
      <g fill="none" stroke="#a4c5ad" strokeOpacity=".34" transform="translate(296 80)">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((index) => (
          <path key={index} transform={`scale(${0.25 + index * .13})`} d="M-184 61c-12-28 24-42 46-64 23-25 12-42 49-49 29-6 51 25 85 8 31-16 47-39 82-28 26 9 19 33 54 43 33 8 58 22 58 46 0 34-56 32-81 54-29 26-62 11-103 4-22-5-49 13-70 10-34-6-100 9-120-24Z" vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <path d="M38 256c73 8 137-25 180-21 63 6 104-43 165-85 58-40 104-41 183-102" fill="none" stroke="#8bc5af" strokeOpacity=".55" strokeWidth="2" />
      <path d={path.line} fill="none" stroke="#172620" strokeWidth="7" strokeLinecap="round" />
      <path d={path.line} fill="none" stroke="#dcf775" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" />
      <circle cx="91" cy="229" r="11" fill="#dcf775" fillOpacity=".21" />
      <circle cx="91" cy="229" r="5" fill="#dcf775" />
      <circle cx={path.end[0]} cy={path.end[1]} r="13" fill="#dcf775" fillOpacity=".25" />
      <circle cx={path.end[0]} cy={path.end[1]} r="5" fill="#dcf775" />
      <text x="106" y="227" fill="#f7f8ec" fontSize="13" fontFamily="system-ui" fontWeight="700">Pereira</text>
    </svg>
  );
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed
      ? <p className="map-status" role="status">No se pudo cargar el 3D. Puedes seguir con el mapa ilustrado.</p>
      : this.props.children;
  }
}

export default function RouteExplorer({ tour, tours, onSelect }: { tour: Tour; tours: Tour[]; onSelect: (tour: Tour) => void }) {
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [turn, setTurn] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const handleFailure = useCallback(() => {
    setUnavailable(true);
    setReady(false);
  }, []);
  const handleReady = useCallback(() => setReady(true), []);

  return (
    <section className="explorer section-space" id="explorar" aria-labelledby="explorer-title">
      <div className="shell">
        <div className="section-heading explorer-heading">
          <div>
            <p className="eyebrow"><span className="short-rule" /> El territorio</p>
            <h2 id="explorer-title">Explora el recorrido</h2>
          </div>
          <p>Elige una experiencia y mira sus paradas. El relieve es una ilustración, no sirve para navegar.</p>
        </div>
        <div className="explorer-grid">
          <div className="explorer-view">
            <div className="map-frame">
              <FlatMap tourId={tour.id} />
              <span className="map-badge"><FiCompass aria-hidden="true" /> Eje Cafetero · Mapa ilustrado</span>
              {active && !unavailable && (
                <SceneBoundary>
                  <Suspense fallback={<p className="map-status" role="status">Cargando mapa 3D…</p>}>
                    <RouteScene tourId={tour.id} turn={turn} onReady={handleReady} onUnavailable={handleFailure} />
                  </Suspense>
                </SceneBoundary>
              )}
              {unavailable && <p className="map-status" role="status">El 3D no está disponible en este dispositivo. Sigue explorando con la ilustración.</p>}
            </div>
            <div className="map-tools">
              <button
                type="button"
                className="button button-map"
                onClick={() => {
                  if (active) {
                    setReady(false);
                    setUnavailable(false);
                    setTurn(0);
                  }
                  setActive(!active);
                }}
                aria-pressed={active}
              >
                <FiBox aria-hidden="true" /> {active ? 'Volver a la ilustración' : 'Abrir mapa 3D'}
              </button>
              {ready && (
                <div className="map-rotation" role="group" aria-label="Rotación del mapa 3D">
                  <button type="button" aria-label="Girar a la izquierda" onClick={() => setTurn((current) => current - 1)}><FiRotateCcw aria-hidden="true" /></button>
                  <button type="button" aria-label="Girar a la derecha" onClick={() => setTurn((current) => current + 1)}><FiRotateCw aria-hidden="true" /></button>
                  <button type="button" onClick={() => setTurn(0)}>Restablecer</button>
                </div>
              )}
            </div>
          </div>
          <aside className="itinerary" aria-labelledby="itinerary-title">
            <div className="itinerary-copy">
              <label className="field itinerary-field">
                <span>Experiencia en el mapa</span>
                <select value={tour.id} onChange={(event) => {
                  const next = tours.find((item) => item.id === event.target.value);
                  if (next) onSelect(next);
                }}>
                  {tours.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
              </label>
              <h3 id="itinerary-title">Paradas del recorrido</h3>
              <ol className="route-stops">
                {tour.stops.map((stop, index) => <li key={`${stop}-${index}`}>{stop}</li>)}
              </ol>
              <a href="#cotizar" className="button button-primary">Cotizar este recorrido</a>
            </div>
            {tour.id === 'cafe-termales' && <figure className="itinerary-photo"><img src="/images/coffee.jpg" alt={photos.coffee.alt} loading="lazy" /><figcaption>{photos.coffee.caption}</figcaption></figure>}
          </aside>
        </div>
      </div>
    </section>
  );
}
