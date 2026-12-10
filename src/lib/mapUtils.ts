import type { StyleSpecification } from 'maplibre-gl';
import type { MapStyleKey, PoiCategory, TrailDifficulty } from '../types/ski';

export const TRAIL_REVEAL_ZOOM = 12.8;

const OSM_RASTER_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-tiles',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

export const MAP_STYLES: Record<
  MapStyleKey,
  { label: string; style: string | StyleSpecification }
> = {
  fiord: { label: '峽灣', style: 'https://tiles.openfreemap.org/styles/fiord' },
  dark: { label: '暗夜', style: 'https://tiles.openfreemap.org/styles/dark' },
  liberty: { label: '地形', style: 'https://tiles.openfreemap.org/styles/liberty' },
  osm: { label: '標準', style: OSM_RASTER_STYLE },
};

export const TRAIL_DIFFICULTY_META: Record<
  TrailDifficulty,
  { label: string; color: string; textColor: string; borderColor ?: string }
> = {
  easy: { label: '初級', color: '#22C55E', textColor: '#0C1117' },
  intermediate: { label: '中級', color: '#EF4444', textColor: '#FFFFFF' },
  advanced: {
    label: '高級',
      color: '#111827',
        textColor: '#F8FAFC',
          borderColor: 'rgba(226, 232, 240, 0.55)',
  },
  freeride: { label: '非壓雪', color: '#F59E0B', textColor: '#0C1117' },
};

export const POI_CATEGORY_META: Record<
  PoiCategory,
  { label: string; shortLabel: string; color: string; glyph: string }
> = {
  restaurant: { label: '餐廳／咖啡', shortLabel: '餐廳', color: '#F97316', glyph: '餐' },
  toilet: { label: '洗手間', shortLabel: '廁所', color: '#38BDF8', glyph: '廁' },
  medical: { label: '醫療／救護站', shortLabel: '醫療', color: '#EF4444', glyph: '醫' },
  rental: { label: '基地／雪具租借', shortLabel: '租借', color: '#22C55E', glyph: '租' },
  shuttle: { label: '接駁巴士站', shortLabel: '接駁', color: '#FACC15', glyph: '車' },
};

export function formatLiftKind(kind: string): string {
  if (kind === 'gondola' || kind === 'cable_car') return '空中箱纜';
  if (kind === 'mixed_lift') return '箱纜／吊椅複合纜車';
  if (kind === 'chair_lift') return '高山吊椅纜車';
  return '雪場纜車';
}

export function buildCurvedArc(
  startLngLat: [number, number],
  endLngLat: [number, number],
  segments = 24
): [number, number][] {
  const [x0, y0] = startLngLat;
  const [x1, y1] = endLngLat;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const cx = (x0 + x1) / 2 - dy * 0.14;
  const cy = (y0 + y1) / 2 + dx * 0.14;
  const coords: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const omt = 1 - t;
    const x = omt * omt * x0 + 2 * omt * t * cx + t * t * x1;
    const y = omt * omt * y0 + 2 * omt * t * cy + t * t * y1;
    coords.push([x, y]);
  }
  return coords;
}
