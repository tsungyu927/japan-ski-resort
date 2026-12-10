import React, { useMemo, useState } from 'react';
import type { Resort, SortKey } from '../types/ski';
import {
  formatStars,
  getKeyRiskSummary,
  getMinRefPrice,
  sortResorts,
} from '../lib/resortUtils';

interface CompareViewProps {
  resorts: Resort[];
  pkIds: string[];
  onTogglePk: (resortId: string) => void;
  onLocateOnMap: (resortId: string) => void;
}

export const CompareView: React.FC<CompareViewProps> = ({
  resorts,
  pkIds,
  onTogglePk,
  onLocateOnMap,
}) => {
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const [nightOnly, setNightOnly] = useState(false);

  const sortedResorts = useMemo(
    () => sortResorts(resorts, sortBy, nightOnly),
    [nightOnly, resorts, sortBy]
  );

  const pkResorts = useMemo(
    () =>
      pkIds
        .map((id) => resorts.find((r) => r.id === id))
        .filter((r): r is Resort => Boolean(r)),
    [pkIds, resorts]
  );

  const minShuttle = pkResorts.length
    ? Math.min(...pkResorts.map((r) => r.shuttleMinutes))
    : 0;
  const minTicket = pkResorts.length
    ? Math.min(...pkResorts.map((r) => getMinRefPrice(r)))
    : 0;

  const sortOptions: { key: SortKey; label: string }[] = [
    { key: 'default', label: '綜合推薦' },
    { key: 'shuttle', label: '接駁最短' },
    { key: 'price', label: '票價最省' },
    { key: 'sturn', label: 'S-Turn 最高' },
  ];

  return (
    <section id="view-compare" className="min-h-[calc(100dvh-56px)] pb-24 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-8">
        {/* Page Heading + Sort / Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-400/15 pb-5">
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-safety">
              SNOWBOARDER GEAR SPEC MATRIX
            </p>
            <h2 className="text-2xl md:text-3xl font-black text-white mt-1">
              雪場規格比較與並排 PK（收錄 {resorts.length} 座）
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              先用總覽表快速篩選車程、雪票與營業時間，再勾選 2–3 座雪場並排對照攻略細節。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-panel border border-slate-400/15">
              {sortOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  data-sort={opt.key}
                  onClick={() => setSortBy(opt.key)}
                  className={`sort-btn px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    sortBy === opt.key
                      ? 'bg-safety text-obsidian'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              id="btn-compare-night-only"
              type="button"
              onClick={() => setNightOnly((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                nightOnly
                  ? 'border-glacier bg-glacier/15 text-white'
                  : 'border-slate-400/20 bg-panel text-slate-300 hover:text-white'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-glacier" />
              只顯示有夜滑
            </button>
          </div>
        </div>

        {/* Spec Table */}
        <div className="rounded-2xl bg-panel border border-slate-400/15 overflow-hidden">
          <div className="px-4 md:px-5 py-3.5 border-b border-slate-400/15 flex flex-wrap items-center justify-between gap-2 bg-tile/50">
            <h3 className="text-sm font-black text-white">雪場規格總覽表（共 {resorts.length} 座）</h3>
            <span
              id="pk-count-badge"
              className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-safety/15 text-safety border border-safety/30"
            >
              已選 PK：{pkIds.length} / 3 座
            </span>
          </div>

          <div className="overflow-x-auto dark-scroll">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="border-b border-slate-400/15 text-[11px] font-bold text-slate-400 bg-obsidian/60">
                  <th className="py-3 pl-4 pr-2 w-14 text-center">加入 PK</th>
                  <th className="py-3 px-3 sticky left-0 bg-[#0F151D] z-10 sticky-col-shadow w-44">
                    雪場名稱
                  </th>
                  <th className="py-3 px-3 w-28">越後湯澤接駁</th>
                  <th className="py-3 px-3 w-32">參考最低一日券</th>
                  <th className="py-3 px-3 w-28">S-Turn 評等</th>
                  <th className="py-3 px-3 w-36">日間營業時間</th>
                  <th className="py-3 px-3 w-36">夜滑時段</th>
                  <th className="py-3 px-3 w-32">雪道難度</th>
                  <th className="py-3 px-3">關鍵避坑重點</th>
                  <th className="py-3 pr-4 pl-2 w-24 text-right">定位</th>
                </tr>
              </thead>
              <tbody id="compare-table-body" className="divide-y divide-slate-400/10 text-xs">
                {sortedResorts.map((r) => {
                  const checked = pkIds.includes(r.id);
                  const minPrice = getMinRefPrice(r);
                  const diff = r.difficultySplit;

                  return (
                    <tr
                      key={r.id}
                      className={`hover:bg-tile/60 transition-colors ${
                        checked ? 'bg-safety/[0.04]' : ''
                      }`}
                    >
                      <td className="py-3.5 pl-4 pr-2 text-center">
                        <input
                          type="checkbox"
                          className="dark-checkbox"
                          checked={checked}
                          onChange={() => onTogglePk(r.id)}
                          aria-label={`將 ${r.name} 加入並排 PK`}
                        />
                      </td>
                      <td
                        className={`py-3.5 px-3 sticky left-0 z-10 sticky-col-shadow ${
                          checked ? 'bg-[#171B22]' : 'bg-[#131A23]'
                        }`}
                      >
                        <div className="font-black text-white text-sm">{r.name}</div>
                        <div className="text-[11px] text-slate-400">{r.nameJa}</div>
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-slate-200 tnum">
                        約 {r.shuttleMinutes} 分
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-white tnum">
                        ¥{minPrice.toLocaleString()}
                        {r.webPrice < r.adultOneDayPrice && (
                          <span className="block text-[10px] font-sans text-emerald-400">
                            WEB 省 ¥{(r.adultOneDayPrice - r.webPrice).toLocaleString()}
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-3.5 px-3 font-bold ${
                          r.sTurnRating === 5 ? 'text-emerald-400' : 'text-slate-300'
                        }`}
                      >
                        {formatStars(r.sTurnRating)}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-mono font-bold text-white tnum">
                          {r.shortDayLabel}
                        </span>
                        <span className="block text-[10px] text-slate-400">{r.shortDaySub}</span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`font-bold ${
                            r.hasNightSki ? 'text-glacier' : 'text-slate-500'
                          }`}
                        >
                          {r.shortNightLabel}
                        </span>
                        <span className="block text-[10px] text-slate-400">{r.shortNightSub}</span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="h-2 w-24 rounded-full overflow-hidden flex bg-obsidian border border-slate-400/25">
                          <div style={{ width: `${diff.beginner}%` }} className="bg-[#22C55E]" />
                          <div
                            style={{ width: `${diff.intermediate}%` }}
                            className="bg-[#EF4444]"
                          />
                          <div style={{ width: `${diff.advanced}%` }} className="bg-[#111827]" />
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-1 tnum">
                          {diff.beginner}% / {diff.intermediate}% / {diff.advanced}%
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-300 max-w-xs">
                        {getKeyRiskSummary(r)}
                      </td>
                      <td className="py-3.5 pr-4 pl-2 text-right">
                        <button
                          type="button"
                          data-locate-resort={r.id}
                          onClick={() => onLocateOnMap(r.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-tile border border-slate-400/20 text-xs font-bold text-glacier hover:border-safety hover:text-safety transition-colors whitespace-nowrap"
                        >
                          地圖定位
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Side-by-Side PK Cards */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg md:text-xl font-black text-white">
                雪場並排 PK 對決（2–3 座即時對照）
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                點擊下方標籤快速切換想比較的雪場組合，系統會自動標示車程最快與票價最優項目。
              </p>
            </div>

            <div id="pk-quick-pills" className="flex flex-wrap items-center gap-1.5">
              {resorts.map((r) => {
                const active = pkIds.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    data-pk-pill={r.id}
                    onClick={() => onTogglePk(r.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      active
                        ? 'bg-safety text-obsidian border-safety'
                        : 'bg-panel text-slate-300 border-slate-400/20 hover:text-white'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {r.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            id="pk-cards-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {pkResorts.map((r) => {
              const topRun = r.sTurnStrategy.recommendedRuns[0];
              const minPrice = getMinRefPrice(r);
              const fastest = pkResorts.length > 1 && r.shuttleMinutes === minShuttle;
              const cheapest = pkResorts.length > 1 && minPrice === minTicket;

              return (
                <article
                  key={r.id}
                  className="rounded-2xl bg-panel border border-slate-400/20 p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-400/15 pb-3.5">
                      <div>
                        <span className="text-[10px] font-mono font-bold text-safety uppercase tracking-wider">
                          {r.nameEn}
                        </span>
                        <h4 className="text-lg font-black text-white mt-0.5">{r.name}</h4>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {fastest && (
                            <span className="px-2 py-0.5 rounded bg-glacier/15 text-glacier border border-glacier/35 text-[10px] font-bold">
                              車程最快
                            </span>
                          )}
                          {cheapest && (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 text-[10px] font-bold">
                              雪票最省
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded bg-tile text-slate-300 border border-slate-400/15 text-[10px] font-bold">
                            S-Turn {formatStars(r.sTurnRating)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTogglePk(r.id)}
                        className="px-2 py-1 rounded-lg bg-tile text-slate-400 hover:text-white text-xs font-bold"
                        title="移除此 PK 項目"
                      >
                        移除
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-tile p-3 border border-slate-400/10">
                        <div className="text-slate-400 text-[11px]">車站接駁</div>
                        <div className="text-base font-black text-white font-mono tnum mt-0.5">
                          約 {r.shuttleMinutes} 分鐘
                        </div>
                      </div>
                      <div className="rounded-xl bg-tile p-3 border border-slate-400/10">
                        <div className="text-slate-400 text-[11px]">最低參考一日券</div>
                        <div className="text-base font-black text-white font-mono tnum mt-0.5">
                          ¥{minPrice.toLocaleString()}
                        </div>
                      </div>
                      <div className="rounded-xl bg-tile p-3 border border-slate-400/10">
                        <div className="text-slate-400 text-[11px]">日間營業</div>
                        <div className="text-sm font-black text-white font-mono tnum mt-0.5">
                          {r.shortDayLabel}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {r.shortDaySub}
                        </div>
                      </div>
                      <div className="rounded-xl bg-tile p-3 border border-slate-400/10">
                        <div className="text-slate-400 text-[11px]">夜滑時段</div>
                        <div
                          className={`text-sm font-black font-mono tnum mt-0.5 ${
                            r.hasNightSki ? 'text-glacier' : 'text-slate-400'
                          }`}
                        >
                          {r.shortNightLabel}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {r.shortNightSub}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div>
                        <div className="text-slate-400 font-bold mb-0.5">
                          首推 S-Turn 練功雪道
                        </div>
                        <div className="text-white font-bold">{topRun.name}</div>
                        <div className="text-glacier font-mono text-[11px]">{topRun.specs}</div>
                      </div>

                      <div>
                        <div className="text-slate-400 font-bold mb-0.5">裝備租借亮點</div>
                        <div className="text-slate-200 leading-relaxed">{r.rentals.shopName}</div>
                        <div className="text-slate-400 mt-0.5">{r.rentals.prices}</div>
                      </div>

                      <div className="rounded-xl p-3 alert-orange-block">
                        <div className="text-safety font-black text-[11px] mb-0.5">
                          末班車＆異動注意
                        </div>
                        <div className="text-slate-200 leading-relaxed">
                          {r.specialAlert || r.access.shuttleWarning}
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLocateOnMap(r.id)}
                    className="w-full py-2.5 rounded-xl bg-tile border border-slate-400/20 text-xs font-bold text-white hover:border-safety hover:text-safety transition-colors"
                  >
                    在地圖檢視完整雪道攻略 →
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
