# Japan Ski Resort (Interactive Ski Resort Map)

A dark technical-style interactive Japan ski resort map guide built with **React 18 + TypeScript + Tailwind CSS + MapLibre GL JS × OpenFreeMap** (currently featuring six major resorts in Echigo-Yuzawa, designed with separated data and logic for easy expansion to more Japanese ski resorts).

## Features

- **Real Vector Maps (No API Key Required)**: Integrates MapLibre GL JS with OpenFreeMap (supporting `Fiord` / `Dark` / `Liberty` vector styles and standard `OSM` raster tile switching), including same-origin `maplibre-gl-csp-worker.js` support.
- **Auto-Revealing Dynamic Ski Trails & On-Mountain Facilities on Zoom**: Zooming into a resort area (or clicking the one-click fit button in the inspector) automatically displays difficulty-colored trails, dashed aerialway lift lines, and facility POI pins (`Restaurant` / `Restroom` / `Medical` / `Rental` / `Shuttle`), all supporting interactive popups and layer filtering.
- **Resort Spec Overview Table & Side-by-Side PK**: Supports sorting by shuttle time, reference ticket price, or S-Turn rating, filtering by night skiing, and comparing any 2–3 resorts side by side.
- **Pre-Trip & Snowboard Practice Checklist**: Built-in gear checklist and general evergreen tips, supporting adding/deleting custom personal items automatically persisted in browser `localStorage`.
- **Responsive Design**: Split-pane layout on desktop; full-screen map paired with a Google Maps-style 3-state bottom sheet on mobile.

## Quick Start

```bash
npm install
npm run dev
```

Build production static files (output to `dist/`, ready to deploy directly to GitHub Pages, Vercel, or Cloudflare Pages):

```bash
npm run build
npm run preview
```

## Data & Architecture (How to Add a Resort)

All resort and site configurations are centralized in `src/data/`, while components and logic (`src/lib/`, `src/hooks/`, `src/components/`) contain no hardcoded resort IDs:

- `src/data/resorts.json`: Basic resort info, coordinates, operating hours, lift tickets, shuttles, rentals, and S-Turn strategy. To add a new resort, simply append an object to the array and it will automatically appear on the map, comparison table, and PK view.
- `src/data/trails.json`: Dynamic ski trails (`runs`), lifts (`lifts`), on-mountain facility POI pins (`pois`), and resort bounding boxes (`boundsByResort`).
- `src/data/siteConfig.json`: Site title, season tag, central transit hub, and default map viewport.
- `src/data/checklist.json`: Default pre-trip checklist items and general pre-trip tips.
