import React, { useMemo, useState } from 'react';
import { CheckSquare, Plus, RotateCcw, ShieldAlert, Trash2 } from 'lucide-react';
import type { ChecklistItem, GeneralPrepTip } from '../types/ski';

interface ChecklistViewProps {
  items: ChecklistItem[];
  generalTips: GeneralPrepTip[];
  checklistDone: Record<string, boolean>;
  onToggleItem: (itemId: string) => void;
  onAddCustomItem: (label: string, category: string) => void;
  onRemoveCustomItem: (itemId: string) => void;
  onResetChecklist: () => void;
}

export const ChecklistView: React.FC<ChecklistViewProps> = ({
  items,
  generalTips,
  checklistDone,
  onToggleItem,
  onAddCustomItem,
  onRemoveCustomItem,
  onResetChecklist,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('全部');
  const [newLabel, setNewLabel] = useState('');
  const [newCategory, setNewCategory] = useState('個人自訂');

  const categories = useMemo(() => {
    const set = new Set<string>(['全部']);
    items.forEach((item) => set.add(item.category));
    return Array.from(set);
  }, [items]);

  const visibleItems = useMemo(
    () =>
      activeCategory === '全部'
        ? items
        : items.filter((item) => item.category === activeCategory),
    [activeCategory, items]
  );

  const doneCount = items.filter((item) => Boolean(checklistDone[item.id])).length;
  const donePct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    onAddCustomItem(newLabel, newCategory);
    setNewLabel('');
  };

  return (
    <section id="view-checklist" className="min-h-[calc(100dvh-56px)] pb-24 md:pb-12">
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-7">
        {/* Heading + Progress Summary */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-400/15 pb-5">
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-safety">
              SNOWBOARDER PRE-TRIP CHECKLIST
            </p>
            <h2 className="text-2xl md:text-3xl font-black text-white mt-1">
              行前與單板練功檢查清單
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              出發前逐項打勾確認必帶貼身配件、護具與證件支付，也能自由新增個人自訂待辦項目（自動存於瀏覽器）。
            </p>
          </div>

          <button
            id="btn-reset-checklist"
            type="button"
            onClick={onResetChecklist}
            className="self-start md:self-auto px-3.5 py-2 rounded-xl text-xs font-bold bg-tile border border-slate-400/20 text-slate-300 hover:text-white hover:border-safety/50 transition-colors flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重設勾選進度
          </button>
        </div>

        {/* Progress Card */}
        <div className="rounded-2xl bg-panel border border-slate-400/15 p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-safety" />
              <span className="text-sm font-black text-white">裝備整備進度</span>
            </div>
            <span
              id="checklist-progress-text"
              className="text-sm font-mono font-black text-glacier tnum"
            >
              {doneCount} / {items.length} 已備妥（{donePct}%）
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-obsidian overflow-hidden border border-slate-400/15">
            <div
              id="checklist-progress-bar"
              className="h-full bg-safety transition-all duration-300"
              style={{ width: `${donePct}%` }}
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-safety text-obsidian border-safety'
                      : 'bg-tile text-slate-300 border-slate-400/15 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Checklist Grid */}
        <div id="checklist-grid" className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleItems.map((item) => {
            const checked = Boolean(checklistDone[item.id]);
            return (
              <div
                key={item.id}
                className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors ${
                  checked
                    ? 'bg-panel/60 border-slate-400/10'
                    : 'bg-panel border-slate-400/20 hover:border-safety/40'
                }`}
              >
                <label className="flex items-start gap-3 flex-1 min-w-0 cursor-pointer">
                  <input
                    type="checkbox"
                    className="dark-checkbox mt-0.5 checklist-chk"
                    checked={checked}
                    onChange={() => onToggleItem(item.id)}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-mono font-bold text-safety uppercase">
                      {item.category}
                    </div>
                    <div
                      className={`text-xs md:text-sm font-medium mt-0.5 leading-relaxed ${
                        checked ? 'line-through text-slate-500' : 'text-slate-100'
                      }`}
                    >
                      {item.label}
                    </div>
                  </div>
                </label>

                {item.isCustom && (
                  <button
                    type="button"
                    onClick={() => onRemoveCustomItem(item.id)}
                    aria-label={`刪除自訂項目 ${item.label}`}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-safety hover:bg-tile transition-colors shrink-0"
                    title="刪除此自訂項目"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Add Custom Item Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-panel border border-slate-400/15 p-4 md:p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <input
            id="custom-item-input"
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="新增自訂待辦（例如：預購新幹線車票、攜帶行動電源…）"
            className="flex-1 rounded-xl bg-obsidian border border-slate-400/20 px-3.5 py-2.5 text-xs md:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-safety"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            aria-label="選擇自訂項目分類"
            className="dark-select sm:w-36"
          >
            <option value="個人自訂">個人自訂</option>
            <option value="必帶貼身裝備">必帶貼身裝備</option>
            <option value="練功護具">練功護具</option>
            <option value="保暖穿戴">保暖穿戴</option>
            <option value="證件與支付">證件與支付</option>
          </select>
          <button
            id="btn-add-custom-item"
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-safety text-obsidian text-xs font-black hover:brightness-110 transition-all flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            加入清單
          </button>
        </form>

        {/* General Evergreen Tips */}
        <div className="space-y-3 pt-2">
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-safety" />
            越後湯澤滑雪行前通用提醒
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {generalTips.map((tip) => (
              <div key={tip.title} className="rounded-2xl p-4 alert-orange-block space-y-1.5">
                <div className="text-xs font-black text-safety">{tip.title}</div>
                <p className="text-xs text-slate-200 leading-relaxed">{tip.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
