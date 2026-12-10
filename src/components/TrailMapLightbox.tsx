import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Resort } from '../types/ski';

interface TrailMapLightboxProps {
  resort: Resort | null;
  onClose: () => void;
}

export const TrailMapLightbox: React.FC<TrailMapLightboxProps> = ({ resort, onClose }) => {
  useEffect(() => {
    if (!resort) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, resort]);

  if (!resort) return null;

  return (
    <div
      id="lightbox-modal"
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col p-4 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
    >
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-400/20 shrink-0">
        <div>
          <h3 id="lightbox-title" className="text-base md:text-lg font-black text-white">
            {resort.name}（{resort.nameJa}）— 雪道地圖
          </h3>
          <p className="text-xs text-slate-400">點選背景、右上角按鈕或按 Esc 關閉</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={resort.trailMap.officialMapPage}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 rounded-lg bg-tile border border-slate-400/25 text-xs font-bold text-glacier hover:text-white transition-colors"
          >
            開啟官網雪道頁
          </a>
          <button
            id="lightbox-close"
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-tile border border-slate-400/25 text-white hover:border-safety hover:text-safety flex items-center justify-center transition-colors"
            aria-label="關閉雪道放大視窗"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        id="lightbox-backdrop"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="flex-1 flex items-center justify-center overflow-auto py-4"
      >
        <img
          src={resort.trailMap.trailMapUrl}
          alt={`${resort.name} 官方雪道圖`}
          className="max-w-full max-h-full object-contain rounded-xl border border-slate-400/20 shadow-2xl bg-slate-900"
        />
      </div>
    </div>
  );
};
