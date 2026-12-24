import { Info, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMemberAuth } from '../context/MemberAuthContext';
import {
  MEMBER_LOGIN_DISABLED_MESSAGE_EN,
  MEMBER_LOGIN_DISABLED_MESSAGE_TH,
} from './MemberLoginPage';

interface MemberPortalModalProps {
  onNavigate?: (path: string) => void;
}

export function MemberPortalModal({ onNavigate }: MemberPortalModalProps = {}) {
  const { isEn } = useLanguage();
  const { isPortalOpen, closePortalModal } = useMemberAuth();

  if (!isPortalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={closePortalModal}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white dark:bg-[#13201B] border border-[#E3D7C7] dark:border-[#263B32] shadow-2xl p-6 sm:p-7 space-y-4 text-center relative"
      >
        <button
          type="button"
          onClick={closePortalModal}
          aria-label={isEn ? 'Close' : 'ปิดหน้าต่าง'}
          className="absolute right-4 top-4 w-8 h-8 rounded-full inline-flex items-center justify-center text-[#6C5E53] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#F5EAE4] dark:bg-[#1D2F27] text-[#A52B35] dark:text-[#DEC084] flex items-center justify-center">
          <Info className="w-6 h-6" />
        </div>

        <h2 className="text-lg font-bold text-[#1E1C28] dark:text-[#F4F3F8]">
          {isEn ? 'Member Sign-In Disabled' : 'ปิดใช้งานระบบเข้าสู่ระบบพี่ไพรซ์'}
        </h2>
        <p className="text-sm leading-relaxed text-[#5D4F45] dark:text-[#C1BCD6]">
          {isEn ? MEMBER_LOGIN_DISABLED_MESSAGE_EN : MEMBER_LOGIN_DISABLED_MESSAGE_TH}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              closePortalModal();
              onNavigate?.('/');
            }}
            className="min-h-[40px] px-5 rounded-full bg-[#A52B35] hover:bg-[#A52B35] text-white text-xs font-semibold cursor-pointer"
          >
            {isEn ? 'Continue Browsing' : 'ใช้งานเว็บไซต์ต่อ'}
          </button>
        </div>
      </div>
    </div>
  );
}
