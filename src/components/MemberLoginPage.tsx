import { ArrowLeft, Info } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export type LoginPageInitialMode = 'signin' | 'signup' | 'forgot';

interface MemberLoginPageProps {
  initialMode?: LoginPageInitialMode;
  onNavigate: (path: string) => void;
}

export const MEMBER_LOGIN_DISABLED_MESSAGE_TH =
  'เพื่อให้ใช้งานได้สะดวกยิ่งขึ้น ทางเราจะปิดใช้งานระบบเข้าสู่ระบบเพื่อให้ทุกคนสามารถเข้าใช้งานได้ทุกส่วนของเว็บไซต์';

export const MEMBER_LOGIN_DISABLED_MESSAGE_EN =
  'For a smoother experience, we have disabled the member sign-in system so everyone can access all parts of the website freely.';

export function MemberLoginPage({ onNavigate }: MemberLoginPageProps) {
  const { isEn } = useLanguage();

  return (
    <section className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl bg-white/80 dark:bg-[#15131E]/85 backdrop-blur-xl border border-[#E6E3EF] dark:border-[#282438] shadow-[0_24px_60px_-24px_rgba(109,74,255,0.22)] p-7 sm:p-10 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EFEAFF] dark:bg-[#241C42] text-[#6D4AFF] dark:text-[#C5B6FF] flex items-center justify-center">
          <Info className="w-7 h-7" />
        </div>

        <div className="space-y-2.5">
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E1C28] dark:text-[#F4F3F8]">
            {isEn ? 'Member Sign-In Disabled' : 'ปิดใช้งานระบบเข้าสู่ระบบพี่ไพรซ์'}
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[#545066] dark:text-[#C1BCD6]">
            {isEn ? MEMBER_LOGIN_DISABLED_MESSAGE_EN : MEMBER_LOGIN_DISABLED_MESSAGE_TH}
          </p>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="min-h-[44px] px-6 rounded-full bg-[#6D4AFF] hover:bg-[#5B3DF5] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isEn ? 'Back to Home' : 'กลับสู่หน้าแรก'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
