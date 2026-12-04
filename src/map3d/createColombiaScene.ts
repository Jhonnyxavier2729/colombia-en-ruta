import * as THREE from 'three';
import { colombiaRings, project } from './projection';
import { BASE_HEIGHT, buildReliefArrays, RELIEF_SCALE, type ReliefArrays } from './relief';
import { reliefAt } from './terrain';

export type MapPoint = { id: string; lon: number; lat: number };
export type ColombiaScene = {
  setFocus: (id: string | null, animate: boolean) => void;
  setMotion: (motion: boolean) => void;
  dispose: () => void;
  /** Resolves once the relief is in place and the scene is worth showing. */
  ready: Promise<void>;
};
type Options = {
  /** Element whose `[data-pin]` children are positioned over the matching pins every frame. */
  labels?: HTMLElement | null;
  /** Idle sway, pointer parallax and pin pulse. Off for reduced motion. */
  motion: boolean;
};

const COLORS = {
  background: '#101c17',
  grid: '#1d3a2d',
  side: '#0e1c15',
  edge: '#dcf775',
  pin: '#b9d77a',
  pinActive: '#dcf775',
  island: '#4f7a52',
};
const TWEEN_MS = 1100;
// Overview frames the mainland plus San Andrés; its distance is fitted to the stage in resize().
const OVERVIEW = { target: new THREE.Vector3(0.2, 0, 1.2), direction: new THREE.Vector3(0, 0.82, 0.57).normalize(), halfWidth: 8.2, halfDepth: 9.2 };
// A focused region pulls the view part of the way towards it and zooms in slightly, keeping the country in frame.
const FOCUS_PULL = 0.12;
const FOCUS_ZOOM = 1;
const UP = new THREE.Vector3(0, 1, 0);

const surfaceY = (x: number, y: number) => BASE_HEIGHT + 0.01 + reliefAt(x, y) * RELIEF_SCALE;

/** Map plane: projected x → world x, projected y (north) → world -z, height → y. */
function toWorld(lon: number, lat: number) {
  const [x, y] = project(lon, lat);
  return new THREE.Vector3(x, surfaceY(x, y), -y);
}

/**
 * Relief data, built in a Web Worker so the ~150 ms of maths never blocks the
 * page. Falls back to the main thread when workers are unavailable.
 */
function loadReliefs(): Promise<ReliefArrays[]> {
  return new Promise((resolve) => {
    const fallback = () => resolve(colombiaRings.map(buildReliefArrays));
    try {
      const worker = new Worker(new URL('./relief.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<ReliefArrays[]>) => {
        worker.terminate();
        resolve(event.data);
      };
      worker.onerror = () => {
        worker.terminate();
        fallback();
      };
    } catch {
      fallback();
    }
  });
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Builds an illustrative low-poly relief of Colombia with one pin per region.
 * It only animates while visible: with motion on, the view sways gently and
 * follows the mouse; with motion off, it renders only when the focus changes.
 * The canvas ignores pointer input so touch scrolling is never captured; the
 * HTML labels on top are the clickable part.
 */
export function createColombiaScene(container: HTMLElement, points: MapPoint[], options: Options): ColombiaScene {
  let motion = options.motion;
  const labels = options.labels ?? null;
  // High-density screens are sharp enough without MSAA, which costs the most there.
  const dense = window.devicePixelRatio >= 2;
  const renderer = new THREE.WebGLRenderer({ antialias: !dense, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, dense ? 1.5 : 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(COLORS.background, 20, 60);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T) => (disposables.push(item), item);

  scene.add(new THREE.HemisphereLight('#f4ffd8', '#0b1510', 1.25));
  const sun = new THREE.DirectionalLight('#fff6e0', 2.6);
  sun.position.set(-10, 12, 4);
  scene.add(sun);

  const grid = new THREE.GridHelper(60, 60, COLORS.grid, COLORS.grid);
  grid.position.set(OVERVIEW.target.x, 0, OVERVIEW.target.z);
  track(grid.geometry);
  const gridMaterial = track(grid.material as THREE.LineBasicMaterial);
  gridMaterial.transparent = true;
  gridMaterial.opacity = 0.6;
  scene.add(grid);

  for (const ring of colombiaRings) {
    const shape = new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, y)));
    const base = new THREE.Mesh(
      track(new THREE.ExtrudeGeometry(shape, { depth: BASE_HEIGHT, bevelEnabled: false })),
      track(new THREE.MeshStandardMaterial({ color: COLORS.side, roughness: 0.95 })),
    );
    base.rotation.x = -Math.PI / 2;
    scene.add(base);

    const edgePoints = ring.map(([x, y]) => new THREE.Vector3(x, BASE_HEIGHT + 0.015, -y));
    const edge = new THREE.LineLoop(track(new THREE.BufferGeometry().setFromPoints(edgePoints)), track(new THREE.LineBasicMaterial({ color: COLORS.edge, transparent: true, opacity: 0.7 })));
    scene.add(edge);
  }

  const stemGeometry = track(new THREE.CylinderGeometry(0.03, 0.03, 1, 8));
  const headGeometry = track(new THREE.SphereGeometry(0.15, 20, 14));
  const pulseGeometry = track(new THREE.RingGeometry(0.22, 0.3, 40));
  const islandGeometry = track(new THREE.CylinderGeometry(0.28, 0.34, 0.2, 20));
  type Pin = { group: THREE.Group; material: THREE.MeshStandardMaterial; pulse: THREE.Mesh; pulseMaterial: THREE.MeshBasicMaterial; head: THREE.Vector3 };
  const pins = new Map<string, Pin>();

  for (const point of points) {
    const base = toWorld(point.lon, point.lat);
    const material = track(new THREE.MeshStandardMaterial({ color: COLORS.pin, emissive: COLORS.pin, emissiveIntensity: 0.25 }));
    const group = new THREE.Group();
    const stem = new THREE.Mesh(stemGeometry, material);
    stem.position.y = 0.5;
    const head = new THREE.Mesh(headGeometry, material);
    head.position.y = 1.05;
    const pulseMaterial = track(new THREE.MeshBasicMaterial({ color: COLORS.pinActive, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    const pulse = new THREE.Mesh(pulseGeometry, pulseMaterial);
    pulse.rotation.x = -Math.PI / 2;
    pulse.position.y = 0.02;
    group.add(stem, head, pulse);
    if (point.id === 'san-andres') {
      base.y = 0;
      const island = new THREE.Mesh(islandGeometry, track(new THREE.MeshStandardMaterial({ color: COLORS.island, roughness: 0.9 })));
      island.position.y = 0.1;
      group.add(island);
    }
    group.position.copy(base);
    scene.add(group);
    pins.set(point.id, { group, material, pulse, pulseMaterial, head: new THREE.Vector3() });
  }

  // Camera rig: the view looks at `target` from `target + offset`, rotated by a small yaw.
  const target = OVERVIEW.target.clone();
  const overviewOffset = OVERVIEW.direction.clone().multiplyScalar(26);
  const offset = overviewOffset.clone();
  let focusedId: string | null = null;
  let tween: { start: number; fromTarget: THREE.Vector3; toTarget: THREE.Vector3; fromOffset: THREE.Vector3; toOffset: THREE.Vector3 } | null = null;
  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
  let frame = 0;
  let visible = true;
  const projected = new THREE.Vector3();
  const size = { width: 1, height: 1 };

  function placeLabels() {
    if (!labels) return;
    for (const element of labels.querySelectorAll<HTMLElement>('[data-pin]')) {
      const pin = pins.get(element.dataset.pin ?? '');
      if (!pin) continue;
      pin.group.updateMatrixWorld();
      projected.set(0, 1.05 * pin.group.scale.y, 0).applyMatrix4(pin.group.matrixWorld).project(camera);
      const x = ((projected.x + 1) / 2) * size.width;
      const y = ((1 - projected.y) / 2) * size.height;
      element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }

  function draw(now: number) {
    if (tween) {
      const progress = easeInOut(Math.min((now - tween.start) / TWEEN_MS, 1));
      target.lerpVectors(tween.fromTarget, tween.toTarget, progress);
      offset.lerpVectors(tween.fromOffset, tween.toOffset, progress);
      if (progress >= 1) tween = null;
    }
    let yaw = 0;
    let lift = 0;
    if (motion) {
      pointer.smoothX += (pointer.x - pointer.smoothX) * 0.06;
      pointer.smoothY += (pointer.y - pointer.smoothY) * 0.06;
      yaw = Math.sin(now * 0.00022) * 0.06 + pointer.smoothX * 0.14;
      lift = pointer.smoothY * 0.06;
    }
    camera.position.copy(offset).applyAxisAngle(UP, yaw);
    camera.position.y *= 1 + lift;
    camera.position.add(target);
    camera.lookAt(target);

    const active = focusedId ? pins.get(focusedId) : undefined;
    for (const pin of pins.values()) {
      pin.pulseMaterial.opacity = 0;
    }
    if (active) {
      const cycle = motion ? (now % 1800) / 1800 : 0.35;
      active.pulse.scale.setScalar(1 + cycle * 2.2);
      active.pulseMaterial.opacity = 0.75 * (1 - cycle);
    }
    renderer.render(scene, camera);
    placeLabels();
  }

  const animating = () => visible && (motion || tween !== null);
  // The idle sway is slow, so it renders at ~30 fps; tweens and pointer moves get every frame.
  const IDLE_FRAME_MS = 32;
  let lastDraw = 0;
  function loop(now: number) {
    const settled = !tween && Math.abs(pointer.x - pointer.smoothX) < 0.002 && Math.abs(pointer.y - pointer.smoothY) < 0.002;
    if (!settled || now - lastDraw >= IDLE_FRAME_MS) {
      draw(now);
      lastDraw = now;
    }
    frame = animating() ? requestAnimationFrame(loop) : 0;
  }
  function wake() {
    if (!frame && animating()) frame = requestAnimationFrame(loop);
    else if (!frame) draw(performance.now());
  }

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    size.width = width;
    size.height = height;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Distance at which the whole country fits, with margin for the idle sway.
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fitHeight = (OVERVIEW.halfDepth * OVERVIEW.direction.y) / tan;
    const fitWidth = OVERVIEW.halfWidth / (tan * camera.aspect);
    const distance = Math.max(fitHeight, fitWidth) * 1.22;
    overviewOffset.copy(OVERVIEW.direction).multiplyScalar(distance);
    if (!tween) offset.copy(overviewOffset).multiplyScalar(focusedId ? FOCUS_ZOOM : 1);
    scene.fog = new THREE.Fog(COLORS.background, distance * 0.9, distance * 2.2);
    draw(performance.now());
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  visibility.observe(container);

  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const onPointerMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect();
    pointer.x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    pointer.y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
  };
  if (finePointer) window.addEventListener('pointermove', onPointerMove, { passive: true });

  function highlight(id: string | null) {
    for (const [pinId, pin] of pins) {
      const active = pinId === id;
      pin.material.color.set(active ? COLORS.pinActive : COLORS.pin);
      pin.material.emissive.set(active ? COLORS.pinActive : COLORS.pin);
      pin.material.emissiveIntensity = active ? 0.8 : 0.2;
      pin.group.scale.setScalar(active ? 1.3 : 0.85);
    }
    labels?.querySelectorAll<HTMLElement>('[data-pin]').forEach((element) => element.classList.toggle('is-active', element.dataset.pin === id));
  }

  function setFocus(id: string | null, animate: boolean) {
    const point = points.find((item) => item.id === id);
    const toTarget = point ? OVERVIEW.target.clone().lerp(toWorld(point.lon, point.lat).setY(0), FOCUS_PULL) : OVERVIEW.target.clone();
    const toOffset = overviewOffset.clone().multiplyScalar(point ? FOCUS_ZOOM : 1);
    focusedId = point ? point.id : null;
    highlight(focusedId);
    if (animate) {
      tween = { start: performance.now(), fromTarget: target.clone(), toTarget, fromOffset: offset.clone(), toOffset };
    } else {
      tween = null;
      target.copy(toTarget);
      offset.copy(toOffset);
    }
    wake();
  }

  resize();

  let disposed = false;
  const ready = loadReliefs().then((reliefs) => {
    if (disposed) return;
    const material = track(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }));
    for (const { positions, colors } of reliefs) {
      // flatShading derives normals in the shader, so none are computed here.
      const geometry = track(new THREE.BufferGeometry());
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      scene.add(new THREE.Mesh(geometry, material));
    }
    draw(performance.now());
  });

  return {
    ready,
    setFocus,
    setMotion(next) {
      motion = next;
      wake();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      if (finePointer) window.removeEventListener('pointermove', onPointerMove);
      for (const item of disposables) item.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
