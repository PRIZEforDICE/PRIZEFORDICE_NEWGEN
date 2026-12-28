import { AnimatePresence, motion } from 'motion/react';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

const CONSENT_STORAGE_KEY = 'pfd_cookie_consent_v1';

type ConsentChoice = 'all' | 'essential';

interface StoredConsent {
  choice: ConsentChoice;
  updatedAt: number;
}

function readStoredConsent(): StoredConsent | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredConsent>;
    if (parsed.choice === 'all' || parsed.choice === 'essential') {
      return {
        choice: parsed.choice,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      };
    }
  } catch {
    // Ignore storage read error
  }
  return null;
}

function persistConsent(choice: ConsentChoice) {
  const payload: StoredConsent = { choice, updatedAt: Date.now() };
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write error
  }
  try {
    document.cookie = `pfd_cookie_consent=${choice}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // Ignore cookie error
  }
}

interface CookieConsentBannerProps {
  onNavigate: (path: string) => void;
}

export function CookieConsentBanner({ onNavigate }: CookieConsentBannerProps) {
  const { isEn } = useLanguage();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const existing = readStoredConsent();
    if (!existing) {
      setIsVisible(true);
    }

    const onOpenSettings = () => {
      setIsVisible(true);
    };
    window.addEventListener('pfd-open-cookie-settings', onOpenSettings);
    return () => window.removeEventListener('pfd-open-cookie-settings', onOpenSettings);
  }, []);

  const handleAccept = (choice: ConsentChoice) => {
    persistConsent(choice);
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="cookie-consent-banner"
          role="region"
          aria-label={isEn ? 'Cookie consent notice' : 'การแจ้งเตือนการใช้งานคุกกี้'}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] [[data-app-mode=standalone]_&]:bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:[[data-app-mode=standalone]_&]:bottom-4 inset-x-4 z-30 pointer-events-none flex justify-center"
        >
          <div className="pointer-events-auto w-full max-w-4xl rounded-2xl bg-[#FFFBF4]/88 dark:bg-[#13201B]/88 backdrop-blur-lg backdrop-saturate-150 border border-[#E3D7C7] dark:border-[#D4B77A]/22 shadow-[0_20px_50px_-12px_rgba(31,66,52,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(247,241,231,0.08)] p-4 sm:p-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#F5EAE4] dark:bg-[#1D2F27] text-[#A52B35] dark:text-[#DEC084] flex items-center justify-center shrink-0 mt-0.5">
                  <Cookie className="w-4 h-4" />
                </div>
                <div className="space-y-1 text-xs min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[#241C18] dark:text-[#F4F3F8]">
                      {isEn ? 'Cookie Preferences' : 'เว็บไซต์นี้ใช้คุกกี้เพื่อประสบการณ์ใช้งานที่ดีขึ้น'}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAccept('essential')}
                      aria-label={isEn ? 'Dismiss cookie banner' : 'ปิดแถบคุกกี้'}
                      className="md:hidden w-7 h-7 rounded-full inline-flex items-center justify-center bg-[#F5EAE4]/90 dark:bg-[#1D2F27]/90 text-[#1F4234] dark:text-[#F5EAE4] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs leading-[1.7] text-[#62544A] dark:text-[#BEB3A2] max-w-[65ch]">
                    {isEn
                      ? 'We use essential cookies and local storage to remember your language, theme, saved schedule pins, and site performance preferences.'
                      : 'เราใช้คุกกี้ที่จำเป็นและข้อมูลบนเบราว์เซอร์เพื่อจดจำการตั้งค่าภาษา โหมดสี รายการนัดหมายที่คุณปักหมุด และปรับปรุงการใช้งานเว็บไซต์ โดยคุณสามารถอ่านรายละเอียดได้ที่ '}
                    {isEn && ' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('/privacy')}
                      className="font-semibold text-[#A52B35] dark:text-[#DEC084] hover:underline cursor-pointer"
                    >
                      {isEn ? 'Privacy Policy' : 'นโยบายความเป็นส่วนตัว'}
                    </button>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 justify-end">
                <button
                  type="button"
                  onClick={() => handleAccept('essential')}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-[#DFD0BC]/90 dark:border-[#D4B77A]/28 bg-[#F5EAE4] dark:bg-[#1D2F27] hover:bg-[#E7D5CB] dark:hover:bg-[#243A31] text-xs font-semibold text-[#1F4234] dark:text-[#F7F1E7] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#A52B35] dark:text-[#DEC084]" />
                  <span>{isEn ? 'Essential Only' : 'เฉพาะคุกกี้ที่จำเป็น'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAccept('all')}
                  className="inline-flex items-center justify-center h-9 px-5 rounded-full bg-[#A52B35] hover:bg-[#8A222B] border border-[#D4B77A]/40 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                >
                  {isEn ? 'Accept All' : 'อนุญาตคุกกี้ทั้งหมด'}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
