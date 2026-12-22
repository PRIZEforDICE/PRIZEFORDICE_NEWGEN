import {
  BookOpen,
  Calendar,
  Disc3,
  Map,
  Megaphone,
  Newspaper,
  Puzzle,
  Users,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface NativeQuickActionsStripProps {
  onNavigate: (href: string) => void;
}

function triggerHaptic(ms = 5) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported vibration APIs
  }
}

export function NativeQuickActionsStrip({ onNavigate }: NativeQuickActionsStripProps) {
  const { isEn } = useLanguage();

  const shortcuts = [
    {
      id: 'schedule',
      href: '/schedule',
      label: isEn ? 'Schedule' : 'ตารางงาน',
      icon: Calendar,
      tileClass:
        'bg-[#F1ECFF] dark:bg-[#251D44] text-[#6D4AFF] dark:text-[#C8B8FF] border-[#E4DBFF] dark:border-[#3A2E66]',
    },
    {
      id: 'works',
      href: '/works',
      label: isEn ? 'Works' : 'ผลงาน',
      icon: Disc3,
      tileClass:
        'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30',
    },
    {
      id: 'dice',
      href: '/dice',
      label: 'DICE',
      icon: Users,
      tileClass:
        'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 border-sky-200/80 dark:border-sky-500/30',
    },
    {
      id: 'blog',
      href: 'https://blog.prizefordice.com',
      label: 'BLOG',
      icon: Newspaper,
      external: true,
      tileClass:
        'bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30',
    },
    {
      id: 'guide',
      href: '/prize-guide',
      label: isEn ? 'Guide' : 'คู่มือไพรซ์',
      icon: BookOpen,
      tileClass:
        'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30',
    },
    {
      id: 'fanchant',
      href: '/fanchant',
      label: isEn ? 'Fanchant' : 'แฟนแชนท์',
      icon: Megaphone,
      tileClass:
        'bg-fuchsia-50 dark:bg-fuchsia-950/45 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-200/80 dark:border-fuchsia-500/30',
    },
    {
      id: 'roadmap',
      href: '/roadmap',
      label: isEn ? 'Roadmap' : 'เส้นทาง',
      icon: Map,
      tileClass:
        'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-500/30',
    },
    {
      id: 'extension',
      href: '/extension',
      label: isEn ? 'Charts' : 'ชาร์ตเพลง',
      icon: Puzzle,
      tileClass:
        'bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border-violet-200/80 dark:border-violet-500/30',
    },
  ];

  return (
    <section
      aria-label={isEn ? 'Quick shortcuts' : 'ทางลัดเมนูหลัก'}
      className="lg:hidden pt-1 pb-2"
    >
      <div className="pfd-no-scrollbar flex items-start gap-2.5 overflow-x-auto px-3.5 snap-x snap-mandatory scroll-px-3.5">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          if (item.external) {
            return (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHaptic(5)}
                className="pfd-native-tap snap-start shrink-0 w-[64px] flex flex-col items-center gap-1.5 py-1 cursor-pointer"
              >
                <span
                  className={`w-[50px] h-[50px] rounded-[16px] border flex items-center justify-center shadow-[0_6px_16px_-10px_rgba(32,20,76,0.22)] ${item.tileClass}`}
                >
                  <Icon className="w-[21px] h-[21px]" strokeWidth={2} />
                </span>
                <span className="text-[11px] font-semibold text-[#2A2736] dark:text-[#ECEAF5] leading-tight truncate max-w-full text-center">
                  {item.label}
                </span>
              </a>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                triggerHaptic(5);
                onNavigate(item.href);
              }}
              className="pfd-native-tap snap-start shrink-0 w-[64px] flex flex-col items-center gap-1.5 py-1 cursor-pointer"
            >
              <span
                className={`w-[50px] h-[50px] rounded-[16px] border flex items-center justify-center shadow-[0_6px_16px_-10px_rgba(32,20,76,0.22)] ${item.tileClass}`}
              >
                <Icon className="w-[21px] h-[21px]" strokeWidth={2} />
              </span>
              <span className="text-[11px] font-semibold text-[#2A2736] dark:text-[#ECEAF5] leading-tight truncate max-w-full text-center">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
