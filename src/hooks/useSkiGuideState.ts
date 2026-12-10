import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChecklistConfig,
  ChecklistItem,
  MapFilterKey,
  MapStyleKey,
  Resort,
  SheetState,
  SiteConfig,
  ViewMode,
} from '../types/ski';
import { findResortById, matchesResortFilter } from '../lib/resortUtils';
import { STORAGE_KEYS, loadJson, saveJson } from '../lib/storage';

interface UseSkiGuideStateParams {
  siteConfig: SiteConfig;
  resorts: Resort[];
  checklistConfig: ChecklistConfig;
}

export function useSkiGuideState({
  siteConfig,
  resorts,
  checklistConfig,
}: UseSkiGuideStateParams) {
  const [activeView, setActiveView] = useState<ViewMode>('map');
  const [activeResortId, setActiveResortId] = useState<string>(() =>
    findResortById(resorts, siteConfig.defaultResortId).id
  );
  const [mapFilter, setMapFilter] = useState<MapFilterKey>('all');
  const [mapStyle, setMapStyle] = useState<MapStyleKey>('fiord');
  const [sheetState, setSheetState] = useState<SheetState>('peek');

  const [pkIds, setPkIds] = useState<string[]>(() => {
    const saved = loadJson<string[]>(STORAGE_KEYS.PK, []);
    const validSaved = saved
      .filter((id) => resorts.some((r) => r.id === id))
      .slice(0, 3);
    if (validSaved.length >= 1) return validSaved;

    const defaults = siteConfig.defaultPkIds
      .filter((id) => resorts.some((r) => r.id === id))
      .slice(0, 3);
    return defaults.length >= 1 ? defaults : resorts.slice(0, 2).map((r) => r.id);
  });

  const [checklistDone, setChecklistDone] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(STORAGE_KEYS.CHECKLIST_DONE, {})
  );

  const [customChecklistItems, setCustomChecklistItems] = useState<ChecklistItem[]>(() =>
    loadJson<ChecklistItem[]>(STORAGE_KEYS.CHECKLIST_CUSTOM, [])
  );

  const [lightboxResort, setLightboxResort] = useState<Resort | null>(null);
  const [flyRequest, setFlyRequest] = useState<{ resortId: string; nonce: number } | null>(null);
  const [trailFocusRequest, setTrailFocusRequest] = useState<{
    resortId: string;
    nonce: number;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeResort = useMemo(
    () => findResortById(resorts, activeResortId),
    [activeResortId, resorts]
  );

  const allChecklistItems = useMemo(
    () => [...checklistConfig.items, ...customChecklistItems],
    [checklistConfig.items, customChecklistItems]
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2400);
  }, []);

  useEffect(() => {
    saveJson(STORAGE_KEYS.PK, pkIds);
  }, [pkIds]);

  useEffect(() => {
    saveJson(STORAGE_KEYS.CHECKLIST_DONE, checklistDone);
  }, [checklistDone]);

  useEffect(() => {
    saveJson(STORAGE_KEYS.CHECKLIST_CUSTOM, customChecklistItems);
  }, [customChecklistItems]);

  const selectResort = useCallback(
    (resortId: string, opts?: { fly?: boolean; promoteSheet?: boolean; jumpToMap?: boolean }) => {
      const { fly = true, promoteSheet = false, jumpToMap = false } = opts || {};
      const found = findResortById(resorts, resortId);
      setActiveResortId(found.id);
      if (jumpToMap) {
        setActiveView('map');
      }
      if (promoteSheet && window.innerWidth < 768) {
        setSheetState((prev) => (prev === 'peek' ? 'half' : prev));
      }
      if (fly) {
        setFlyRequest({ resortId: found.id, nonce: Date.now() + Math.random() });
      }
    },
    [resorts]
  );

  const inspectResortTrails = useCallback(
    (resortId: string) => {
      const found = findResortById(resorts, resortId);
      setActiveResortId(found.id);
      setActiveView('map');
      if (window.innerWidth < 768) {
        setSheetState('peek');
      }
      setTrailFocusRequest({ resortId: found.id, nonce: Date.now() + Math.random() });
      showToast(`已定位至 ${found.name} 動態雪道與場內設施`);
    },
    [resorts, showToast]
  );

  const changeMapFilter = useCallback(
    (filter: MapFilterKey) => {
      setMapFilter(filter);
      const curr = findResortById(resorts, activeResortId);
      if (!matchesResortFilter(curr, filter)) {
        const first = resorts.find((r) => matchesResortFilter(r, filter));
        if (first) selectResort(first.id, { fly: true });
      }
    },
    [activeResortId, resorts, selectResort]
  );

  const stepResort = useCallback(
    (dir: -1 | 1) => {
      const idx = resorts.findIndex((r) => r.id === activeResortId);
      const next = resorts[(idx + dir + resorts.length) % resorts.length];
      if (next) selectResort(next.id, { fly: true });
    },
    [activeResortId, resorts, selectResort]
  );

  const togglePk = useCallback(
    (resortId: string) => {
      setPkIds((prev) => {
        if (prev.includes(resortId)) {
          if (prev.length <= 1) {
            showToast('並排 PK 至少保留 1 座雪場');
            return prev;
          }
          return prev.filter((id) => id !== resortId);
        }
        if (prev.length >= 3) {
          showToast('最多同時並排 PK 3 座雪場，請先取消其中 1 座');
          return prev;
        }
        return [...prev, resortId];
      });
    },
    [showToast]
  );

  const toggleChecklistItem = useCallback((itemId: string) => {
    setChecklistDone((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  }, []);

  const addCustomChecklistItem = useCallback(
    (label: string, category: string) => {
      const trimmed = label.trim();
      if (!trimmed) return;
      const newItem: ChecklistItem = {
        id: `custom_${Date.now()}`,
        label: trimmed,
        category: category.trim() || '個人自訂',
        isCustom: true,
      };
      setCustomChecklistItems((prev) => [...prev, newItem]);
      showToast('已新增自訂檢查項目');
    },
    [showToast]
  );

  const removeCustomChecklistItem = useCallback((itemId: string) => {
    setCustomChecklistItems((prev) => prev.filter((item) => item.id !== itemId));
    setChecklistDone((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }, []);

  const resetChecklist = useCallback(() => {
    setChecklistDone({});
    showToast('已重設所有勾選進度');
  }, [showToast]);

  return {
    activeView,
    setActiveView,
    activeResort,
    mapFilter,
    changeMapFilter,
    mapStyle,
    setMapStyle,
    sheetState,
    setSheetState,
    pkIds,
    togglePk,
    allChecklistItems,
    checklistDone,
    toggleChecklistItem,
    addCustomChecklistItem,
    removeCustomChecklistItem,
    resetChecklist,
    lightboxResort,
    setLightboxResort,
    flyRequest,
    trailFocusRequest,
    toastMsg,
    showToast,
    selectResort,
    inspectResortTrails,
    stepResort,
  };
}
