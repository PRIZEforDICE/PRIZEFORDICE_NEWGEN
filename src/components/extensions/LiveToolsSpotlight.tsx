import { motion } from 'motion/react';
import { Activity, ArrowRight, ArrowUpRight, BarChart3 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface LiveToolsSpotlightProps {
  onNavigate: (path: string) => void;
}

export function LiveToolsSpotlight({ onNavigate }: LiveToolsSpotlightProps) {
  const { isEn } = useLanguage();

  const tools = [
    {
      id: 'dice-chart',
      index: '01',
      title: 'DICE CHART',
      eyebrow: isEn ? 'Music Ranking & Streaming' : 'อันดับเพลงและสถิติสตรีมมิง',
      description: isEn
        ? 'Track DICE song rankings, daily momentum, and streaming highlights across YouTube & Spotify.'
        : 'ติดตามอันดับเพลง ยอดวิว และความเคลื่อนไหวการสตรีมมิงของวง DICE บน YouTube และ Spotify',
      cta: isEn ? 'Open DICE CHART' : 'เปิด DICE CHART',
      href: '/extension/dice-chart',
      icon: BarChart3,
      accentBar: 'bg-[#A52B35] dark:bg-[#DEC084]',
      eyebrowClass: 'text-[#A52B35] dark:text-[#DEC084]',
      iconBg: 'bg-[#A52B35] text-white dark:bg-[#DEC084] dark:text-[#111C17]',
      borderHover: 'hover:border-[#A52B35]/65 dark:hover:border-[#DEC084]/60',
      chartMotif: (
        <svg viewBox="0 0 112 40" aria-hidden="true" className="w-24 sm:w-28 h-10 shrink-0">
          {[
            { x: 2, h: 12, o: 0.3 },
            { x: 18, h: 18, o: 0.45 },
            { x: 34, h: 15, o: 0.38 },
            { x: 50, h: 24, o: 0.62 },
            { x: 66, h: 21, o: 0.55 },
            { x: 82, h: 30, o: 0.78 },
            { x: 98, h: 36, o: 0.95 },
          ].map((b) => (
            <rect
              key={b.x}
              x={b.x}
              y={38 - b.h}
              width="10"
              height={b.h}
              rx="2.5"
              className="fill-[#A52B35] dark:fill-[#DEC084]"
              fillOpacity={b.o}
            />
          ))}
        </svg>
      ),
    },
    {
      id: 'dice-live-count',
      index: '02',
      title: 'DICE LIVE COUNT',
      eyebrow: isEn ? 'Official MV View Counter' : 'ยอดวิว MV ทางการแบบสด',
      description: isEn
        ? 'Real-time official YouTube MV view counts updated every 60 seconds with growth charts.'
        : 'เช็กยอดวิว Music Video อย่างเป็นทางการจาก YouTube อัปเดตทุก 60 วินาที พร้อมกราฟการเติบโต',
      cta: isEn ? 'Open DICE LIVE COUNT' : 'เปิด DICE LIVE COUNT',
      href: '/extension/dice-live-count',
      icon: Activity,
      accentBar: 'bg-[#1F5A45] dark:bg-[#78C7A6]',
      eyebrowClass: 'text-[#1F5A45] dark:text-[#78C7A6]',
      iconBg: 'bg-[#1F5A45] text-white dark:bg-[#78C7A6] dark:text-[#0E1915]',
      borderHover: 'hover:border-[#1F5A45]/65 dark:hover:border-[#78C7A6]/60',
      chartMotif: (
        <svg viewBox="0 0 112 40" aria-hidden="true" className="w-24 sm:w-28 h-10 shrink-0">
          <path
            d="M2 32 C18 30, 28 21, 44 23 C60 25, 70 13, 86 14 C96 15, 102 9, 108 6"
            fill="none"
            className="stroke-[#1F5A45] dark:stroke-[#78C7A6]"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="108" cy="6" r="3.5" className="fill-[#A52B35] dark:fill-[#DEC084]" />
          <line
            x1="0"
            y1="38"
            x2="112"
            y2="38"
            className="stroke-[#D7C8B6] dark:stroke-white/15"
            strokeWidth="1"
          />
        </svg>
      ),
    },
  ];

  return (
    <section
      aria-labelledby="live-tools-spotlight-heading"
      className="py-6 sm:py-10"
    >
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
          <div className="space-y-1">
            <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#A52B35] dark:text-[#DEC084]">
              PRIZE FOR DICE · FEATURED TOOLS
            </p>
            <h2
              id="live-tools-spotlight-heading"
              className="text-xl sm:text-2xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7]"
            >
              {isEn ? 'Track DICE Music Live' : 'ติดตามเพลงและยอดวิวของ DICE'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/extension')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1F4234] dark:text-[#DEC084] hover:text-[#A52B35] dark:hover:text-[#F7F1E7] transition-colors cursor-pointer"
          >
            <span>{isEn ? 'All Extension Tools' : 'ดูเครื่องมือทั้งหมด'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {tools.map((tool, idx) => {
            const Icon = tool.icon;
            return (
              <motion.button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.href)}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.36, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -3 }}
                className={`group relative overflow-hidden text-left rounded-[26px] border border-white/80 dark:border-white/12 bg-white/78 dark:bg-[#13201B]/80 backdrop-blur-xl p-5 sm:p-6 shadow-[0_18px_42px_-22px_rgba(31,66,52,0.18),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_20px_46px_-22px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-200 flex flex-col justify-between gap-4 cursor-pointer ${tool.borderHover}`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-0 inset-x-0 h-[3px] ${tool.accentBar}`}
                />

                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl inline-flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${tool.iconBg}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-[10.5px] font-bold tracking-[0.12em] uppercase truncate ${tool.eyebrowClass}`}>
                        {tool.index} · {tool.eyebrow}
                      </p>
                      <h3 className="text-lg sm:text-2xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7] truncate">
                        {tool.title}
                      </h3>
                    </div>
                  </div>
                  {tool.chartMotif}
                </div>

                <p className="text-xs sm:text-sm text-[#5C4E44] dark:text-[#DFD2BE]/80 leading-relaxed max-w-[54ch]">
                  {tool.description}
                </p>

                <div className={`pt-3 border-t border-[#E6DAC9]/75 dark:border-white/10 flex items-center justify-between text-xs sm:text-sm font-semibold ${tool.eyebrowClass}`}>
                  <span>{tool.cta}</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
