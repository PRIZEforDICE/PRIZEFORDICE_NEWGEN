import { motion } from 'motion/react';
import { resolveAppAssetUrl, resolveTrimmedLogoUrl } from '../utils/assetUrl';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';

interface RoadmapPageProps {
  onNavigate?: (path: string) => void;
}

export function RoadmapPage(props: RoadmapPageProps) {
  const pageContent = usePageContent('roadmap', {
    eyebrow: 'DICE ROADMAP',
    heading: 'มาส่องแผนเดินทางของน้องไดซ์ (DICE Roadmap) กันค้าบ',
    subtitle: 'น้องเว็บไพรซ์รวมภาพรวมโปรเจกต์และก้าวสำคัญของน้องไดซ์มาให้พี่ไพรซ์เช็กกันแบบชัด ๆ เลยค้าบ',
  });
  if (pageContent.isHidden) return null;

  return (
    <section className="pt-20 sm:pt-28 pb-12 sm:pb-16">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 space-y-5 sm:space-y-6">
        <div className="space-y-1.5">
          <p className="text-[11px] sm:text-xs font-semibold tracking-wider uppercase text-[#6D4AFF] dark:text-[#B9A7FF]">
            {pageContent.eyebrow}
          </p>
          <h1 className="text-xl sm:text-3xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
            {pageContent.heading}
          </h1>
          {pageContent.subtitle && (
            <p className="text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.7] max-w-[65ch]">{pageContent.subtitle}</p>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden rounded-2xl sm:rounded-3xl border border-white/75 dark:border-white/12 bg-white/72 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 shadow-[0_24px_60px_-20px_rgba(109,74,255,0.24),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)]"
        >
          <img
            src={resolveTrimmedLogoUrl('/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png', 800)}
            alt="PRIZE FOR DICE — DICE Roadmap"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            onError={(e) => {
              const el = e.currentTarget;
              const direct = resolveAppAssetUrl('/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png');
              if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                el.dataset.fb = '1';
                el.src = direct;
              }
            }}
            className="w-full max-w-xs sm:max-w-sm mx-auto h-auto block object-contain px-8 py-12 sm:py-16 dark:invert"
          />
        </motion.div>

        <PageCustomBlocks pageKey="roadmap" onNavigate={props.onNavigate} />
      </div>
    </section>
  );
}
