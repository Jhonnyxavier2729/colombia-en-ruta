# Pereira en ruta

Independent Spanish-language travel showcase built with React, TypeScript, Vite, Framer Motion, and an optional, lazily loaded Three.js map. It is not affiliated with Cattleya SER and does not process reservations or payments.

## Local development

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The catalog uses first-party published per-person rates and the operator's public WhatsApp number. The app drafts a message without sending it. The route map is a schematic, not a navigation aid; the itinerary remains accessible without WebGL. See [SOURCES.md](./SOURCES.md) for rates, provenance, and photo licenses.
