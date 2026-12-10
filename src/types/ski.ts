export type ViewMode = 'map' | 'compare' | 'checklist';
export type MapStyleKey = 'fiord' | 'dark' | 'liberty' | 'osm';
export type MapFilterKey = 'all' | 'sturn' | 'night';
export type SheetState = 'peek' | 'half' | 'full';
export type SortKey = 'default' | 'shuttle' | 'price' | 'sturn';

export interface Station {
  id: string;
  name: string;
  nameJa: string;
  lat: number;
  lng: number;
  shinkansenFromTokyo: string;
  hubSummary: string;
}

export interface InitialMapView {
  desktopCenter: [number, number];
  desktopZoom: number;
  mobileCenter: [number, number];
  mobileZoom: number;
  pitch: number;
}

export interface SiteConfig {
  siteTitle: string;
  siteSubtitle: string;
  season: string;
  lastUpdated: string;
  defaultResortId: string;
  defaultPkIds: string[];
  initialMapView: InitialMapView;
  station: Station;
}

export interface DifficultySplit {
  beginner: number;
  intermediate: number;
  advanced: number;
}

export interface RecommendedRun {
  name: string;
  specs: string;
  tip: string;
}

export interface STurnStrategy {
  summary: string;
  recommendedRuns: RecommendedRun[];
  routeTip: string;
}

export interface TrailMapInfo {
  mapType: 'jpg' | 'pdf';
  trailMapUrl: string;
  officialMapPage: string;
}

export interface AccessInfo {
  shinkansen: string;
  boardingLocation: string;
  shuttleDuration: string;
  reservation: string;
  shuttleWarning: string;
}

export interface RentalsInfo {
  shopName: string;
  hours: string;
  prices: string;
  tips: string;
  accessoryWarning: string;
}

export interface Resort {
  id: string;
  name: string;
  nameJa: string;
  nameEn: string;
  areaLabel: string;
  elevation: string;
  courseCount: number;
  difficultySplit: DifficultySplit;
  webPrice: number;
  shortDayLabel: string;
  shortDaySub: string;
  shortNightLabel: string;
  shortNightSub: string;
  shortLabel: string;
  pinHighlight?: string;
  shuttleShortTag?: string;
  keyRiskSummary?: string;
  trailMapNote?: string;
  lat: number;
  lng: number;
  shuttleTime: string;
  shuttleMinutes: number;
  sTurnRating: number;
  sTurnLabel: string;
  pinTier: string;
  pinColor: string;
  hasNightSki: boolean;
  nightSkiBadge: string;
  seasonPeriod: string;
  dayHours: string;
  nightHours: string;
  adultOneDayTicket: string;
  adultOneDayPrice: number;
  ticketTips: string;
  specialAlert: string;
  sTurnStrategy: STurnStrategy;
  trailMap: TrailMapInfo;
  access: AccessInfo;
  rentals: RentalsInfo;
  officialUrl: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  category: string;
  isCustom?: boolean;
}

export interface GeneralPrepTip {
  title: string;
  body: string;
}

export interface ChecklistConfig {
  items: ChecklistItem[];
  generalTips: GeneralPrepTip[];
}

export type TrailDifficulty = 'easy' | 'intermediate' | 'advanced' | 'freeride';
export type PoiCategory = 'restaurant' | 'toilet' | 'medical' | 'rental' | 'shuttle';

export interface TrailRunProperties {
  id: string;
  resortId: string;
  name: string;
  difficulty: TrailDifficulty;
  lit: boolean;
}

export interface TrailLiftProperties {
  id: string;
  resortId: string;
  name: string;
  kind: string;
}

export interface TrailPoiProperties {
  id: string;
  resortId: string;
  category: PoiCategory;
  name: string;
  detail: string;
}

export interface TrailDataset {
  source: string;
  boundsByResort: Record<string, [number, number, number, number]>;
  runs: GeoJSON.FeatureCollection<GeoJSON.LineString, TrailRunProperties>;
  lifts: GeoJSON.FeatureCollection<GeoJSON.LineString, TrailLiftProperties>;
  pois: GeoJSON.FeatureCollection<GeoJSON.Point, TrailPoiProperties>;
}

