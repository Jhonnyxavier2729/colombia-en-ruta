# Colombia en Ruta

![Colombia en Ruta: tours from local agencies across Colombia](docs/portfolio/colombiaenruta-portada-1920.png)

**Colombia en Ruta** is a catalog of tours run by local agencies across Colombia. It brings together 10 tours from 8 agencies in five regions (Eje Cafetero, Antioquia, Cartagena, Santa Marta and San Andrés) with the rates each agency publishes, the stops of each route and a direct WhatsApp contact with whoever runs it. It is an independent catalog: it is not affiliated with the agencies and it does not take reservations or payments.

## Try it

**[colombia-en-ruta.vercel.app](https://colombia-en-ruta.vercel.app)**

No sign-up needed. The site opens in English; switch to Spanish or Portuguese with the flag in the header.

## What is it for?

- **Compare before you write to anyone.** Price, duration, stops and agency for every tour, side by side on one page.
- **Talk to the agency directly.** Each tour links to its own operator's WhatsApp, with no middleman and no commission.
- **Know what you would pay.** Pick the group size and date, and the site shows the rate that applies and its conditions.
- **Trust the information.** Every rate, contact and photo comes from a first-party source listed in [SOURCES.md](SOURCES.md).

## Features

- **3D map of Colombia:** a low-poly relief with a pin per region. It follows the destination carousel on its own, and clicking a pin or a card jumps there.
- **Most popular destinations:** a carousel ranked by each destination's Google Maps rating, weighted by its number of reviews.
- **Catalog:** six tours per page, with filters by category, region, agency and price per person.
- **Rates as published:** per person by group size, "from" a starting price, or on request when the agency does not publish one.
- **Quote:** choose a tour, the number of travelers and a date; the site prepares a WhatsApp message for the agency, which you decide whether to send. The message is always in Spanish, the agencies' language.
- **Route explorer:** the stops of each tour and its destination on Google Maps.
- **Three languages:** English, Spanish and Portuguese, including every tour, region and photo caption. The site remembers your choice.
- **Works on your phone:** every section adapts to small displays, and the map never gets in the way of scrolling on a touch screen.
- **Accessible:** keyboard navigation, reduced-motion support and a plain SVG map when 3D is not available.

## A trip with Colombia en Ruta

1. **You explore.** The map and the carousel show the most popular destination in each region.
2. **You compare.** You filter the catalog by region, category, agency or price and open the tours you like.
3. **You quote and write.** You choose your group and date, see the rate that applies and send the message to the agency on WhatsApp.

## Run it locally

Requires Node 22.12 or later and npm.

```bash
npm ci
npm run dev
```

The site runs at `http://localhost:5173`. `npm test` runs the tests and `npm run build` creates the production build. It is built with React 19, TypeScript and Vite; the 3D map uses Three.js.

After adding or replacing a photo in `public/images`, run `npm run images` to create its WebP versions.

## Under the hood

- **The 3D map loads only when needed.** The page first shows an SVG map; Three.js loads in its own file after the visitor first moves the pointer, touches, scrolls or types. The relief is built in a Web Worker so the page never freezes, and the map stops rendering when it is off-screen.
- **The relief is illustrative.** Heights come from hand-placed ridge lines for the three Andean cordilleras and the Sierra Nevada de Santa Marta, not from elevation data.
- **Translations are tested.** Interface text lives in `src/i18n/ui.*.json` and catalog content in `src/i18n/content.*.json`; a test fails if any key or tour is missing a translation.
- **Images are optimized.** Photos are served as resized WebP files through `srcset`, with the original JPEG as a fallback.

## Credits

- Logo: original (`public/mark.svg`).
- Photos: licensed images, with their authors and licenses listed in [SOURCES.md](SOURCES.md).
- Typeface: Archivo, under the SIL Open Font License (`public/licenses`).

## Author

- **Jhonny Ramirez**: [@jhonnyxavier2729](https://github.com/jhonnyxavier2729)
