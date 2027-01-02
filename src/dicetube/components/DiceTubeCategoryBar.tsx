import { ArrowUpDown, ChevronLeft, ChevronRight, Clapperboard, Film, LayoutGrid, Radio } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Fragment, useEffect, useRef } from 'react';
import {
  DICETUBE_CATEGORY_GROUPS,
  DICETUBE_CATEGORY_STYLES,
  getGroupLabel,
  type DiceTubeCategoryGroupId,
} from '../categoryGroups';
import type { DiceTubeCopy } from '../i18n';
import type { DiceTubeCategoryKey, DiceTubeLang, DiceTubeSortOrder } from '../types';

interface DiceTubeCategoryBarProps {
  copy: DiceTubeCopy;
  lang: DiceTubeLang;
  activeGroup: DiceTubeCategoryGroupId;
  activeCategory: DiceTubeCategoryKey;
  categoryCounts: Record<DiceTubeCategoryKey, number>;
  sortOrder: DiceTubeSortOrder;
  onSelectGroup: (group: DiceTubeCategoryGroupId) => void;
  onSelectCategory: (cat: DiceTubeCategoryKey) => void;
  onSortChange: (sort: DiceTubeSortOrder) => void;
}

const GROUP_TABS: { id: DiceTubeCategoryGroupId; icon: typeof LayoutGrid }[] = [
  { id: 'all', icon: LayoutGrid },
  { id: 'music', icon: Film },
  { id: 'stories', icon: Clapperboard },
  { id: 'formats', icon: Radio },
];

export function DiceTubeCategoryBar({
  copy,
  lang,
  activeGroup,
  activeCategory,
  categoryCounts,
  sortOrder,
  onSelectGroup,
  onSelectCategory,
  onSortChange,
}: DiceTubeCategoryBarProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
  }, [activeGroup]);

  const scrollBy = (delta: number) => {
    scrollerRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const visibleGroups =
    activeGroup === 'all'
      ? DICETUBE_CATEGORY_GROUPS
      : DICETUBE_CATEGORY_GROUPS.filter((g) => g.id === activeGroup);

  const groupTotalCount = (id: DiceTubeCategoryGroupId) => {
    if (id === 'all') return categoryCounts.all;
    const def = DICETUBE_CATEGORY_GROUPS.find((g) => g.id === id);
    if (!def) return 0;
    return def.keys.reduce((sum, key) => sum + (categoryCounts[key] || 0), 0);
  };

  return (
    <div className="rounded-[24px] bg-white/62 dark:bg-[#15131E]/68 backdrop-blur-xl border border-white/80 dark:border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.88),0_12px_32px_-20px_rgba(73,48,168,0.18)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_16px_38px_-22px_rgba(0,0,0,0.55)] p-2.5 sm:p-3.5 space-y-2.5">
      {/* Row 1: Thematic Category Groups + Sort */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-[#E6DAC9]/75 dark:border-white/10">
        <div
          role="tablist"
          aria-label={lang === 'th' ? 'กลุ่มหมวดหมู่วิดีโอ' : 'Video category groups'}
          className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {GROUP_TABS.map(({ id, icon: Icon }) => {
            const active = activeGroup === id;
            const count = groupTotalCount(id);
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectGroup(id)}
                className={`relative inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
                  active
                    ? 'text-white dark:text-[#14121C]'
                    : 'text-[#5C4E44] dark:text-[#D5C9FF]/75 hover:text-[#22212A] dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dicetube-active-group-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#4930A8] dark:bg-[#B9A7FF] shadow-sm"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{getGroupLabel(id, lang)}</span>
                {count > 0 && (
                  <span
                    className={`relative z-10 font-mono tabular-nums text-[10.5px] ${
                      active ? 'opacity-85' : 'opacity-55'
                    }`}
                  >
                    {count.toLocaleString()}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sort selector */}
        <label className="relative inline-flex items-center shrink-0 self-end sm:self-center">
          <ArrowUpDown className="w-3.5 h-3.5 text-[#6D4AFF] dark:text-[#B9A7FF] absolute left-3 pointer-events-none" />
          <select
            value={sortOrder}
            onChange={(e) => onSortChange(e.target.value as DiceTubeSortOrder)}
            aria-label="Sort videos"
            className="h-8.5 pl-8 pr-7 rounded-full text-xs font-semibold bg-white/80 dark:bg-white/[0.08] border border-[#E6E3EF]/90 dark:border-white/14 text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30 cursor-pointer"
          >
            <option value="newest">{copy.sortNewest}</option>
            <option value="oldest">{copy.sortOldest}</option>
            <option value="popular">{copy.sortPopular}</option>
          </select>
        </label>
      </div>

      {/* Row 2: Clearly separated sub-categories with counts & animated active highlight */}
      <div className="relative flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => scrollBy(-280)}
          aria-label="Scroll categories left"
          className="hidden sm:inline-flex w-8 h-8 rounded-full shrink-0 items-center justify-center bg-white/80 dark:bg-white/[0.08] border border-[#E6E3EF]/80 dark:border-white/14 text-[#4930A8] dark:text-[#ECE9F4] hover:bg-[#6D4AFF] hover:text-white hover:border-[#6D4AFF] transition-colors cursor-pointer"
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
          className="flex-1 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeGroup}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-1.5 w-max"
            >
              {/* All chip */}
              <CategoryChip
                label={copy.categories.all}
                count={categoryCounts.all}
                active={activeCategory === 'all'}
                barClass="bg-[#6D4AFF] dark:bg-[#B9A7FF]"
                onClick={() => onSelectCategory('all')}
              />

              {visibleGroups.map((group) => (
                <Fragment key={group.id}>
                  <span
                    aria-hidden="true"
                    className="h-5 w-px mx-1.5 bg-[#DFD9EC] dark:bg-white/15 shrink-0"
                  />
                  {activeGroup === 'all' && (
                    <span className="text-[10.5px] font-bold tracking-wide text-[#777584] dark:text-[#B9A7FF]/75 pr-1 whitespace-nowrap shrink-0 select-none">
                      {getGroupLabel(group.id, lang)}
                    </span>
                  )}
                  {group.keys.map((key) => {
                    const style = DICETUBE_CATEGORY_STYLES[key];
                    return (
                      <CategoryChip
                        key={key}
                        label={copy.categories[key]}
                        count={categoryCounts[key] || 0}
                        active={activeCategory === key}
                        barClass={style.barClass}
                        onClick={() => onSelectCategory(key)}
                      />
                    );
                  })}
                </Fragment>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => scrollBy(280)}
          aria-label="Scroll categories right"
          className="hidden sm:inline-flex w-8 h-8 rounded-full shrink-0 items-center justify-center bg-white/80 dark:bg-white/[0.08] border border-[#E6E3EF]/80 dark:border-white/14 text-[#4930A8] dark:text-[#ECE9F4] hover:bg-[#6D4AFF] hover:text-white hover:border-[#6D4AFF] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface CategoryChipProps {
  label: string;
  count: number;
  active: boolean;
  barClass: string;
  onClick: () => void;
}

function CategoryChip({ label, count, active, barClass, onClick }: CategoryChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-[color,border-color,transform] duration-150 active:scale-[0.97] cursor-pointer ${
        active
          ? 'border-[#22212A] dark:border-[#F4F3F8] text-white dark:text-[#14121C]'
          : 'bg-white/62 dark:bg-white/[0.05] border-[#E6E3EF]/80 dark:border-white/12 text-[#22212A] dark:text-[#ECE9F4] hover:border-[#6D4AFF]/55 dark:hover:border-[#B9A7FF]/45'
      }`}
    >
      {active && (
        <motion.span
          layoutId="dicetube-active-category-bg"
          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#22212A] dark:bg-[#F4F3F8]"
        />
      )}
      <span
        aria-hidden="true"
        className={`relative z-10 w-1.5 h-1.5 rounded-full shrink-0 ${
          active ? 'bg-[#B9A7FF] dark:bg-[#6D4AFF]' : barClass
        }`}
      />
      <span className="relative z-10">{label}</span>
      {count > 0 && (
        <span
          className={`relative z-10 font-mono tabular-nums text-[10.5px] ${
            active ? 'text-white/75 dark:text-[#14121C]/70' : 'text-[#777584] dark:text-[#D5C9FF]/55'
          }`}
        >
          {count.toLocaleString()}
        </span>
      )}
    </button>
  );
}
