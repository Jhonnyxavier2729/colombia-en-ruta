import { useEffect, useRef } from 'react';
import * as THREE from 'three';

type SceneProps = {
  tourId: string;
  turn: number;
  onReady: () => void;
  onUnavailable: () => void;
};

const routePoints = {
  frailes: [[-4.6, 1.6], [-2.2, 0.7], [-0.7, -0.45], [1.6, -0.8], [3.8, -2.35]],
  pastora: [[-4.6, 1.6], [-2.2, 0.7], [-0.45, -0.3], [0.8, -1.7], [1.8, -3]],
  'cafe-termales': [[-4.6, 1.6], [-2.5, 2.25], [-0.8, 1.4], [2, 2.15], [3.95, 1.7], [2.1, 2.8], [-2.6, 2.7], [-4.6, 1.6]],
};
const routeColor = { frailes: '#dcf775', pastora: '#aaf3c2', 'cafe-termales': '#ffca8b' };

function terrainHeight(x: number, z: number) {
  const ridge = 1.68 * Math.exp(-((x - 2.9) ** 2 / 7 + (z + 0.9) ** 2 / 2.7));
  const ridge2 = 1.32 * Math.exp(-((x + 1.3) ** 2 / 6 + (z + 1.7) ** 2 / 3.8));
  const ripples = 0.16 * Math.sin(x * 1.23 + z * 0.72) + 0.12 * Math.cos(z * 2.1 - x * 0.48);
  return ridge + ridge2 + ripples + 0.23;
}

function landscape() {
  const geometry = new THREE.PlaneGeometry(12.3, 7.5, 104, 66);
  geometry.rotateX(-Math.PI / 2);
  const vertex = geometry.attributes.position;
  const colors: number[] = [];
  const low = new THREE.Color('#235749');
  const high = new THREE.Color('#5b8964');
  const accent = new THREE.Color('#b0b88a');
  for (let index = 0; index < vertex.count; index++) {
    const x = vertex.getX(index);
    const z = vertex.getZ(index);
    const height = terrainHeight(x, z);
    vertex.setY(index, height);
    const color = low.clone().lerp(high, THREE.MathUtils.clamp(height / 1.75, 0, 1));
    color.lerp(accent, THREE.MathUtils.smoothstep(height, 1.3, 2.3) * 0.4);
    colors.push(color.r, color.g, color.b);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: THREE.DoubleSide }));
}

function surfaceCurve(points: number[][], margin: number) {
  const flat = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  return new THREE.CatmullRomCurve3(flat.getPoints(88).map((point) => (
    new THREE.Vector3(point.x, terrainHeight(point.x, point.z) + margin, point.z)
  )));
}

function addTerrainDetails(world: THREE.Group) {
  const darkRiver = surfaceCurve([[-5.9, 2.1], [-3.7, 1.4], [-1.6, 0.6], [0.5, 0.2], [2.9, -0.6], [5.8, -1.2]], 0.03);
  world.add(new THREE.Mesh(new THREE.TubeGeometry(darkRiver, 104, 0.047, 5, false), new THREE.MeshBasicMaterial({ color: '#72b5ae' })));
  const lines = new THREE.LineBasicMaterial({ color: '#cee5bd', transparent: true, opacity: 0.24 });
  for (let row = 0; row < 17; row++) {
    const z = -3.6 + row * 0.44;
    const points = Array.from({ length: 90 }, (_, index) => {
      const x = -6 + index * 12 / 89;
      const drift = z + 0.045 * Math.sin(x * 1.05);
      return new THREE.Vector3(x, terrainHeight(x, drift) + 0.013, drift);
    });
    world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), lines));
  }
}

function makeRoute(id: keyof typeof routePoints) {
  const points = routePoints[id];
  const group = new THREE.Group();
  const color = routeColor[id];
  const curve = surfaceCurve(points, 0.1);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 100, 0.031, 6, false), new THREE.MeshBasicMaterial({ color })));
  for (const [x, z] of id === 'cafe-termales' ? points.slice(0, 5).filter((_, index) => [0, 2, 4].includes(index)) : [points[0], points[1], points[3], points[4]]) {
    const height = terrainHeight(x, z);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 10), new THREE.MeshBasicMaterial({ color }));
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.19, 22), new THREE.MeshBasicMaterial({ color: '#162b23', side: THREE.DoubleSide }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, height + 0.062, z);
    pin.position.set(x, height + 0.14, z);
    group.add(pin, pad);
  }
  return group;
}

function disposeWorld(world: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  world.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
      geometries.add(object.geometry);
      for (const material of [object.material].flat()) materials.add(material);
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

export default function RouteScene({ tourId, turn, onReady, onUnavailable }: SceneProps) {
  const panel = useRef<HTMLDivElement>(null);
  const update = useRef<((id: string, step: number) => void) | null>(null);

  useEffect(() => {
    const container = panel.current;
    if (!container) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch {
      onUnavailable();
      return;
    }
    renderer.setClearColor('#142b22');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.append(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 80);
    camera.position.set(7.3, 10.8, 10.1);
    camera.lookAt(0, 0.35, 0);
    const world = new THREE.Group();
    world.add(landscape());
    addTerrainDetails(world);
    const routes = Object.fromEntries(Object.keys(routePoints).map((key) => [key, makeRoute(key as keyof typeof routePoints)]));
    Object.values(routes).forEach((route) => world.add(route));
    scene.add(world, new THREE.HemisphereLight('#e7f6d0', '#254940', 2.25));
    const sun = new THREE.DirectionalLight('#faffd5', 2.1);
    sun.position.set(-5, 8, 3);
    scene.add(sun);

    let frame = 0;
    let visible = true;
    let hasRendered = false;
    let disposed = false;

    function requestRender() {
      if (frame || !visible || document.hidden || disposed) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!visible || document.hidden || disposed) return;
        renderer.render(scene, camera);
        if (!hasRendered) {
          hasRendered = true;
          onReady();
        }
      });
    }

    function resize() {
      if (!container) return;
      const { clientWidth: width, clientHeight: height } = container;
      if (!width || !height) return;
      const aspect = width / height;
      const halfWidth = Math.max(7.8, 4 * aspect);
      const halfHeight = halfWidth / aspect;
      Object.assign(camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight });
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      requestRender();
    }

    update.current = (id, step) => {
      Object.entries(routes).forEach(([key, route]) => { route.visible = key === id; });
      world.rotation.y = step * Math.PI / 6;
      requestRender();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestRender();
    });
    visibility.observe(container);
    function handleContextLoss(event: Event) {
      event.preventDefault();
      onUnavailable();
    }
    renderer.domElement.addEventListener('webglcontextlost', handleContextLoss);
    document.addEventListener('visibilitychange', requestRender);
    resize();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      update.current = null;
      observer.disconnect();
      visibility.disconnect();
      document.removeEventListener('visibilitychange', requestRender);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLoss);
      disposeWorld(world);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onReady, onUnavailable]);

  useEffect(() => {
    update.current?.(tourId, turn);
  }, [tourId, turn]);

  return <div className="route-canvas" ref={panel} aria-hidden="true" />;
}
