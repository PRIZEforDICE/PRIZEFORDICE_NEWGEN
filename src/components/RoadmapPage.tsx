import { AnimatePresence, motion } from 'motion/react';
import { Maximize2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { resolveAppAssetUrl } from '../utils/assetUrl';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';

interface RoadmapPageProps {
  onNavigate?: (path: string) => void;
}

const ROADMAP_IMAGE_PATH = '/assets/aistudio/841465229_1427363702826066_5349752809897265780_n_c21460b4.jpg';

const ROADMAP_MILESTONES: Array<{ period: string; items: string[] }> = [
  {
    period: 'NOVEMBER 2026',
    items: [
      'รายการสดที่ DICE จะชวนแขกรับเชิญ มาร้องเพลงรักและอกหักไปด้วยกัน',
      'DICE FANCON THE DICECOVERY IN TAIPEI',
    ],
  },
  {
    period: 'FEBRUARY 2027',
    items: [
      'DICE THE 2ND ALBUM',
      'DICERED MEXICO & BRAZIL FANCON',
    ],
  },
  {
    period: 'MARCH 2027',
    items: [
      'DICE THE 2ND CONCERT AT UNION HALL, UNION MALL',
      'LEAYDODEE X SONRAY IN USA',
    ],
  },
  {
    period: 'AUGUST 2027',
    items: [
      'MIRACLE X SONRAY LIVE IN VIENTIANE, LAOS BY L.I.T POP MUSIC FESTIVAL',
      'SONRAY CONCERT AT QUEEN SIRIKIT NATIONAL CONVENTION CENTER',
    ],
  },
  {
    period: '2027',
    items: [
      'DICEBLUE THE 1ST ALBUM',
      'DICERED THE 1ST ALBUM',
    ],
  },
];

export function RoadmapPage(props: RoadmapPageProps) {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const pageContent = usePageContent('roadmap', {
    eyebrow: 'DICE ROADMAP',
    heading: 'เส้นทางการเดินทางของวง DICE',
    subtitle: 'รวมก้าวสำคัญ โปรเจกต์ คอนเสิร์ต และอัลบั้มบนเส้นทางการเดินทางของวง DICE จาก SONRAY MUSIC',
  });

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLightboxOpen]);

  if (pageContent.isHidden) return null;

  const roadmapImgSrc = resolveAppAssetUrl(ROADMAP_IMAGE_PATH);

  return (
    <section className="pt-20 sm:pt-28 pb-12 sm:pb-16">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-8">
        <div className="space-y-2">
          <p className="text-[11px] sm:text-xs font-semibold tracking-wider uppercase text-[#6D4AFF] dark:text-[#B9A7FF]">
            {pageContent.eyebrow}
          </p>
          <h1 className="text-xl sm:text-3xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
            {pageContent.heading}
          </h1>
          {pageContent.subtitle && (
            <p className="text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.7] max-w-[65ch]">
              {pageContent.subtitle}
            </p>
          )}
        </div>

        {/* Official DICE 2027 Roadmap Poster */}
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="group relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/75 dark:border-white/12 bg-[#120F1B] shadow-[0_24px_60px_-20px_rgba(109,74,255,0.28),inset_0_1px_0_rgba(255,255,255,0.3)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.1)]"
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            aria-label="ขยายดูภาพ DICE Roadmap 2027"
            className="block w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D4AFF]"
          >
            <img
              src={roadmapImgSrc}
              alt="DICE 2027 Roadmap — เส้นทางการเดินทางของวง DICE"
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="w-full h-auto block object-contain"
            />
          </button>

          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 inline-flex items-center gap-1.5 rounded-full bg-black/55 hover:bg-black/75 text-white text-xs font-medium px-3.5 py-2 backdrop-blur-md border border-white/20 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>ขยายดูภาพเต็ม</span>
          </button>
        </motion.div>

        {/* Readable Timeline Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl sm:rounded-3xl border border-white/75 dark:border-white/12 bg-white/72 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 p-5 sm:p-7 shadow-[0_20px_50px_-24px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_20px_50px_-24px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)]"
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8]">
              สรุปกำหนดการ DICE 2027
            </h2>
            <span className="text-[11px] font-semibold tracking-wider uppercase text-[#6D4AFF] dark:text-[#B9A7FF]">
              SONRAY MUSIC
            </span>
          </div>

          <ol className="relative border-l border-[#6D4AFF]/25 dark:border-[#B9A7FF]/25 pl-5 sm:pl-6 space-y-5">
            {ROADMAP_MILESTONES.map((milestone) => (
              <li key={milestone.period} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[25px] sm:-left-[29px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#6D4AFF] dark:bg-[#B9A7FF] ring-4 ring-white/90 dark:ring-[#15131E]"
                />
                <p className="text-xs font-bold tracking-[0.12em] uppercase text-[#6D4AFF] dark:text-[#B9A7FF]">
                  {milestone.period}
                </p>
                <ul className="mt-1.5 space-y-1">
                  {milestone.items.map((item) => (
                    <li
                      key={item}
                      className="text-sm text-[#2E2A3D] dark:text-[#E5E2F0] leading-relaxed"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </motion.div>

        <PageCustomBlocks pageKey="roadmap" onNavigate={props.onNavigate} />
      </div>

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {isLightboxOpen && (
          <motion.div
            key="roadmap-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsLightboxOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label="ภาพขยาย DICE Roadmap 2027"
          >
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              aria-label="ปิดหน้าต่างขยายภาพ"
              className="fixed top-4 right-4 z-10 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-md transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.img
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              src={roadmapImgSrc}
              alt="DICE 2027 Roadmap — เส้นทางการเดินทางของวง DICE"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92vh] max-w-[96vw] w-auto h-auto rounded-xl sm:rounded-2xl shadow-2xl object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
