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
        'bg-[#F8EAE6] dark:bg-[#2F1A1D] text-[#A52B35] dark:text-[#F09BA3] border-[#E7C9C4] dark:border-[#5D2E34]',
    },
    {
      id: 'works',
      href: '/works',
      label: isEn ? 'Works' : 'ผลงาน',
      icon: Disc3,
      tileClass:
        'bg-[#EBF2EE] dark:bg-[#172B23] text-[#1F4234] dark:text-[#96CBB3] border-[#C8D8CE] dark:border-[#2C4E40]',
    },
    {
      id: 'dice',
      href: '/dice',
      label: 'DICE',
      icon: Users,
      tileClass:
        'bg-[#F8F1E2] dark:bg-[#2B2418] text-[#8F7035] dark:text-[#E5C98B] border-[#E4D3B2] dark:border-[#54462A]',
    },
    {
      id: 'blog',
      href: '/blog',
      label: 'BLOG',
      icon: Newspaper,
      tileClass:
        'bg-[#F6EBE4] dark:bg-[#2D1E19] text-[#9A342B] dark:text-[#EFA594] border-[#E4C9BD] dark:border-[#56332A]',
    },
    {
      id: 'guide',
      href: '/prize-guide',
      label: isEn ? 'Guide' : 'คู่มือไพรซ์',
      icon: BookOpen,
      tileClass:
        'bg-[#E9F1EC] dark:bg-[#152821] text-[#244E3D] dark:text-[#94CEB6] border-[#C5D8CD] dark:border-[#2B4E41]',
    },
    {
      id: 'fanchant',
      href: '/fanchant',
      label: isEn ? 'Fanchant' : 'แฟนแชนท์',
      icon: Megaphone,
      tileClass:
        'bg-[#F6E8E8] dark:bg-[#2C191C] text-[#9B2938] dark:text-[#EEA0AA] border-[#E3C4C8] dark:border-[#542D33]',
    },
    {
      id: 'roadmap',
      href: '/roadmap',
      label: isEn ? 'Roadmap' : 'เส้นทาง',
      icon: Map,
      tileClass:
        'bg-[#F4EEE2] dark:bg-[#262219] text-[#7D6638] dark:text-[#DEC084] border-[#DDD0B8] dark:border-[#4B402B]',
    },
    {
      id: 'extension',
      href: '/extension',
      label: isEn ? 'Charts' : 'ชาร์ตเพลง',
      icon: Puzzle,
      tileClass:
        'bg-[#ECEFE9] dark:bg-[#1A2922] text-[#2C4B3B] dark:text-[#A3CBB5] border-[#CCD6C7] dark:border-[#304A3D]',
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
              <span className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-1.5 rounded-full bg-[#C9AE74] border border-[#8E713B]/60 z-10 shadow-xs"
                />
                <span
                  className={`w-[52px] h-[52px] rounded-[16px] border-2 flex items-center justify-center shadow-[0_8px_18px_-10px_rgba(31,66,52,0.28)] ${item.tileClass}`}
                >
                  <Icon className="w-[21px] h-[21px]" strokeWidth={2.1} />
                </span>
              </span>
              <span className="text-[11px] font-bold text-[#1F4234] dark:text-[#F4ECE0] leading-tight truncate max-w-full text-center">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
