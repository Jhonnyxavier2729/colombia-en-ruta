# Colombia en Ruta

Independent catalog of tours run by local agencies across Colombia: Eje Cafetero, Antioquia, Cartagena, Santa Marta and San Andrés. Built with React, TypeScript and Vite. It is not affiliated with the listed operators and does not process reservations or payments.

## Local development

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
npm run images   # regenerate WebP variants after adding or replacing a photo
npm run map      # regenerate the Colombia outline used by the map
```

The catalog uses first-party published rates when available; otherwise, it marks the price as a direct inquiry. Each experience links to its operator's publicly listed WhatsApp number, and the visitor decides whether to send the prepared draft. The draft is always written in Spanish, the operators' language. Google Maps locations are destination references, not turn-by-turn routes. See [SOURCES.md](./SOURCES.md) for rates, source links, and photo licenses.

## Map hero

The top of the page shows a 3D map of Colombia and, under it, a horizontal carousel of the most popular destination in each region. The carousel slides on its own every six seconds and the map follows it; clicking a card or a pin jumps there. It slides one card at a time in an endless loop and holds still only while a card has keyboard focus, while it is off-screen, and with reduced motion. Popularity is the Google Maps rating of each tour's destination (not of the operator), weighted by review count; the figures, links and check date live in each tour's `rating` field. It follows the motion and 3D research in `../pereira-motion-3d-stack.md`:

- All text, links and region buttons are plain HTML and work without WebGL.
- An SVG map is shown first as a poster. It stays as the fallback when WebGL is unavailable or the 3D module fails to load.
- The 3D module (Three.js) loads only after the visitor first moves the pointer, touches, scrolls or types, and only while the hero is near the viewport, so it never competes with the first paint. The relief geometry is built in a Web Worker (`src/map3d/relief.worker.ts`), and the idle sway renders at about 30 fps.
- Three.js loads in its own chunk (`src/map3d/createColombiaScene.ts`) only once the section is near the viewport.
- The relief is a stylized low-poly model built in code (`src/map3d/terrain.ts`): heights come from hand-placed ridge lines for the three Andean cordilleras and the Sierra Nevada de Santa Marta, not from elevation data. It is illustrative, not elevation data.
- With motion allowed, the view sways slowly, follows the mouse on desktop and the active pin pulses. The render loop pauses whenever the map is off-screen or the tab is hidden. With reduced motion, it renders only when the selected region changes and the camera jumps instead of flying. Pixel ratio is capped at 1.5, and resources are released on unmount.
- The canvas ignores pointer input, so touch scrolling is never captured. The pins have small HTML buttons on top for mouse users; the region picker remains the accessible control.

## Languages

The interface and catalog content are available in Spanish, English and Portuguese. English is the default; the visitor's saved choice wins on later visits. The flag dropdown in the header (Colombia for Spanish, the United States for English, Brazil for Portuguese) changes the whole page and remembers the choice. UI strings live in `src/i18n/ui.*.json`. Translations of tours, regions, categories and photo captions live in `src/i18n/content.*.json`. Tests check that every key and every catalog item is translated.

## Images

Photos live in `public/images` as the original licensed JPEGs. `npm run images` (sharp) writes resized WebP copies to `public/images/optimized` and the size list to `src/imageManifest.json`; the page serves those through `srcset`, with the JPEG as fallback. A test fails if a catalog photo has no generated variants.
