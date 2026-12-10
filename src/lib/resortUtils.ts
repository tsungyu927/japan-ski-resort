import type { MapFilterKey, Resort, SortKey } from '../types/ski';

export function findResortById(resorts: Resort[], id: string): Resort {
  return resorts.find((r) => r.id === id) ?? resorts[0];
}

export function getMinRefPrice(resort: Resort): number {
  return Math.min(resort.adultOneDayPrice || 99999, resort.webPrice || 99999);
}

export function formatStars(rating: number): string {
  const n = Math.max(0, Math.min(5, Number(rating) || 0));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

export function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
}

export function matchesResortFilter(resort: Resort, filter: MapFilterKey): boolean {
  if (filter === 'sturn') return resort.sTurnRating === 5;
  if (filter === 'night') return resort.hasNightSki;
  return true;
}

export function sortResorts(
  resorts: Resort[],
  sortBy: SortKey,
  nightOnly: boolean
): Resort[] {
  const list = nightOnly ? resorts.filter((r) => r.hasNightSki) : [...resorts];
  if (sortBy === 'shuttle') {
    list.sort((a, b) => a.shuttleMinutes - b.shuttleMinutes);
  } else if (sortBy === 'price') {
    list.sort((a, b) => getMinRefPrice(a) - getMinRefPrice(b));
  } else if (sortBy === 'sturn') {
    list.sort((a, b) => b.sTurnRating - a.sTurnRating || a.shuttleMinutes - b.shuttleMinutes);
  }
  return list;
}

export function getActivePinLabel(resort: Resort): string {
  if (resort.pinHighlight) {
    return `${resort.shortLabel} · ${resort.pinHighlight}`;
  }
  if (resort.sTurnRating === 5) {
    return `${resort.shortLabel} · S-Turn 5★`;
  }
  return `${resort.shortLabel} · ${resort.shuttleMinutes}分`;
}

export function getShuttleShortTag(resort: Resort): string {
  return resort.shuttleShortTag || resort.shuttleTime;
}

export function getKeyRiskSummary(resort: Resort): string {
  if (resort.keyRiskSummary) return resort.keyRiskSummary;
  return resort.specialAlert || resort.access.shuttleWarning;
}
