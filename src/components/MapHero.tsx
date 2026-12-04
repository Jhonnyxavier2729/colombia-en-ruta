import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FiArrowRight } from 'react-icons/fi';
import { popularRegions, regions, tours, toursIn } from '../data/catalog';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useI18n } from '../i18n/I18n';
import type { ColombiaScene } from '../map3d/createColombiaScene';
import ColombiaSvg from './ColombiaSvg';
import Photo from './Photo';
import Rating from './Rating';

/** Time each destination stays selected before the carousel moves on. */
const SLIDE_MS = 6000;

/**
 * Cheap feature check. Creating a test WebGL context here would cost up to a
 * second on devices without a GPU; if the real context fails later, the scene
 * throws and the SVG map stays.
 */
function supportsWebGL() {
  return typeof window.WebGLRenderingContext === 'function';
}

/**
 * Hero: intro and a 3D map of Colombia, with a horizontal carousel of the most
 * popular destinations (by Google Maps rating) underneath. The carousel slides
 * on its own, one card at a time in an endless loop, and the map follows it.
 * It holds still only while a slide has keyboard focus, while off-screen, and
 * with reduced motion. Picking a slide or a pin jumps there and carries on.
 */
export default function MapHero({ onPickRegion }: { onPickRegion: (regionId: string) => void }) {
  const i18n = useI18n();
  const reduced = usePrefersReducedMotion();
  // `step` walks through two copies of the slides so the track can keep moving
  // left forever; after the second copy starts it snaps back without a transition.
  const [step, setStep] = useState(0);
  const [instant, setInstant] = useState(false);
  const [focused, setFocused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [has3d, setHas3d] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const sceneRef = useRef<ColombiaScene | null>(null);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const total = popularRegions.length;
  const index = step % total;
  const activeId = popularRegions[index].region.id;
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const running = !reduced && !focused && onScreen;

  // The flat SVG map is the poster. The 3D module loads once the visitor engages
  // with the page (moves the pointer, touches, scrolls or types) and the hero is
  // near the viewport, so it never competes with the first paint.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !supportsWebGL()) return undefined;
    const ENGAGE_EVENTS = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown'] as const;
    let cancelled = false;
    let near = false;
    let engaged = false;
    let started = false;
    const stopListening = () => ENGAGE_EVENTS.forEach((type) => window.removeEventListener(type, onEngage));
    const start = async () => {
      if (started || !near || !engaged) return;
      started = true;
      stopListening();
      observer.disconnect();
      try {
        const { createColombiaScene } = await import('../map3d/createColombiaScene');
        if (cancelled || !canvasRef.current) return;
        const scene = createColombiaScene(canvasRef.current, regions, { labels: labelsRef.current, motion: !reducedRef.current });
        scene.setFocus(activeIdRef.current, false);
        sceneRef.current = scene;
        // Keep the flat map until the relief is in, so the 3D view never appears half built.
        await scene.ready;
        if (!cancelled) setHas3d(true);
      } catch {
        setHas3d(false); // keep the SVG map
      }
    };
    function onEngage() {
      engaged = true;
      start();
    }
    const observer = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      start();
    }, { rootMargin: '200px' });
    observer.observe(section);
    ENGAGE_EVENTS.forEach((type) => window.addEventListener(type, onEngage, { passive: true }));
    return () => {
      cancelled = true;
      observer.disconnect();
      stopListening();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Hold the carousel while the hero is off-screen.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    sceneRef.current?.setFocus(activeId, !reducedRef.current);
  }, [activeId]);

  useEffect(() => {
    sceneRef.current?.setMotion(!reduced);
  }, [reduced]);

  // Slide the track so the current card sits at the left edge.
  useLayoutEffect(() => {
    const place = () => {
      const track = trackRef.current;
      const slide = track?.children[step] as HTMLElement | undefined;
      if (track && slide) track.style.transform = `translateX(${-slide.offsetLeft}px)`;
    };
    place();
    const observer = new ResizeObserver(place);
    if (viewportRef.current) observer.observe(viewportRef.current);
    return () => observer.disconnect();
  }, [step]);

  // Re-enable the transition on the frame after a snap back.
  useEffect(() => {
    if (!instant) return undefined;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)));
    return () => cancelAnimationFrame(frame);
  }, [instant]);

  const pick = (regionId: string) => setStep(Math.max(0, popularRegions.findIndex(({ region }) => region.id === regionId)));
  const next = () => setStep((current) => current + 1);
  const settle = () => {
    if (step < total) return;
    setInstant(true);
    setStep(step - total);
  };
  const slides = [0, 1].flatMap((copy) => popularRegions.map((item, rank) => ({ ...item, rank, copy })));

  return (
    <section
      ref={sectionRef}
      className="map-hero"
      aria-labelledby="hero-title"
      onFocus={(event) => (event.target as HTMLElement).matches(':focus-visible') && setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <div className="shell map-hero-grid">
        <div className="map-hero-copy">
          <h1 id="hero-title">{i18n.t('hero.title')}</h1>
          <p className="hero-intro">{i18n.t('hero.intro', { tours: tours.length, regions: regions.length })}</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#experiencias">{i18n.t('hero.cta')} <FiArrowRight className="button-arrow" aria-hidden="true" /></a>
          </div>
        </div>

        <div className="map-panel">
          <div className={has3d ? 'map-stage has-3d' : 'map-stage'}>
            <ColombiaSvg regions={regions} activeId={activeId} label={i18n.t('map.label')} />
            <div ref={canvasRef} className="map-canvas" />
            {/* Mouse shortcuts over the 3D pins; the carousel is the accessible control. */}
            <div ref={labelsRef} className="map-labels" aria-hidden="true">
              {regions.map((base) => (
                <button key={base.id} type="button" tabIndex={-1} data-pin={base.id} className={base.id === activeId ? 'map-label is-active' : 'map-label'} onClick={() => pick(base.id)}>
                  <span>{i18n.region(base).name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="shell hero-carousel" aria-roledescription="carousel" aria-label={i18n.t('map.pick')}>
        <div className="hero-carousel-viewport" ref={viewportRef}>
          <ol
            className="hero-carousel-track"
            ref={trackRef}
            style={instant ? { transition: 'none' } : undefined}
            onTransitionEnd={(event) => event.target === event.currentTarget && settle()}
          >
            {slides.map(({ region: base, topTour, rank, copy }, position) => {
              const region = i18n.region(base);
              const active = position === step;
              const photo = i18n.photo(topTour.id);
              // The second copy only exists for the endless loop; keep it out of the accessibility tree.
              const clone = copy === 1;
              return (
                <li key={base.id + '-' + copy} className={active ? 'hero-slide is-active' : 'hero-slide'} aria-current={active ? 'true' : undefined} aria-hidden={clone || undefined}>
                  <button type="button" className="hero-slide-select" onClick={() => pick(base.id)} aria-pressed={clone ? undefined : base.id === activeId} tabIndex={clone ? -1 : undefined}>
                    <span className="hero-slide-photo">
                      <Photo src={topTour.image} alt={photo.alt ?? ''} loading="lazy" decoding="async" sizes="120px" />
                    </span>
                    <span className="hero-slide-text">
                      <span className="popular-badge">★ {i18n.t('hero.popular', { rank: rank + 1 })}</span>
                      <span className="hero-slide-region">{region.name} · {i18n.count(toursIn(base.id).length, 'region.countOne', 'region.countMany')}</span>
                      <span className="hero-slide-title">{i18n.tour(topTour).title}</span>
                      <Rating tour={topTour} tone="dark" link={false} />
                    </span>
                  </button>
                  <a className="hero-slide-link" href="#experiencias" onClick={() => onPickRegion(base.id)} tabIndex={clone ? -1 : undefined}>
                    {i18n.t('region.cta', { region: region.name })} <FiArrowRight aria-hidden="true" />
                  </a>
                  {active && !reduced && (
                    <span
                      className="carousel-progress"
                      style={{ animationDuration: SLIDE_MS + 'ms', animationPlayState: running ? 'running' : 'paused' }}
                      onAnimationEnd={next}
                      aria-hidden="true"
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
