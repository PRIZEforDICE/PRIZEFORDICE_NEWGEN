import {
  BookOpen,
  Calendar,
  Disc3,
  Map,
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
        'bg-[#FDF2F2] dark:bg-[#2C181B] text-[#B42D39] dark:text-[#F5A0A8] ring-[#F2D5D5] dark:ring-[#562B31]',
    },
    {
      id: 'works',
      href: '/works',
      label: isEn ? 'Works' : 'ผลงาน',
      icon: Disc3,
      tileClass:
        'bg-[#EEF6F2] dark:bg-[#142720] text-[#1D523E] dark:text-[#90D1B4] ring-[#D1E3DA] dark:ring-[#274B3D]',
    },
    {
      id: 'dice',
      href: '/dice',
      label: 'DICE',
      icon: Users,
      tileClass:
        'bg-[#FCF6E8] dark:bg-[#282115] text-[#9A7126] dark:text-[#C5B6FF] ring-[#EFE0BE] dark:ring-[#4E4025]',
    },
    {
      id: 'guide',
      href: '/prize-guide',
      label: isEn ? 'Guide' : 'คู่มือไพรซ์',
      icon: BookOpen,
      tileClass:
        'bg-[#EEF4F8] dark:bg-[#13222C] text-[#245A7A] dark:text-[#8BC3E3] ring-[#D2E2EC] dark:ring-[#244254]',
    },
    {
      id: 'roadmap',
      href: '/roadmap',
      label: isEn ? 'Roadmap' : 'เส้นทาง',
      icon: Map,
      tileClass:
        'bg-[#F4F3F8] dark:bg-[#241E16] text-[#7F5E33] dark:text-[#E2C290] ring-[#E6DAC4] dark:ring-[#493D29]',
    },
    {
      id: 'extension',
      href: '/extension',
      label: isEn ? 'Charts' : 'ชาร์ตเพลง',
      icon: Puzzle,
      tileClass:
        'bg-[#F2F0F7] dark:bg-[#1D1928] text-[#56418A] dark:text-[#C4B4EC] ring-[#DDD6EE] dark:ring-[#3A3154]',
    },
  ];

  return (
    <section
      aria-label={isEn ? 'Quick shortcuts' : 'ทางลัดเมนูหลัก'}
      className="lg:hidden"
    >
      <div className="grid grid-cols-6 gap-1 px-3 py-0.5">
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
              className="pfd-native-tap active:scale-95 transition-transform duration-150 min-w-0 flex flex-col items-center gap-1.5 py-0.5 cursor-pointer"
            >
              <span
                className={`w-[48px] h-[48px] rounded-[16px] ring-1 flex items-center justify-center shadow-[0_6px_16px_-10px_rgba(24,20,16,0.18)] ${item.tileClass}`}
              >
                <Icon className="w-[21px] h-[21px]" strokeWidth={1.9} />
              </span>
              <span className="text-[10.5px] font-semibold text-[#2E251F] dark:text-[#EDE4D8] leading-tight truncate max-w-full text-center tracking-[-0.01em]">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

