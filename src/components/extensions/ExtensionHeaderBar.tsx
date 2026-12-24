import { Activity, ArrowLeft, BarChart3, ExternalLink, Subtitles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { extensionMenuCards } from '../../data/extensions';
import { ExtensionSlug } from '../../types/cms';
import { DiceMark } from '../DiceMark';

interface ExtensionHeaderBarProps {
  activeSlug: ExtensionSlug;
  onNavigate: (path: string) => void;
}

const EXT_ICONS: Record<ExtensionSlug, typeof BarChart3> = {
  'dice-chart': BarChart3,
  'dice-live-count': Activity,
  fansub: Subtitles,
};

export function ExtensionHeaderBar({ activeSlug, onNavigate }: ExtensionHeaderBarProps) {
  const { isEn } = useLanguage();

  return (
    <div className="space-y-2.5 sm:space-y-4">
      <button
        type="button"
        onClick={() => onNavigate('/extension')}
        className="inline-flex items-center gap-1.5 px-4 min-h-[40px] sm:min-h-[36px] rounded-full bg-[#F5EAE4]/80 dark:bg-[#1B2D25]/80 backdrop-blur-md border border-[#DFD0BC]/85 dark:border-[#2B4439] text-xs font-semibold text-[#1F4234] dark:text-[#F5EAE4] hover:bg-[#E7D5CB]/90 dark:hover:bg-[#21362D]/90 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{isEn ? 'Back to All Extensions' : 'กลับไปหน้า Extension ทั้งหมด'}</span>
      </button>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {extensionMenuCards.map((item, idx) => {
          const Icon = EXT_ICONS[item.slug];
          const isActive = item.slug === activeSlug;
          const face = ((idx % 3) + 1) as 1 | 2 | 3;
          const isExternal = item.href.startsWith('http://') || item.href.startsWith('https://');
          const pillClass = `inline-flex items-center gap-2 px-4 min-h-[40px] sm:min-h-[36px] rounded-full text-xs font-semibold border backdrop-blur-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            isActive
              ? 'bg-[#A52B35]/90 border-[#D24B57]/50 text-white shadow-sm'
              : 'bg-[#F5EAE4]/80 dark:bg-[#1B2D25]/80 border-[#DFD0BC]/85 dark:border-[#2B4439] text-[#1F4234] dark:text-[#F5EAE4] hover:bg-[#E7D5CB]/90 dark:hover:bg-[#21362D]/90'
          }`;

          if (isExternal) {
            return (
              <a
                key={item.slug}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className={pillClass}
              >
                <DiceMark className="w-3.5 h-3.5" pips={face} mono={isActive} colorful={!isActive} />
                <Icon className="w-3.5 h-3.5" />
                <span>{item.title}</span>
                <ExternalLink className="w-3 h-3 opacity-80" />
              </a>
            );
          }

          return (
            <button
              key={item.slug}
              type="button"
              onClick={() => onNavigate(item.href)}
              className={pillClass}
            >
              <DiceMark className="w-3.5 h-3.5" pips={face} mono={isActive} colorful={!isActive} />
              <Icon className="w-3.5 h-3.5" />
              <span>{item.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
