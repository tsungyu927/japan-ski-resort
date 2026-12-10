import React from 'react';
import { CheckSquare, Columns3, Map as MapIcon, Mountain } from 'lucide-react';
import type { SiteConfig, ViewMode } from '../types/ski';

interface NavigationProps {
  siteConfig: SiteConfig;
  activeView: ViewMode;
  onChangeView: (view: ViewMode) => void;
}

const NAV_ITEMS: { key: ViewMode; label: string }[] = [
  { key: 'map', label: '地圖' },
  { key: 'compare', label: '雪場比較' },
  { key: 'checklist', label: '行前清單' },
];

export const SubViewHeader: React.FC<NavigationProps> = ({
  siteConfig,
  activeView,
  onChangeView,
}) => {
  if (activeView === 'map') return null;

  return (
    <header
      id="subview-header"
      className="sticky top-0 z-30 bg-obsidian/92 backdrop-blur-xl border-b border-slate-400/15"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-safety/15 border border-safety/40 flex items-center justify-center text-safety shrink-0">
            <Mountain className="w-4 h-4" strokeWidth={2.2} />
          </div>
          <div className="truncate">
            <span className="text-sm md:text-base font-black tracking-tight text-white">
              {siteConfig.siteTitle}
            </span>
            <span className="hidden sm:inline-block ml-2 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              {siteConfig.siteSubtitle}
            </span>
          </div>
        </div>

        <nav
          className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-tile border border-slate-400/15"
          aria-label="主導覽切換"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                data-nav-view={item.key}
                onClick={() => onChangeView(item.key)}
                className={`px-4 py-1.5 rounded-lg text-xs transition-colors ${
                  isActive
                    ? 'bg-safety text-obsidian font-black'
                    : 'text-slate-300 font-bold hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-tile border border-slate-400/15 text-glacier">
            {siteConfig.season} 雪季
          </span>
        </div>
      </div>
    </header>
  );
};

export const MobileBottomNav: React.FC<Omit<NavigationProps, 'siteConfig'>> = ({
  activeView,
  onChangeView,
}) => {
  const icons: Record<ViewMode, React.ReactNode> = {
    map: <MapIcon className="w-5 h-5" />,
    compare: <Columns3 className="w-5 h-5" />,
    checklist: <CheckSquare className="w-5 h-5" />,
  };

  return (
    <nav
      id="mobile-bottom-nav"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 pb-[env(safe-area-inset-bottom,0px)] bg-[#0F151D]/95 backdrop-blur-xl border-t border-slate-400/20 flex items-center justify-around px-2"
      aria-label="手機版主導覽"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = activeView === item.key;
        return (
          <button
            key={item.key}
            type="button"
            data-nav-view={item.key}
            onClick={() => onChangeView(item.key)}
            className={`flex-1 min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-bold transition-colors ${
              isActive ? 'text-safety bg-safety/10' : 'text-slate-400'
            }`}
          >
            {icons[item.key]}
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
