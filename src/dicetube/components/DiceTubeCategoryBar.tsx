import { ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { DICETUBE_CATEGORY_ORDER } from '../constants';
import type { DiceTubeCopy } from '../i18n';
import type { DiceTubeCategoryKey, DiceTubeSortOrder } from '../types';

interface DiceTubeCategoryBarProps {
  copy: DiceTubeCopy;
  activeCategory: DiceTubeCategoryKey;
  sortOrder: DiceTubeSortOrder;
  onSelectCategory: (cat: DiceTubeCategoryKey) => void;
  onSortChange: (sort: DiceTubeSortOrder) => void;
}

export function DiceTubeCategoryBar({
  copy,
  activeCategory,
  sortOrder,
  onSelectCategory,
  onSortChange,
}: DiceTubeCategoryBarProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollBy = (delta: number) => {
    scrollerRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
      {/* Scrollable 14-category chip strip */}
      <div className="relative flex-1 min-w-0 flex items-center gap-1">
        <button
          type="button"
          onClick={() => scrollBy(-260)}
          aria-label="Scroll categories left"
          className="hidden sm:inline-flex w-8 h-8 rounded-full shrink-0 items-center justify-center bg-white/58 dark:bg-white/[0.07] backdrop-blur-xl border border-white/75 dark:border-white/14 text-purple-900 dark:text-purple-100 hover:bg-purple-600 hover:text-white hover:border-purple-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={scrollerRef}
          onWheel={(e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && scrollerRef.current) {
              scrollerRef.current.scrollLeft += e.deltaY;
              e.preventDefault();
            }
          }}
          className="flex-1 overflow-x-auto flex items-center gap-2 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {DICETUBE_CATEGORY_ORDER.map((key) => {
            const active = activeCategory === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectCategory(key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 backdrop-blur-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1a1230] dark:bg-white border-[#1a1230] dark:border-white text-white dark:text-[#1a1230] shadow-sm'
                    : 'bg-white/52 dark:bg-white/[0.06] border-white/75 dark:border-white/14 text-[#2c1f4a] dark:text-purple-100 hover:bg-white/85 dark:hover:bg-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]'
                }`}
              >
                {copy.categories[key]}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollBy(260)}
          aria-label="Scroll categories right"
          className="hidden sm:inline-flex w-8 h-8 rounded-full shrink-0 items-center justify-center bg-white/58 dark:bg-white/[0.07] backdrop-blur-xl border border-white/75 dark:border-white/14 text-purple-900 dark:text-purple-100 hover:bg-purple-600 hover:text-white hover:border-purple-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Sort dropdown */}
      <label className="relative inline-flex items-center shrink-0 self-end sm:self-center">
        <ArrowUpDown className="w-3.5 h-3.5 text-purple-600 dark:text-purple-300 absolute left-3 pointer-events-none" />
        <select
          value={sortOrder}
          onChange={(e) => onSortChange(e.target.value as DiceTubeSortOrder)}
          aria-label="Sort videos"
          className="h-9 pl-8 pr-7 rounded-full text-xs font-semibold bg-white/58 dark:bg-white/[0.07] backdrop-blur-xl border border-white/75 dark:border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] text-[#1e1535] dark:text-purple-50 focus:outline-none focus:ring-2 focus:ring-purple-500/30 cursor-pointer"
        >
          <option value="newest">{copy.sortNewest}</option>
          <option value="oldest">{copy.sortOldest}</option>
          <option value="popular">{copy.sortPopular}</option>
        </select>
      </label>
    </div>
  );
}
