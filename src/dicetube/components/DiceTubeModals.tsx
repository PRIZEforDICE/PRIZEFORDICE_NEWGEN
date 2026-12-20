import { AlertTriangle, Bell, FileText, Share, Smartphone, X } from 'lucide-react';
import { isInAppBrowser } from '../constants';
import type { DiceTubeCopy } from '../i18n';
import type { DiceTubeVideo } from '../types';

export function InstallAppModal({
  open,
  copy,
  onClose,
}: {
  open: boolean;
  copy: DiceTubeCopy;
  onClose: () => void;
}) {
  if (!open) return null;
  const inApp = isInAppBrowser();
  const isIOS =
    typeof navigator !== 'undefined' &&
    /iphone|ipad|ipod/i.test(navigator.userAgent || '');

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#0e0b16]/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-[#faf8ff] dark:bg-[#161124] border border-purple-200/70 dark:border-white/12 p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-purple-600/15 text-purple-600 dark:text-purple-300 inline-flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </span>
            <h2 className="text-base font-extrabold text-[#1e1535] dark:text-purple-50">
              {copy.installTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.installClose}
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-purple-600 hover:bg-purple-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {inApp && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-amber-500/12 border border-amber-500/30 p-3 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>{copy.inAppWarning}</p>
          </div>
        )}

        <ol className="space-y-3 text-xs sm:text-sm text-[#2c1f4a] dark:text-purple-100 leading-relaxed">
          <li className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold inline-flex items-center justify-center shrink-0">
              1
            </span>
            <span className="inline-flex items-center gap-1.5 flex-wrap">
              {isIOS ? copy.iosStep1 : copy.androidStep1}
              {isIOS && <Share className="w-3.5 h-3.5 text-purple-600" />}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold inline-flex items-center justify-center shrink-0">
              2
            </span>
            <span>{isIOS ? copy.iosStep2 : copy.androidStep2}</span>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer transition-colors"
        >
          {copy.installClose}
        </button>
      </div>
    </div>
  );
}

export function NewVideosToast({
  count,
  latestVideo,
  copy,
  onWatchNow,
  onDismiss,
}: {
  count: number;
  latestVideo?: DiceTubeVideo;
  copy: DiceTubeCopy;
  onWatchNow: () => void;
  onDismiss: () => void;
}) {
  if (count <= 0) return null;
  return (
    <div
      role="status"
      className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl bg-white/95 dark:bg-[#161124]/95 backdrop-blur-xl border border-purple-300/70 dark:border-purple-400/30 shadow-[0_20px_50px_-16px_rgba(109,40,217,0.45)] p-4 flex items-start gap-3"
    >
      <span className="w-9 h-9 rounded-xl bg-[#FF0033]/15 text-[#FF0033] inline-flex items-center justify-center shrink-0">
        <Bell className="w-4.5 h-4.5" />
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-xs font-bold text-[#1e1535] dark:text-purple-50">
          {copy.newVideosToast} (+{count})
        </p>
        {latestVideo && (
          <p className="text-[11px] text-purple-800/80 dark:text-purple-200/80 line-clamp-1">
            {latestVideo.title}
          </p>
        )}
        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={onWatchNow}
            className="px-3 py-1 rounded-full bg-[#FF0033] text-white text-[11px] font-bold cursor-pointer"
          >
            {copy.watchNow}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="px-2 py-1 text-[11px] font-medium text-purple-700/80 dark:text-purple-300/70 hover:underline cursor-pointer"
          >
            {copy.installClose}
          </button>
        </div>
      </div>
    </div>
  );
}

export function DiceTubeTermsView({ copy }: { copy: DiceTubeCopy }) {
  return (
    <article className="max-w-3xl mx-auto rounded-3xl bg-white/60 dark:bg-[#141020]/70 backdrop-blur-md border border-purple-200/55 dark:border-white/10 p-6 sm:p-8 space-y-5">
      <div className="inline-flex items-center gap-2.5 text-purple-700 dark:text-purple-300">
        <FileText className="w-5 h-5" />
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#1e1535] dark:text-purple-50">
          {copy.terms} — DICETUBE
        </h1>
      </div>
      <div className="space-y-4 text-sm leading-relaxed text-[#2c1f4a] dark:text-purple-100/90">
        <p>
          <strong>DICETUBE</strong> (<code>https://prizefordice.com/dicetube</code>)
          เป็นเว็บแอปแฟนคลับที่ไม่แสวงหาผลกำไร จัดทำขึ้นเพื่อรวบรวมและจัดหมวดหมู่วิดีโอสาธารณะของวง{' '}
          <strong>DICE</strong> จากช่อง YouTube อย่างเป็นทางการ (<code>@dice.sonray</code> และ{' '}
          <code>@tadalabels</code>)
        </p>
        <p>
          1. <strong>สิทธิ์ในเนื้อหา:</strong> วิดีโอ ภาพปก และเสียงทั้งหมดเป็นลิขสิทธิ์ของ SONRAY MUSIC,
          TADA LABELS และ YouTube การรับชมดำเนินการผ่านระบบฝังตัว (YouTube Embed) โดยตรงโดยไม่มีการดาวน์โหลดหรือจัดเก็บไฟล์วิดีโอไว้บนเซิร์ฟเวอร์นี้
        </p>
        <p>
          2. <strong>ความเป็นส่วนตัวและข้อมูลผู้ใช้:</strong> เว็บไซต์นี้{' '}
          <strong>ไม่มีระบบเข้าสู่ระบบ ไม่เก็บข้อมูลส่วนบุคคล และไม่ใช้ฐานข้อมูลบัญชีผู้ใช้</strong>{' '}
          ค่าต่าง ๆ เช่น ภาษา ธีมสี ประวัติการรับชม ดูภายหลัง และวิดีโอที่ถูกใจ จะถูกบันทึกไว้ใน{' '}
          <code>localStorage</code> บนเบราว์เซอร์ของคุณเท่านั้น
        </p>
        <p>
          3. <strong>การเชื่อมต่อ YouTube API:</strong> ข้อมูลรายการวิดีโอและสถิติสาธารณะถูกดึงมาแสดงผลเพื่ออำนวยความสะดวกให้แฟนคลับ
          หากผู้ใช้งานลบข้อมูลเบราว์เซอร์ ประวัติส่วนตัวบนเครื่องนี้จะถูกล้างทันที
        </p>
      </div>
    </article>
  );
}
