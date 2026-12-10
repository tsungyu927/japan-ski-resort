import React, { useCallback, useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { Layers, Maximize2, Mountain, Minus, Plus } from 'lucide-react';
import type {
  MapFilterKey,
  MapStyleKey,
  PoiCategory,
  Resort,
  SheetState,
  SiteConfig,
  TrailDataset,
  TrailDifficulty,
  ViewMode,
} from '../types/ski';
import {
  MAP_STYLES,
  POI_CATEGORY_META,
  TRAIL_DIFFICULTY_META,
  TRAIL_REVEAL_ZOOM,
  buildCurvedArc,
  formatLiftKind,
} from '../lib/mapUtils';
import {
  formatCoords,
  getActivePinLabel,
  matchesResortFilter,
} from '../lib/resortUtils';

interface SkiMapProps {
  siteConfig: SiteConfig;
  resorts: Resort[];
  trailsData: TrailDataset;
  activeResort: Resort;
  activeView: ViewMode;
  mapFilter: MapFilterKey;
  mapStyle: MapStyleKey;
  sheetState: SheetState;
  flyRequest: { resortId: string; nonce: number } | null;
  trailFocusRequest: { resortId: string; nonce: number } | null;
  onSelectResort: (resortId: string, opts?: { fly?: boolean; promoteSheet?: boolean }) => void;
  onChangeView: (view: ViewMode) => void;
  onChangeFilter: (filter: MapFilterKey) => void;
  onChangeMapStyle: (style: MapStyleKey) => void;
  onNotify: (msg: string) => void;
}

interface MarkerEntry {
  marker: maplibregl.Marker;
  el: HTMLDivElement;
  btn: HTMLButtonElement;
}

interface PoiMarkerEntry {
  marker: maplibregl.Marker;
  el: HTMLDivElement;
  category: PoiCategory;
}

const ALL_POI_CATEGORIES: PoiCategory[] = [
  'restaurant',
  'toilet',
  'medical',
  'rental',
  'shuttle',
];

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const SkiMap: React.FC<SkiMapProps> = ({
  siteConfig,
  resorts,
  trailsData,
  activeResort,
  activeView,
  mapFilter,
  mapStyle,
  sheetState,
  flyRequest,
  trailFocusRequest,
  onSelectResort,
  onChangeView,
  onChangeFilter,
  onChangeMapStyle,
  onNotify,
}) => {
  const station = siteConfig.station;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, MarkerEntry>>(new Map());
  const poiMarkersRef = useRef<PoiMarkerEntry[]>([]);
  const activePopupRef = useRef<maplibregl.Popup | null>(null);
  const activeResortRef = useRef<Resort>(activeResort);
  const mapStyleRef = useRef<MapStyleKey>(mapStyle);
  const sheetStateRef = useRef<SheetState>(sheetState);
  const onSelectRef = useRef(onSelectResort);

  const [mapError, setMapError] = useState(false);
  const [isTrailZoom, setIsTrailZoom] = useState(false);
  const [activePoiCategories, setActivePoiCategories] = useState<Record<PoiCategory, boolean>>({
    restaurant: true,
    toilet: true,
    medical: true,
    rental: true,
    shuttle: true,
  });

  activeResortRef.current = activeResort;
  sheetStateRef.current = sheetState;
  onSelectRef.current = onSelectResort;

  const matchesFilter = useCallback(
    (r: Resort) => matchesResortFilter(r, mapFilter),
    [mapFilter]
  );

  const ensureAllOverlayLayers = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    const current = activeResortRef.current;
    const lineCoords = buildCurvedArc(
      [station.lng, station.lat],
      [current.lng, current.lat]
    );

    const routeData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: lineCoords },
          properties: { resortId: current.id },
        },
      ],
    };

    const haloData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [current.lng, current.lat] },
          properties: { resortId: current.id },
        },
      ],
    };

    // 1. Station -> Resort connector & halo
    const routeSrc = map.getSource('shuttle-route') as maplibregl.GeoJSONSource | undefined;
    if (routeSrc) {
      routeSrc.setData(routeData);
    } else {
      map.addSource('shuttle-route', { type: 'geojson', data: routeData });
    }

    const haloSrc = map.getSource('active-halo') as maplibregl.GeoJSONSource | undefined;
    if (haloSrc) {
      haloSrc.setData(haloData);
    } else {
      map.addSource('active-halo', { type: 'geojson', data: haloData });
    }

    if (!map.getLayer('shuttle-route-glow')) {
      map.addLayer({
        id: 'shuttle-route-glow',
        type: 'line',
        source: 'shuttle-route',
        maxzoom: 13.5,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#38BDF8',
          'line-width': 6,
          'line-opacity': 0.22,
        },
      });
    }

    if (!map.getLayer('shuttle-route-line')) {
      map.addLayer({
        id: 'shuttle-route-line',
        type: 'line',
        source: 'shuttle-route',
        maxzoom: 13.5,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#38BDF8',
          'line-width': 2.2,
          'line-dasharray': [2.2, 2.2],
          'line-opacity': 0.92,
        },
      });
    }

    if (!map.getLayer('active-halo-circle')) {
      map.addLayer({
        id: 'active-halo-circle',
        type: 'circle',
        source: 'active-halo',
        maxzoom: 13.5,
        paint: {
          'circle-radius': 28,
          'circle-color': '#F97316',
          'circle-opacity': 0.18,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#F97316',
          'circle-stroke-opacity': 0.5,
        },
      });
    }

    // 2. Dynamic Ski Runs & Aerialway Lifts (revealed automatically at zoom >= TRAIL_REVEAL_ZOOM)
    if (!map.getSource('ski-runs')) {
      map.addSource('ski-runs', { type: 'geojson', data: trailsData.runs });
    }
    if (!map.getSource('ski-lifts')) {
      map.addSource('ski-lifts', { type: 'geojson', data: trailsData.lifts });
    }

    const difficultyColorExpr: maplibregl.ExpressionSpecification = [
      'match',
      ['get', 'difficulty'],
      'easy',
      TRAIL_DIFFICULTY_META.easy.color,
      'intermediate',
      TRAIL_DIFFICULTY_META.intermediate.color,
      'advanced',
      TRAIL_DIFFICULTY_META.advanced.color,
      'freeride',
      TRAIL_DIFFICULTY_META.freeride.color,
      TRAIL_DIFFICULTY_META.intermediate.color,
    ];

    const difficultyGlowColorExpr: maplibregl.ExpressionSpecification = [
      'match',
      ['get', 'difficulty'],
      'easy',
      TRAIL_DIFFICULTY_META.easy.color,
      'intermediate',
      TRAIL_DIFFICULTY_META.intermediate.color,
      'advanced',
      '#E2E8F0',
      'freeride',
      TRAIL_DIFFICULTY_META.freeride.color,
      TRAIL_DIFFICULTY_META.intermediate.color,
    ];

    if (!map.getLayer('ski-runs-glow')) {
      map.addLayer({
        id: 'ski-runs-glow',
        type: 'line',
        source: 'ski-runs',
        minzoom: TRAIL_REVEAL_ZOOM,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': difficultyGlowColorExpr,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12.8, 7, 15, 11],
          'line-opacity': ['match', ['get', 'difficulty'], 'advanced', 0.65, 0.24],
        },
      });
    }

    if (!map.getLayer('ski-runs-line')) {
      map.addLayer({
        id: 'ski-runs-line',
        type: 'line',
        source: 'ski-runs',
        minzoom: TRAIL_REVEAL_ZOOM,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': difficultyColorExpr,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12.8, 2.8, 15, 4.5],
          'line-opacity': 0.96,
        },
      });
    }

    if (!map.getLayer('ski-lifts-line')) {
      map.addLayer({
        id: 'ski-lifts-line',
        type: 'line',
        source: 'ski-lifts',
        minzoom: TRAIL_REVEAL_ZOOM,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#FDE047',
          'line-width': ['interpolate', ['linear'], ['zoom'], 12.8, 1.8, 15, 2.8],
          'line-dasharray': [3, 2.5],
          'line-opacity': 0.9,
        },
      });
    }
  }, [station.lat, station.lng, trailsData.lifts, trailsData.runs]);

  const fitAllResorts = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    const bounds = new maplibregl.LngLatBounds();
    bounds.extend([station.lng, station.lat]);
    const visible = resorts.filter(matchesFilter);
    (visible.length ? visible : resorts).forEach((r) => bounds.extend([r.lng, r.lat]));

    const isMobile = window.innerWidth < 768;
    map.fitBounds(bounds, {
      padding: isMobile
        ? { top: 82, bottom: sheetStateRef.current === 'peek' ? 210 : 340, left: 40, right: 40 }
        : { top: 96, bottom: 88, left: 64, right: 64 },
      duration: 750,
      pitch: siteConfig.initialMapView.pitch,
      maxZoom: 12.1,
    });
  }, [matchesFilter, resorts, siteConfig.initialMapView.pitch, station.lat, station.lng]);

  // Initialize MapLibre once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      maplibregl.setWorkerUrl('./maplibre-gl-csp-worker.js');

      const isMobileInit = window.innerWidth < 768;
      const viewCfg = siteConfig.initialMapView;
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: MAP_STYLES[mapStyleRef.current].style,
        center: isMobileInit ? viewCfg.mobileCenter : viewCfg.desktopCenter,
        zoom: isMobileInit ? viewCfg.mobileZoom : viewCfg.desktopZoom,
        pitch: viewCfg.pitch,
        bearing: 0,
        attributionControl: false,
      });

      mapRef.current = map;
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

      map.on('style.load', () => {
        setMapError(false);
        ensureAllOverlayLayers();
      });

      map.on('load', () => {
        setMapError(false);
        ensureAllOverlayLayers();
      });

      map.on('zoom', () => {
        setIsTrailZoom(map.getZoom() >= TRAIL_REVEAL_ZOOM);
      });

      map.on('error', (ev) => {
        const msg = ev?.error?.message || '';
        if (msg.includes('Failed to fetch') || msg.includes('WebGL') || !map.isStyleLoaded()) {
          setMapError(true);
        }
      });

      // Clickable Ski Run Popup
      map.on('click', 'ski-runs-line', (e) => {
        const feat = e.features?.[0];
        if (!feat || !feat.properties) return;
        const props = feat.properties as {
          name?: string;
          difficulty?: TrailDifficulty;
          lit?: boolean | string;
        };
        const diffKey: TrailDifficulty =
          props.difficulty && props.difficulty in TRAIL_DIFFICULTY_META
            ? props.difficulty
            : 'intermediate';
        const meta = TRAIL_DIFFICULTY_META[diffKey];
        const isLit = props.lit === true || props.lit === 'true';

        const badgeStyle = `background:${meta.color};color:${meta.textColor};${meta.borderColor ? `border:1px solid ${meta.borderColor};` : ''
          }`;

        activePopupRef.current?.remove();
        activePopupRef.current = new maplibregl.Popup({ offset: 12, closeButton: true })
          .setLngLat(e.lngLat)
          .setHTML(`
            <div class="space-y-1.5">
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded text-[10px] font-black" style="${badgeStyle}">${escapeHtml(meta.label)}雪道</span>
                ${isLit ? '<span class="px-1.5 py-0.5 rounded bg-glacier/20 text-glacier text-[10px] font-bold">夜間照明</span>' : ''}
              </div>
              <div class="text-sm font-black text-white">${escapeHtml(props.name || '雪道')}</div>
              <p class="text-[11px] text-slate-400">點選其他雪道或場內圖釘可繼續探索</p>
            </div>
          `)
          .addTo(map);
      });

      // Clickable Lift Popup
      map.on('click', 'ski-lifts-line', (e) => {
        const feat = e.features?.[0];
        if (!feat || !feat.properties) return;
        const props = feat.properties as { name?: string; kind?: string };
        activePopupRef.current?.remove();
        activePopupRef.current = new maplibregl.Popup({ offset: 12, closeButton: true })
          .setLngLat(e.lngLat)
          .setHTML(`
            <div class="space-y-1">
              <span class="inline-block px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 text-amber-300 text-[10px] font-bold">${escapeHtml(formatLiftKind(props.kind || ''))}</span>
              <div class="text-sm font-black text-white">${escapeHtml(props.name || '雪場纜車')}</div>
            </div>
          `)
          .addTo(map);
      });

      ['ski-runs-line', 'ski-lifts-line'].forEach((layerId) => {
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = '';
        });
      });

      // Station Hub Marker
      const stEl = document.createElement('div');
      stEl.className = 'z-20';
      const stBtn = document.createElement('button');
      stBtn.type = 'button';
      stBtn.className = 'station-pin-btn';
      stBtn.setAttribute('aria-label', `${station.name}樞紐`);
      stBtn.innerHTML = `<svg class="w-3.5 h-3.5 text-glacier shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><circle cx="8.5" cy="15" r="1"/><circle cx="15.5" cy="15" r="1"/></svg><span>${escapeHtml(station.name.replace('車站', '站'))}</span>`;
      stEl.appendChild(stBtn);

      const stationPopup = new maplibregl.Popup({ offset: 18, closeButton: true }).setHTML(`
        <div class="space-y-2">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded bg-glacier/15 border border-glacier/40 text-glacier text-[10px] font-mono font-bold">JR HUB</span>
            <span class="text-sm font-black text-white">${escapeHtml(station.name)}</span>
          </div>
          <p class="text-[11px] font-bold text-glacier">${escapeHtml(station.shinkansenFromTokyo)}</p>
          <p class="text-xs text-slate-300 leading-relaxed">${escapeHtml(station.hubSummary)}</p>
        </div>
      `);

      new maplibregl.Marker({ element: stEl, anchor: 'center' })
        .setLngLat([station.lng, station.lat])
        .setPopup(stationPopup)
        .addTo(map);

      // Resort Capsule Markers
      const markerMap = new Map<string, MarkerEntry>();
      resorts.forEach((r) => {
        const el = document.createElement('div');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'map-pin-btn';
        btn.setAttribute('data-resort-pin', r.id);
        btn.setAttribute('aria-label', r.name);
        el.appendChild(btn);

        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelectRef.current(r.id, { fly: true, promoteSheet: true });
        });

        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([r.lng, r.lat])
          .addTo(map);

        markerMap.set(r.id, { marker, el, btn });
      });
      markersRef.current = markerMap;

      // On-Mountain Facility POI Markers (hidden until zoom >= TRAIL_REVEAL_ZOOM)
      const poiList: PoiMarkerEntry[] = [];
      trailsData.pois.features.forEach((f) => {
        const props = f.properties;
        const meta = POI_CATEGORY_META[props.category];
        if (!meta) return;

        const el = document.createElement('div');
        el.style.display = 'none';
        el.style.zIndex = '18';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'poi-pin-btn';
        btn.style.background = meta.color;
        btn.setAttribute('data-poi-pin', props.id);
        btn.setAttribute('data-poi-category', props.category);
        btn.setAttribute('aria-label', `${meta.label}：${props.name}`);
        btn.textContent = meta.glyph;
        el.appendChild(btn);

        const popup = new maplibregl.Popup({ offset: 14, closeButton: true }).setHTML(`
          <div class="space-y-1.5">
            <span class="inline-block px-2 py-0.5 rounded text-[10px] font-black text-[#0C1117]" style="background:${meta.color}">${escapeHtml(meta.label)}</span>
            <div class="text-sm font-black text-white">${escapeHtml(props.name)}</div>
            <p class="text-xs text-slate-300 leading-relaxed">${escapeHtml(props.detail)}</p>
          </div>
        `);

        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat(f.geometry.coordinates as [number, number])
          .setPopup(popup)
          .addTo(map);

        poiList.push({ marker, el, category: props.category });
      });
      poiMarkersRef.current = poiList;

      const handleResize = () => map.resize();
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        map.remove();
        mapRef.current = null;
        markersRef.current.clear();
        poiMarkersRef.current = [];
      };
    } catch {
      setMapError(true);
      return undefined;
    }
  }, [ensureAllOverlayLayers, resorts, siteConfig.initialMapView, station, trailsData.pois.features]);

  // Update resort marker visuals & route overlay
  useEffect(() => {
    resorts.forEach((r) => {
      const entry = markersRef.current.get(r.id);
      if (!entry) return;
      const { el, btn } = entry;
      const isActive = r.id === activeResort.id;
      const matches = matchesFilter(r);

      btn.classList.toggle('is-active', isActive && !isTrailZoom);
      btn.classList.toggle('is-dimmed', !matches && !isActive);
      btn.classList.toggle('is-zoomed-subtle', isTrailZoom);
      el.style.zIndex = isTrailZoom ? '12' : isActive ? '25' : '10';

      const dotColor = r.sTurnRating === 5 ? '#22C55E' : r.hasNightSki ? '#38BDF8' : '#94A3B8';
      if (isActive && !isTrailZoom) {
        btn.innerHTML = `<span class="w-2 h-2 rounded-full bg-[#0C1117] shrink-0"></span><span>${escapeHtml(getActivePinLabel(r))}</span>`;
      } else {
        btn.innerHTML = `<span class="w-2 h-2 rounded-full shrink-0" style="background:${dotColor}"></span><span>${escapeHtml(r.shortLabel)} · ${r.shuttleMinutes}分</span>`;
      }
    });

    if (mapRef.current && mapRef.current.isStyleLoaded()) {
      ensureAllOverlayLayers();
    }
  }, [activeResort, ensureAllOverlayLayers, isTrailZoom, matchesFilter, resorts]);

  // Toggle POI marker visibility based on zoom >= TRAIL_REVEAL_ZOOM & category toggles
  useEffect(() => {
    poiMarkersRef.current.forEach(({ el, category }) => {
      const show = isTrailZoom && activePoiCategories[category];
      el.style.display = show ? 'block' : 'none';
    });
  }, [activePoiCategories, isTrailZoom]);

  // Switch OpenFreeMap / OSM raster style cleanly
  useEffect(() => {
    if (mapStyleRef.current === mapStyle) return;
    mapStyleRef.current = mapStyle;
    if (mapRef.current) {
      mapRef.current.setStyle(MAP_STYLES[mapStyle].style);
    }
  }, [mapStyle]);

  // Regional flyTo when clicking resort pin or stepping prev/next
  useEffect(() => {
    if (!flyRequest || !mapRef.current) return;
    const target = resorts.find((r) => r.id === flyRequest.resortId);
    if (!target) return;

    const isMobile = window.innerWidth < 768;
    const bottomPad = isMobile
      ? sheetStateRef.current === 'full'
        ? 420
        : sheetStateRef.current === 'half'
          ? Math.round(window.innerHeight * 0.44)
          : 155
      : 40;

    mapRef.current.flyTo({
      center: [target.lng, target.lat],
      zoom: Math.max(mapRef.current.getZoom(), 12.1),
      padding: isMobile
        ? { top: 72, bottom: bottomPad, left: 20, right: 20 }
        : { top: 40, bottom: 40, left: 20, right: 20 },
      duration: 700,
      essential: true,
    });
  }, [flyRequest, resorts]);

  // Fit entire resort ski trails & facilities when user clicks Inspector CTA
  useEffect(() => {
    if (!trailFocusRequest || !mapRef.current) return;
    const map = mapRef.current;
    const boundsArr = trailsData.boundsByResort[trailFocusRequest.resortId];
    const targetResort = resorts.find((r) => r.id === trailFocusRequest.resortId);
    const isMobile = window.innerWidth < 768;

    if (boundsArr) {
      const [minLng, minLat, maxLng, maxLat] = boundsArr;
      map.fitBounds(
        [
          [minLng, minLat],
          [maxLng, maxLat],
        ],
        {
          padding: isMobile
            ? { top: 120, bottom: 210, left: 32, right: 32 }
            : { top: 96, bottom: 130, left: 56, right: 56 },
          duration: 850,
          pitch: 24,
          maxZoom: 15.2,
        }
      );
      // Ensure zoom crosses TRAIL_REVEAL_ZOOM even on very wide resorts
      map.once('moveend', () => {
        if (map.getZoom() < TRAIL_REVEAL_ZOOM + 0.2) {
          map.zoomTo(TRAIL_REVEAL_ZOOM + 0.4, { duration: 300 });
        }
        setIsTrailZoom(true);
      });
    } else if (targetResort) {
      map.flyTo({
        center: [targetResort.lng, targetResort.lat],
        zoom: 14.0,
        pitch: 24,
        duration: 850,
      });
    }
  }, [resorts, trailFocusRequest, trailsData.boundsByResort]);

  // Resize map when returning to Map view
  useEffect(() => {
    if (activeView === 'map' && mapRef.current) {
      requestAnimationFrame(() => mapRef.current?.resize());
    }
  }, [activeView]);

  const cycleMobileStyle = () => {
    const order: MapStyleKey[] = ['fiord', 'dark', 'liberty', 'osm'];
    const next = order[(order.indexOf(mapStyle) + 1) % order.length];
    onChangeMapStyle(next);
    onNotify(`地圖底圖已切換為：${MAP_STYLES[next].label}`);
  };

  const togglePoiCategory = (cat: PoiCategory) => {
    setActivePoiCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const navItems: { key: ViewMode; label: string }[] = [
    { key: 'map', label: '地圖' },
    { key: 'compare', label: '雪場比較' },
    { key: 'checklist', label: '行前清單' },
  ];

  const filterItems: { key: MapFilterKey; desktopLabel: string; mobileLabel: string }[] = [
    { key: 'all', desktopLabel: '全部雪場', mobileLabel: '全部' },
    { key: 'sturn', desktopLabel: 'S-Turn 5★', mobileLabel: '5★' },
    { key: 'night', desktopLabel: '有夜滑', mobileLabel: '夜滑' },
  ];

  const styleItems: MapStyleKey[] = ['fiord', 'dark', 'liberty', 'osm'];

  return (
    <section className="relative flex-1 w-full h-full overflow-hidden">
      <div ref={containerRef} id="map" className="absolute inset-0 w-full h-full" />

      {mapError && (
        <div
          id="map-error-banner"
          className="absolute top-20 left-4 right-4 md:right-auto md:max-w-md z-20 p-3.5 rounded-xl glass-dark border-safety/50 text-xs text-slate-200 space-y-2"
        >
          <p className="leading-relaxed">
            OpenFreeMap 向量圖磚暫時無法載入（可能受網路環境或預覽安全限制影響）。您可以切換標準 OSM 圖磚或直接在右側檢視完整雪場攻略。
          </p>
          <button
            type="button"
            onClick={() => {
              setMapError(false);
              onChangeMapStyle('osm');
            }}
            className="px-3 py-1.5 rounded-lg bg-safety text-obsidian font-black text-xs hover:brightness-110 transition-all"
          >
            改用標準 OSM 圖磚
          </button>
        </div>
      )}

      {/* Desktop Floating Top-Left Bar */}
      <div className="hidden md:flex items-center gap-2.5 absolute top-4 left-4 z-20 px-3 py-2 rounded-2xl glass-dark max-w-[calc(100%-32px)]">
        <div className="flex items-center gap-2 pr-2.5 border-r border-slate-400/15">
          <span className="w-7 h-7 rounded-lg bg-safety/15 border border-safety/40 flex items-center justify-center text-safety shrink-0">
            <Mountain className="w-4 h-4" strokeWidth={2.2} />
          </span>
          <span className="text-sm font-black tracking-tight text-white whitespace-nowrap">
            {siteConfig.siteTitle}
          </span>
        </div>

        <nav className="flex items-center gap-1" aria-label="地圖主導覽">
          {navItems.map((item) => {
            const isActive = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                data-nav-view={item.key}
                onClick={() => onChangeView(item.key)}
                className={`px-3 py-1.5 rounded-lg text-xs transition-all whitespace-nowrap ${isActive
                    ? 'bg-safety text-obsidian font-black'
                    : 'text-slate-300 font-bold hover:text-white'
                  }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div
          id="coord-telemetry"
          className="hidden xl:flex items-center gap-1.5 pl-2.5 border-l border-slate-400/15 font-mono text-[11px] text-slate-300 tnum whitespace-nowrap"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-glacier" />
          <span id="coord-text">{formatCoords(activeResort.lat, activeResort.lng)}</span>
        </div>
      </div>

      {/* Mobile Floating Top Bar */}
      <div className="md:hidden fixed top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 px-3 py-2 rounded-2xl glass-dark">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-md bg-safety/15 border border-safety/40 flex items-center justify-center text-safety shrink-0">
            <Mountain className="w-3.5 h-3.5" strokeWidth={2.3} />
          </span>
          <span className="text-xs font-black text-white truncate">越後湯澤</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {filterItems.map((item) => {
            const active = mapFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                data-filter={item.key}
                onClick={() => onChangeFilter(item.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${active ? 'bg-safety text-obsidian' : 'text-slate-300 hover:text-white'
                  }`}
              >
                {item.mobileLabel}
              </button>
            );
          })}
          <button
            id="mobile-style-cycle"
            type="button"
            onClick={cycleMobileStyle}
            className="ml-0.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-tile text-glacier border border-glacier/30"
            title="切換地圖圖層"
          >
            {MAP_STYLES[mapStyle].label}
          </button>
        </div>
      </div>

      {/* Auto-Appearing Trail Legend & Facility POI Filter Bar (when zoomed in >= 12.8) */}
      {isTrailZoom && (
        <div
          id="trail-legend-bar"
          className="fixed md:absolute top-[60px] md:top-auto md:bottom-16 left-3 right-3 md:left-4 md:right-auto z-20 px-3 py-2.5 rounded-xl glass-dark border-glacier/35 space-y-2 max-w-[540px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2.5 font-bold text-slate-200">
              <span className="flex items-center gap-1 text-glacier">
                <Layers className="w-3.5 h-3.5" />
                雪道圖層已啟用
              </span>
              {(Object.keys(TRAIL_DIFFICULTY_META) as TrailDifficulty[]).map((key) => {
                const meta = TRAIL_DIFFICULTY_META[key];
                return (
                  <span key={key} className="flex items-center gap-1 text-slate-300">
                    <span
                      className="w-3 h-1.5 rounded-full"
                      style={{
                        background: meta.color,
                        boxShadow: meta.borderColor ? `0 0 0 1px ${meta.borderColor}` : undefined,
                      }}
                    />
                    {meta.label}
                  </span>
                );
              })}
              <span className="flex items-center gap-1 text-amber-300">
                <span className="w-3 border-t-2 border-dashed border-amber-300" />
                纜車
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono text-slate-400 mr-0.5">場內設施：</span>
            {ALL_POI_CATEGORIES.map((cat) => {
              const meta = POI_CATEGORY_META[cat];
              const on = activePoiCategories[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  data-poi-toggle={cat}
                  onClick={() => togglePoiCategory(cat)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition-all flex items-center gap-1 ${on
                      ? 'bg-tile text-white border-slate-400/35'
                      : 'bg-obsidian/60 text-slate-500 border-slate-400/10 line-through'
                    }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ background: on ? meta.color : '#475569' }}
                  />
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Desktop Floating Bottom-Left Controls */}
      <div className="hidden md:flex flex-wrap items-center gap-1.5 absolute bottom-4 left-4 z-20 p-1.5 rounded-xl glass-dark max-w-[calc(100%-100px)]">
        <div className="flex items-center gap-1">
          {filterItems.map((item) => {
            const active = mapFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                data-filter={item.key}
                onClick={() => onChangeFilter(item.key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${active ? 'bg-safety text-obsidian' : 'text-slate-300 hover:text-white'
                  }`}
              >
                {item.desktopLabel}
              </button>
            );
          })}
        </div>
        <span className="h-4 w-px bg-slate-400/20 mx-0.5" />
        <div className="flex items-center gap-1" role="group" aria-label="地圖圖層切換">
          {styleItems.map((key) => {
            const active = mapStyle === key;
            return (
              <button
                key={key}
                type="button"
                data-map-style={key}
                onClick={() => onChangeMapStyle(key)}
                className={`style-pill px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${active ? 'bg-glacier text-obsidian' : 'text-slate-300 hover:text-white'
                  }`}
              >
                {MAP_STYLES[key].label}
              </button>
            );
          })}
        </div>
        <span className="h-4 w-px bg-slate-400/20 mx-0.5" />
        <button
          id="btn-fit-all"
          type="button"
          onClick={fitAllResorts}
          className="px-2.5 py-1 rounded-lg text-xs font-bold text-glacier hover:bg-glacier/15 transition-colors flex items-center gap-1"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          全覽
        </button>
      </div>

      {/* Desktop Zoom Controls */}
      <div className="hidden md:flex flex-col absolute bottom-10 right-3 z-20 rounded-xl glass-dark overflow-hidden">
        <button
          id="btn-zoom-in"
          type="button"
          onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
          className="w-9 h-9 flex items-center justify-center text-slate-200 hover:bg-elevated hover:text-safety transition-colors border-b border-slate-400/15"
          aria-label="放大地圖"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          id="btn-zoom-out"
          type="button"
          onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
          className="w-9 h-9 flex items-center justify-center text-slate-200 hover:bg-elevated hover:text-safety transition-colors"
          aria-label="縮小地圖"
        >
          <Minus className="w-4 h-4" />
        </button>
      </div>

      {/* Mobile Quick Fit-All Button */}
      <button
        id="btn-mobile-fit"
        type="button"
        onClick={fitAllResorts}
        className={`md:hidden fixed right-3 z-20 px-3 py-2 rounded-xl glass-dark text-[11px] font-bold text-glacier flex items-center gap-1.5 transition-all ${sheetState === 'peek' ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        style={{ bottom: '222px' }}
      >
        <Maximize2 className="w-3.5 h-3.5" />
        全覽
      </button>
    </section>
  );
};
