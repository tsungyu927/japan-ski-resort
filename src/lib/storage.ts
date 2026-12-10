export const STORAGE_KEYS = {
  PK: 'japan_ski_resort_pk_ids',
  CHECKLIST_DONE: 'japan_ski_resort_checklist_done',
  CHECKLIST_CUSTOM: 'japan_ski_resort_checklist_custom',
} as const;

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota / privacy mode errors
  }
}
