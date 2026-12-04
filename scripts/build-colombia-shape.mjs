// Extracts Colombia's outline from Natural Earth (public domain, via the
// world-atlas package) into src/data/colombiaShape.json. Only rings large
// enough to read at map scale are kept; San Andrés is drawn as a marker.
import { readFile, writeFile } from 'node:fs/promises';
import { feature } from 'topojson-client';

const COLOMBIA_ID = '170';
const MIN_AREA = 0.05; // square degrees
const MIN_STEP = 0.04; // degrees between kept points

const atlas = JSON.parse(await readFile('node_modules/world-atlas/countries-50m.json', 'utf8'));
const countries = feature(atlas, atlas.objects.countries);
const colombia = countries.features.find((country) => String(country.id) === COLOMBIA_ID);
if (!colombia) throw new Error('Colombia not found in world-atlas');

const polygons = colombia.geometry.type === 'Polygon' ? [colombia.geometry.coordinates] : colombia.geometry.coordinates;

function ringArea(ring) {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  return Math.abs(area / 2);
}

function simplify(ring) {
  const kept = [ring[0]];
  for (const point of ring.slice(1)) {
    const last = kept[kept.length - 1];
    if (Math.hypot(point[0] - last[0], point[1] - last[1]) >= MIN_STEP) kept.push(point);
  }
  return kept.map(([lon, lat]) => [Number(lon.toFixed(3)), Number(lat.toFixed(3))]);
}

const rings = polygons
  .map((polygon) => polygon[0])
  .filter((ring) => ringArea(ring) >= MIN_AREA)
  .map(simplify);

await writeFile('src/data/colombiaShape.json', JSON.stringify({ source: 'Natural Earth 1:50m via world-atlas', rings }) + '\n');
console.log(`Wrote ${rings.length} rings, ${rings.reduce((sum, ring) => sum + ring.length, 0)} points.`);
