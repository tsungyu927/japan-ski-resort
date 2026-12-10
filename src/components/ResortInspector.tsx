import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  FileText,
} from 'lucide-react';
import type { Resort, SheetState } from '../types/ski';
import { formatStars, getMinRefPrice, getShuttleShortTag } from '../lib/resortUtils';

interface ResortInspectorProps {
  resort: Resort;
  isInPk: boolean;
  sheetState: SheetState;
  onChangeSheetState: (next: SheetState) => void;
  onPrevResort: () => void;
  onNextResort: () => void;
  onTogglePk: (resortId: string) => void;
  onOpenLightbox: (resort: Resort) => void;
  onInspectTrailsOnMap: (resortId: string) => void;
}

const SHEET_HEIGHTS: Record<SheetState, string> = {
  peek: '146px',
  half: '50dvh',
  full: 'calc(100dvh - 134px)',
};

export const ResortInspector: React.FC<ResortInspectorProps> = ({
  resort,
  isInPk,
  sheetState,
  onChangeSheetState,
  onPrevResort,
  onNextResort,
  onTogglePk,
  onOpenLightbox,
  onInspectTrailsOnMap,
}) => {
  const sheetRef = useRef<HTMLElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const dragInfoRef = useRef({
    dragging: false,
    moved: false,
    startY: 0,
    startH: 0,
  });

  useEffect(() => {
    setImgFailed(false);
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [resort.id]);

  // Global touch/pointer move & end handlers for smooth 3-state mobile bottom sheet dragging
  useEffect(() => {
    const onMove = (e: TouchEvent | PointerEvent) => {
      if (!dragInfoRef.current.dragging) return;
      const pointY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      const delta = dragInfoRef.current.startY - pointY;
      if (Math.abs(delta) > 4) dragInfoRef.current.moved = true;
      const maxH = window.innerHeight - 134;
      const nextH = Math.max(120, Math.min(maxH, dragInfoRef.current.startH + delta));
      setDragHeight(nextH);
      if (e.cancelable) e.preventDefault();
    };

    const onEnd = () => {
      if (!dragInfoRef.current.dragging) return;
      dragInfoRef.current.dragging = false;
      const sheet = sheetRef.current;
      if (!dragInfoRef.current.moved || !sheet) {
        setDragHeight(null);
        return;
      }
      const h = sheet.getBoundingClientRect().height;
      const vh = window.innerHeight;
      const candidates: { k: SheetState; d: number }[] = [
        { k: 'peek', d: Math.abs(h - 146) },
        { k: 'half', d: Math.abs(h - vh * 0.5) },
        { k: 'full', d: Math.abs(h - (vh - 134)) },
      ];
      candidates.sort((a, b) => a.d - b.d);

      setDragHeight(null);
      onChangeSheetState(candidates[0].k);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') onMove(e);
    };

    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('touchend', onEnd);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);

    return () => {
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
  }, [onChangeSheetState]);

  const startDrag = (clientY: number, target: EventTarget | null) => {
    if (window.innerWidth >= 768) return;
    if (target instanceof HTMLElement && target.closest('button')) return;
    if (!sheetRef.current) return;
    dragInfoRef.current = {
      dragging: true,
      moved: false,
      startY: clientY,
      startH: sheetRef.current.getBoundingClientRect().height,
    };
  };

  const cycleSheetState = () => {
    const next: SheetState =
      sheetState === 'peek' ? 'half' : sheetState === 'half' ? 'full' : 'peek';
    onChangeSheetState(next);
  };

  const jumpToSection = (sectionId: string) => {
    if (window.innerWidth < 768 && sheetState === 'peek') {
      onChangeSheetState('half');
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const minPrice = getMinRefPrice(resort);
  const isWebCheaper = resort.webPrice > 0 && resort.webPrice < resort.adultOneDayPrice;
  const diff = resort.difficultySplit;

  const sheetInlineStyle = {
    '--sheet-h': SHEET_HEIGHTS[sheetState],
    ...(dragHeight !== null ? { height: `${dragHeight}px` } : {}),
  } as React.CSSProperties;

  return (
    <aside
      ref={sheetRef}
      id="resort-sheet"
      data-sheet-state={sheetState}
      style={sheetInlineStyle}
      className={`resort-sheet ${dragHeight !== null ? 'is-dragging' : ''}`}
      aria-label="雪場詳細攻略面板"
    >
      {/* Mobile Drag Handle Bar */}
      <div
        id="sheet-drag-bar"
        onTouchStart={(e) => startDrag(e.touches[0].clientY, e.target)}
        onPointerDown={(e) => {
          if (e.pointerType !== 'touch') startDrag(e.clientY, e.target);
        }}
        onClick={() => {
          if (window.innerWidth < 768 && !dragInfoRef.current.moved) {
            cycleSheetState();
          }
        }}
        className="md:hidden touch-none select-none px-4 pt-2.5 pb-1 cursor-grab active:cursor-grabbing flex items-center justify-center shrink-0"
      >
        <div className="w-11 h-1.5 rounded-full bg-slate-500/60" />
      </div>

      {/* Sticky Sheet Header */}
      <div
        id="sheet-header"
        onTouchStart={(e) => startDrag(e.touches[0].clientY, e.target)}
        onPointerDown={(e) => {
          if (e.pointerType !== 'touch') startDrag(e.clientY, e.target);
        }}
        className="px-4 md:px-6 pt-1 md:pt-5 pb-3 md:pb-4 border-b border-slate-400/15 shrink-0 touch-none md:touch-auto"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-safety font-bold truncate">
              <span id="hdr-eyebrow" className="block truncate">
                {resort.nameEn} · {resort.areaLabel}
              </span>
            </div>
            <div className="flex items-baseline gap-2.5 mt-0.5 flex-wrap">
              <h1
                id="hdr-name"
                className="text-xl md:text-2xl font-black tracking-tight text-white leading-tight"
              >
                {resort.name}
              </h1>
              <span
                id="hdr-name-ja"
                className="desktop-only-sub text-xs text-slate-400 font-medium"
              >
                {resort.nameJa}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              id="btn-prev-resort"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPrevResort();
              }}
              className="w-9 h-9 md:w-8 md:h-8 rounded-lg bg-tile border border-slate-400/15 text-slate-300 hover:text-white hover:border-safety/50 flex items-center justify-center transition-colors"
              aria-label="上一座雪場"
              title="上一座雪場"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              id="btn-next-resort"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNextResort();
              }}
              className="w-9 h-9 md:w-8 md:h-8 rounded-lg bg-tile border border-slate-400/15 text-slate-300 hover:text-white hover:border-safety/50 flex items-center justify-center transition-colors"
              aria-label="下一座雪場"
              title="下一座雪場"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              id="btn-sheet-toggle"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                cycleSheetState();
              }}
              className="md:hidden h-9 px-3 rounded-lg bg-safety text-obsidian text-xs font-black flex items-center gap-1"
              aria-label="切換詳情展開狀態"
            >
              <span id="sheet-toggle-label">
                {sheetState === 'peek' ? '展開' : sheetState === 'half' ? '全螢幕' : '收合'}
              </span>
            </button>
          </div>
        </div>

        {/* Sub-badges */}
        <div id="hdr-badges" className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span
            className={`px-2 py-0.5 rounded-md font-bold ${
              resort.sTurnRating === 5
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-tile text-slate-300 border border-slate-400/20'
            }`}
          >
            S-Turn {formatStars(resort.sTurnRating)}
          </span>
          <span className="px-2 py-0.5 rounded-md font-mono font-bold bg-tile text-slate-200 border border-slate-400/20">
            營業 {resort.shortDayLabel}
          </span>
          <span
            className={`px-2 py-0.5 rounded-md font-bold ${
              resort.hasNightSki
                ? 'bg-glacier/15 text-glacier border border-glacier/30'
                : 'bg-tile text-slate-400 border border-slate-400/15'
            }`}
          >
            {resort.hasNightSki ? `夜滑 ${resort.shortNightLabel}` : '無常態夜滑'}
          </span>
          <span className="hidden md:inline-flex px-2 py-0.5 rounded-md font-mono bg-tile text-slate-300 border border-slate-400/15">
            {resort.courseCount} 條雪道 · 標高 {resort.elevation}
          </span>
        </div>
      </div>

      {/* Quick Section Jump Strip */}
      <div
        id="inspector-jump-bar"
        className="inspector-jump-bar px-4 md:px-6 py-2 bg-obsidian/50 border-b border-slate-400/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0"
      >
        {[
          { id: 'sec-strategy', label: '練功攻略' },
          { id: 'sec-trailmap', label: '雪道地圖' },
          { id: 'sec-access', label: '交通與票價' },
          { id: 'sec-rentals', label: '裝備租借' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => jumpToSection(tab.id)}
            className="px-2.5 py-1 rounded-md text-xs font-bold text-slate-300 hover:text-white hover:bg-tile transition-colors whitespace-nowrap"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Scrollable Inspector Body */}
      <div
        ref={bodyRef}
        id="inspector-body"
        className="inspector-body flex-1 overflow-y-auto dark-scroll px-4 md:px-6 py-4 space-y-5 pb-8"
      >
        {/* 2x2 Tabular KPI Strip (Shuttle / Ticket / Daytime Hours / Night Ski) */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-tile border border-slate-400/15 p-3">
            <div className="text-[11px] font-medium text-slate-400">接駁車程</div>
            <div className="text-base md:text-lg font-black text-white font-mono tnum mt-0.5">
              {resort.shuttleMinutes} 分鐘
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              {getShuttleShortTag(resort)}
            </div>
          </div>

          <div className="rounded-xl bg-tile border border-slate-400/15 p-3">
            <div className="text-[11px] font-medium text-slate-400">
              {isWebCheaper ? 'WEB 預售最低' : '成人一日券'}
            </div>
            <div className="text-base md:text-lg font-black text-white font-mono tnum mt-0.5">
              ¥{minPrice.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              {isWebCheaper
                ? `現場 ¥${resort.adultOneDayPrice.toLocaleString()}`
                : '高 CP 值參考票價'}
            </div>
          </div>

          <div className="rounded-xl bg-tile border border-slate-400/15 p-3">
            <div className="text-[11px] font-medium text-slate-400">日間營業時間</div>
            <div className="text-sm md:text-base font-black text-white font-mono tnum mt-0.5">
              {resort.shortDayLabel}
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              {resort.shortDaySub}
            </div>
          </div>

          <div className="rounded-xl bg-tile border border-slate-400/15 p-3">
            <div className="text-[11px] font-medium text-slate-400">夜滑時段</div>
            <div
              className={`text-sm md:text-base font-black font-mono tnum mt-0.5 ${
                resort.hasNightSki ? 'text-glacier' : 'text-slate-400'
              }`}
            >
              {resort.shortNightLabel}
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              {resort.shortNightSub}
            </div>
          </div>
        </div>

        {/* One-Click Zoom to Resort Dynamic Trails & Facility POIs */}
        <button
          id="btn-inspect-trails"
          type="button"
          onClick={() => onInspectTrailsOnMap(resort.id)}
          className="w-full px-4 py-3 rounded-xl bg-safety text-obsidian text-xs md:text-sm font-black hover:brightness-110 transition-all flex items-center justify-center gap-2 shadow-lg shadow-safety/20"
        >
          <Compass className="w-4 h-4 shrink-0" />
          <span>在地圖放大檢視動態雪道與設施（餐廳／廁所／醫療）</span>
        </button>

        {/* Special Season Alert */}
        {resort.specialAlert && (
          <div className="rounded-xl p-3.5 alert-orange-block space-y-1">
            <div className="text-xs font-black text-safety flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>雪季重要營運異動</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{resort.specialAlert}</p>
          </div>
        )}

        {/* Slope Difficulty Distribution Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-300">
              雪道難度分佈（共 {resort.courseCount} 條）
            </span>
            <span className="font-mono text-[11px] text-slate-400 tnum">
              標高 {resort.elevation}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-obsidian border border-slate-400/25">
            <div
              style={{ width: `${diff.beginner}%` }}
              className="bg-[#22C55E]"
              title={`初級 ${diff.beginner}%`}
            />
            <div
              style={{ width: `${diff.intermediate}%` }}
              className="bg-[#EF4444]"
              title={`中級 ${diff.intermediate}%`}
            />
            <div
              style={{ width: `${diff.advanced}%` }}
              className="bg-[#111827]"
              title={`高級 ${diff.advanced}%`}
            />
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400 tnum">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
              {diff.beginner}% 初級
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
              {diff.intermediate}% 中級
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#111827] border border-slate-300/60" />
              {diff.advanced}% 高級
            </span>
          </div>
        </div>

        {/* Section: S-Turn Strategy */}
        <section id="sec-strategy" className="space-y-3 pt-2 border-t border-slate-400/15">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <span className="w-1.5 h-4 rounded-full bg-safety" />
              單板 S-Turn 練功攻略
            </h2>
            <span className="text-[11px] font-bold text-emerald-400">{resort.sTurnLabel}</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {resort.sTurnStrategy.summary}
          </p>

          <div className="space-y-2">
            {resort.sTurnStrategy.recommendedRuns.map((run) => (
              <div
                key={run.name}
                className="rounded-xl bg-tile/80 border border-slate-400/15 p-3 space-y-1"
              >
                <div className="text-xs font-bold text-white">{run.name}</div>
                <div className="text-[11px] font-mono text-glacier">{run.specs}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{run.tip}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl p-3 alert-ice-block">
            <div className="text-[11px] font-black text-glacier mb-1">動線與纜車實戰建議</div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {resort.sTurnStrategy.routeTip}
            </p>
          </div>
        </section>

        {/* Section: Official Trail Map */}
        <section id="sec-trailmap" className="space-y-2.5 pt-2 border-t border-slate-400/15">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <span className="w-1.5 h-4 rounded-full bg-safety" />
            官方雪道地圖
          </h2>

          {resort.trailMap.mapType === 'pdf' ? (
            <div className="rounded-xl bg-tile border border-slate-400/20 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-safety/15 border border-safety/35 text-safety text-[10px] font-mono font-bold">
                    官方 PDF 全景雪道圖
                  </div>
                  <p className="text-sm font-bold text-white">
                    {resort.name} 最新版官方路線圖（PDF 高解析）
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {resort.trailMapNote || '點擊下方按鈕直接開啟官方高解析 PDF 雪道圖。'}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-obsidian border border-slate-400/20 flex items-center justify-center text-safety shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={resort.trailMap.trailMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[160px] px-4 py-2.5 rounded-xl bg-safety text-obsidian text-xs font-black text-center hover:brightness-110 transition-all flex items-center justify-center gap-1.5"
                >
                  開啟官方 PDF 雪道圖
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={resort.trailMap.officialMapPage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 rounded-xl bg-obsidian border border-slate-400/25 text-xs font-bold text-slate-200 hover:text-white hover:border-glacier/50 transition-colors"
                >
                  官網雪道介紹頁
                </a>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-tile border border-slate-400/20 overflow-hidden">
              {!imgFailed ? (
                <div
                  role="button"
                  tabIndex={0}
                  data-lightbox-open="true"
                  onClick={() => onOpenLightbox(resort)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenLightbox(resort);
                    }
                  }}
                  className="relative group cursor-pointer"
                >
                  <img
                    id="inspector-trail-img"
                    src={resort.trailMap.trailMapUrl}
                    alt={`${resort.name} 官方雪道地圖`}
                    onError={() => setImgFailed(true)}
                    className="w-full h-44 object-cover object-center bg-obsidian transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white drop-shadow">
                      {resort.name} 全區雪道圖
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-obsidian/85 border border-slate-400/30 text-[11px] font-bold text-glacier backdrop-blur">
                      點擊放大
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-4 text-xs text-slate-300 space-y-2">
                  <p>雪道圖縮圖暫時無法顯示，請直接前往官網檢視高清雪道圖：</p>
                  <a
                    href={resort.trailMap.officialMapPage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-safety hover:underline"
                  >
                    前往官方雪道導覽頁 ↗
                  </a>
                </div>
              )}

              <div className="px-3.5 py-2.5 bg-obsidian/50 border-t border-slate-400/15 flex items-center justify-between text-xs">
                <span className="text-slate-400">可於現場手機離線或放大核對纜車編號</span>
                <a
                  href={resort.trailMap.officialMapPage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-glacier hover:underline shrink-0"
                >
                  官方雪道頁 ↗
                </a>
              </div>
            </div>
          )}
        </section>

        {/* Section: Access & Pricing */}
        <section id="sec-access" className="space-y-3 pt-2 border-t border-slate-400/15">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <span className="w-1.5 h-4 rounded-full bg-safety" />
            交通接駁與雪票資訊
          </h2>

          <div className="rounded-xl bg-tile border border-slate-400/15 p-3.5 space-y-2 text-xs">
            <div className="flex justify-between gap-3">
              <span className="text-slate-400 shrink-0">東京新幹線</span>
              <span className="text-slate-100 text-right">{resort.access.shinkansen}</span>
            </div>
            <div className="flex justify-between gap-3 border-t border-slate-400/10 pt-2">
              <span className="text-slate-400 shrink-0">搭車位置</span>
              <span className="text-slate-100 text-right">{resort.access.boardingLocation}</span>
            </div>
            <div className="flex justify-between gap-3 border-t border-slate-400/10 pt-2">
              <span className="text-slate-400 shrink-0">車程＆預約</span>
              <span className="text-slate-100 text-right">
                {resort.access.shuttleDuration} · {resort.access.reservation}
              </span>
            </div>
          </div>

          <div className="rounded-xl p-3.5 alert-orange-block space-y-1">
            <div className="text-xs font-black text-safety">末班車與分區避坑提醒</div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {resort.access.shuttleWarning}
            </p>
          </div>

          <div className="rounded-xl bg-tile border border-slate-400/15 p-3.5 space-y-2 text-xs">
            <div className="flex justify-between gap-3">
              <span className="text-slate-400 shrink-0">2026–27 雪季</span>
              <span className="text-white font-mono text-right">{resort.seasonPeriod}</span>
            </div>
            <div className="flex justify-between gap-3 border-t border-slate-400/10 pt-2">
              <span className="text-slate-400 shrink-0">日間營業</span>
              <span className="text-slate-100 font-mono text-right">{resort.dayHours}</span>
            </div>
            <div className="flex justify-between gap-3 border-t border-slate-400/10 pt-2">
              <span className="text-slate-400 shrink-0">夜滑時段</span>
              <span className="text-slate-100 text-right">{resort.nightHours}</span>
            </div>
            <div className="border-t border-slate-400/10 pt-2 space-y-1">
              <div className="text-slate-400">參考票價</div>
              <div className="text-white font-bold leading-relaxed">
                {resort.adultOneDayTicket}
              </div>
              <div className="text-emerald-400 leading-relaxed pt-0.5">{resort.ticketTips}</div>
            </div>
          </div>
        </section>

        {/* Section: Rentals */}
        <section id="sec-rentals" className="space-y-3 pt-2 border-t border-slate-400/15">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <span className="w-1.5 h-4 rounded-full bg-safety" />
            裝備租賃與配件規範
          </h2>

          <div className="rounded-xl bg-tile border border-slate-400/15 p-3.5 space-y-2 text-xs">
            <div>
              <span className="text-slate-400">雪具中心：</span>
              <span className="text-white font-bold">{resort.rentals.shopName}</span>
            </div>
            <div>
              <span className="text-slate-400">營業時間：</span>
              <span className="text-slate-200 font-mono">{resort.rentals.hours}</span>
            </div>
            <div>
              <span className="text-slate-400">租金參考：</span>
              <span className="text-slate-200">{resort.rentals.prices}</span>
            </div>
            <div className="pt-1 text-glacier leading-relaxed">{resort.rentals.tips}</div>
          </div>

          <div className="rounded-xl p-3 alert-orange-block text-xs text-slate-200 leading-relaxed">
            <span className="font-black text-safety block mb-0.5">貼身配件務必確認</span>
            {resort.rentals.accessoryWarning}
          </div>
        </section>

        {/* Bottom Action Bar */}
        <div className="pt-2 flex flex-wrap items-center gap-2.5">
          <a
            href={resort.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-w-[140px] px-4 py-3 rounded-xl bg-safety text-obsidian text-xs font-black text-center hover:brightness-110 transition-all"
          >
            前往官方網站 ↗
          </a>
          <button
            id="btn-inspector-pk"
            type="button"
            onClick={() => onTogglePk(resort.id)}
            className={`px-4 py-3 rounded-xl border text-xs font-bold transition-colors ${
              isInPk
                ? 'bg-glacier/15 border-glacier/50 text-glacier'
                : 'bg-tile border-slate-400/25 text-slate-200 hover:border-safety/60'
            }`}
          >
            {isInPk ? '✓ 已在 PK 比較中' : '+ 加入並排 PK'}
          </button>
        </div>
      </div>
    </aside>
  );
};
