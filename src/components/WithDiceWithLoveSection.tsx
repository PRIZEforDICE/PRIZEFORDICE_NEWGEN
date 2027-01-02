import { ArrowUpRight, Calendar, Lock, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  formatTwoDigits,
  getWithDiceCampaignCountdown,
  getWithDiceCampaignStatus,
} from '../utils/withDiceCampaign';

interface WithDiceWithLoveSectionProps {
  variant?: 'desktop' | 'mobile';
}

interface UnlockedCampaignData {
  unlocked: true;
  revealAt: string;
  serverNow: number;
  eyebrow: string;
  title: string;
  hashtag: string;
  descriptionTh: string;
  descriptionEn: string;
  period: string;
  statusTh: string;
  statusEn: string;
  posterUrl: string;
}

interface LockedCampaignData {
  unlocked: false;
  revealAt: string;
  serverNow: number;
}

type CampaignApiPayload = UnlockedCampaignData | LockedCampaignData;

function useServerSyncedCampaign() {
  const [payload, setPayload] = useState<UnlockedCampaignData | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const fetchingRef = useRef(false);

  const fetchCampaign = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      const res = await fetch('/backend/campaigns/with-dice-with-love', {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as CampaignApiPayload;
      if (typeof data.serverNow === 'number' && Number.isFinite(data.serverNow)) {
        setClockOffsetMs(data.serverNow - Date.now());
      }
      if (data.unlocked === true && data.posterUrl) {
        setPayload(data);
      }
    } catch {
      // Retry cleanly on next countdown tick
    } finally {
      fetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    void fetchCampaign();
  }, [fetchCampaign]);

  useEffect(() => {
    if (payload) return;
    let timer: number | null = null;
    let revealJitterTimer: number | null = null;
    let triggeredRevealFetch = false;

    const tick = () => {
      const adjustedNow = Date.now() + clockOffsetMs;
      setNowMs(adjustedNow);
      if (getWithDiceCampaignCountdown(adjustedNow).unlocked && !triggeredRevealFetch) {
        triggeredRevealFetch = true;
        const jitterMs = Math.floor(Math.random() * 2500);
        revealJitterTimer = window.setTimeout(() => {
          triggeredRevealFetch = false;
          void fetchCampaign();
        }, jitterMs);
      }
    };

    const start = () => {
      if (timer !== null || document.visibilityState === 'hidden') return;
      timer = window.setInterval(tick, 1000);
    };

    const stop = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
        start();
      } else {
        stop();
      }
    };

    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      if (revealJitterTimer !== null) window.clearTimeout(revealJitterTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [payload, clockOffsetMs, fetchCampaign]);

  const countdown = payload
    ? { unlocked: true, totalMs: 0, hours: 0, minutes: 0, seconds: 0 }
    : getWithDiceCampaignCountdown(nowMs);
  const liveNowMs = payload ? Date.now() + clockOffsetMs : nowMs;
  const campaignStatus = getWithDiceCampaignStatus(liveNowMs);

  return { payload, countdown, campaignStatus };
}

/**
 * Homepage showcase for the #WithDICEWithLove campaign.
 * Poster and campaign details are withheld by the server until 2026-12-28 22:00:00 ICT (+07:00).
 * Links to /HNY2027/ once unlocked by the server.
 */
export function WithDiceWithLoveSection({
  variant = 'desktop',
}: WithDiceWithLoveSectionProps) {
  const { isEn } = useLanguage();
  const { payload, countdown, campaignStatus } = useServerSyncedCampaign();

  const hh = formatTwoDigits(countdown.hours);
  const mm = formatTwoDigits(countdown.minutes);
  const ss = formatTwoDigits(countdown.seconds);

  if (variant === 'mobile') {
    if (!payload) {
      return (
        <section
          id="with-dice-with-love"
          aria-label="WithDICEWithLove Campaign Teaser"
          className="px-4"
        >
          <div className="relative overflow-hidden rounded-[22px] border border-[#C5B6FF]/28 bg-gradient-to-br from-[#081226] via-[#0E1E3D] to-[#0B152C] p-4 shadow-[0_18px_38px_-18px_rgba(6,12,26,0.72)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-[#F19BB9]/16 blur-2xl"
            />
            <div className="relative z-10 flex items-center gap-3.5">
              <div
                aria-hidden="true"
                className="shrink-0 w-[82px] aspect-[4/5] rounded-xl border border-[#C5B6FF]/30 bg-gradient-to-b from-[#102246] to-[#081226] flex flex-col items-center justify-center gap-1.5 text-[#C5B6FF] shadow-inner"
              >
                <Lock className="w-5 h-5 opacity-90" />
                <span className="text-[9px] font-bold tracking-[0.14em] uppercase opacity-75">
                  22:00
                </span>
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.18em] uppercase text-[#C5B6FF]">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  <span>COUNTDOWN 2027</span>
                </p>
                <h2 className="text-[18px] font-bold tracking-tight text-[#FBF4E6] leading-tight">
                  #WithDICEWithLove
                </h2>
                <p className="text-[11.5px] text-[#DCE3F2]/88 leading-relaxed">
                  {isEn
                    ? 'Poster & details unlock tonight at 22:00 ICT.'
                    : 'เปิดเผยโปสเตอร์และรายละเอียดคืนนี้ เวลา 22:00 น.'}
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-3 pt-2.5 border-t border-white/12 flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-[#9FB0CE]">
                {isEn ? 'Reveals in' : 'นับถอยหลังอีก'}
              </span>
              <span className="font-bold tracking-[0.12em] text-[#C5B6FF] tabular-nums">
                {hh}:{mm}:{ss}
              </span>
            </div>
          </div>
        </section>
      );
    }

    return (
      <section
        id="with-dice-with-love"
        aria-label={`WithDICEWithLove — ${payload.title}`}
        className="px-4"
      >
        <a
          href="/HNY2027/"
          className="group block relative overflow-hidden rounded-[22px] border border-[#C5B6FF]/28 hover:border-[#C5B6FF]/55 active:scale-[0.99] transition-all bg-gradient-to-br from-[#081226] via-[#0E1E3D] to-[#0B152C] p-3.5 shadow-[0_18px_38px_-18px_rgba(6,12,26,0.72)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B6FF]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-[#F19BB9]/18 blur-2xl"
          />

          <div className="relative z-10 flex items-center gap-3.5">
            <div className="shrink-0 w-[92px] aspect-[4/5] rounded-xl overflow-hidden border border-[#C5B6FF]/30 shadow-[0_8px_20px_-8px_rgba(0,0,0,0.65)] bg-[#081226]">
              <img
                src={payload.posterUrl}
                alt={`With DICE, With LOVE — ${payload.title}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-1.5">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#C5B6FF]">
                COUNTDOWN 2027
              </p>
              <div className="space-y-0.5">
                <h2 className="text-[18px] font-bold tracking-tight text-[#FBF4E6] leading-tight">
                  {payload.title}
                </h2>
                <p className="text-[11.5px] font-semibold text-[#F4B6CC]">
                  {payload.hashtag}
                </p>
              </div>
              <p className="text-[11.5px] text-[#DCE3F2]/88 leading-relaxed">
                {isEn ? payload.descriptionEn : payload.descriptionTh}
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-3 pt-2.5 border-t border-white/12 flex items-center justify-between gap-2 text-[10.5px]">
            <span className="font-semibold tracking-[0.06em] text-[#FBF4E6]/90 tabular-nums">
              {payload.period}
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-[#C5B6FF] whitespace-nowrap">
              <span>
                {campaignStatus.phase === 'open'
                  ? isEn
                    ? 'Open Now · Join'
                    : 'กำลังเปิดให้ร่วมกิจกรรม'
                  : isEn
                    ? campaignStatus.statusEn
                    : campaignStatus.statusTh}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </span>
          </div>
        </a>
      </section>
    );
  }

  // Desktop locked teaser state before server clock reaches 2026-12-28 22:00 ICT
  if (!payload) {
    return (
      <section
        id="with-dice-with-love"
        aria-labelledby="with-dice-with-love-heading"
        className="py-7 sm:py-12"
      >
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6">
          <motion.div
            initial={false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-[28px] border border-[#C5B6FF]/30 bg-gradient-to-br from-[#071022] via-[#0C1B38] to-[#0A162D] p-6 sm:p-8 lg:p-10 shadow-[0_28px_70px_-30px_rgba(6,12,26,0.72)]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-8 right-8 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#C5B6FF]/75 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-20 w-80 h-80 rounded-full bg-[#C5B6FF]/12 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-[12%] -bottom-24 w-96 h-72 rounded-full bg-[#F19BB9]/12 blur-3xl"
            />

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr] gap-6 sm:gap-9 lg:gap-12 items-center">
              <div className="mx-auto md:mx-0 w-full max-w-[220px] sm:max-w-[240px] lg:max-w-[260px]">
                <div className="relative aspect-[4/5] rounded-2xl overflow-hidden border border-[#C5B6FF]/30 bg-gradient-to-b from-[#11244A] via-[#0B1936] to-[#071022] shadow-[0_22px_50px_-18px_rgba(0,0,0,0.78)] flex flex-col items-center justify-center gap-3 text-center p-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-30"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle at 50% 42%, rgba(233,201,131,0.36) 0%, transparent 62%)',
                    }}
                  />
                  <div className="relative w-14 h-14 rounded-2xl border border-[#C5B6FF]/40 bg-[#0A1730]/80 flex items-center justify-center text-[#C5B6FF] shadow-lg">
                    <Lock className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="relative space-y-1">
                    <p className="text-[10.5px] font-bold tracking-[0.2em] uppercase text-[#C5B6FF]">
                      {isEn ? 'LOCKED POSTER' : 'รอเวลาเปิดเผย'}
                    </p>
                    <p className="text-xs font-medium text-[#CFD9EC]/85 tabular-nums">
                      28 DEC 2026 · 22:00 ICT
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center space-y-5 sm:space-y-6 text-center md:text-left">
                <div className="space-y-2.5 sm:space-y-3">
                  <p className="inline-flex items-center justify-center md:justify-start gap-2 text-[11px] sm:text-xs font-bold tracking-[0.22em] uppercase text-[#C5B6FF]">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>COUNTDOWN 2027 · SPECIAL CAMPAIGN</span>
                  </p>
                  <h2
                    id="with-dice-with-love-heading"
                    className="text-3xl sm:text-5xl font-bold tracking-tight text-[#FBF4E6] leading-[1.08]"
                  >
                    #WithDICEWithLove
                  </h2>
                  <p className="text-sm sm:text-lg text-[#DCE5F4]/90 leading-relaxed max-w-xl mx-auto md:mx-0">
                    {isEn
                      ? 'The campaign poster and full details will be revealed tonight at 22:00 ICT.'
                      : 'เตรียมพบกับโปสเตอร์และรายละเอียดแคมเปญพิเศษพร้อมกันคืนนี้ เวลา 22:00 น.'}
                  </p>
                </div>

                <div className="pt-5 border-t border-white/14 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-8 max-w-xl mx-auto md:mx-0 w-full">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#9FB0CE]">
                      {isEn ? 'REVEALING IN' : 'เปิดเผยรายละเอียดในอีก'}
                    </p>
                    <p className="text-xs font-medium text-[#CFD9EC]/85">
                      {isEn ? 'Tonight at 22:00 (Thailand time)' : 'คืนนี้ เวลา 22:00 น. (เวลาประเทศไทย)'}
                    </p>
                  </div>

                  <div
                    role="timer"
                    aria-live="off"
                    className="inline-flex items-center justify-center gap-2 sm:gap-3"
                  >
                    {[
                      { val: hh, label: isEn ? 'HRS' : 'ชม.' },
                      { val: mm, label: isEn ? 'MIN' : 'นาที' },
                      { val: ss, label: isEn ? 'SEC' : 'วิ' },
                    ].map((unit, idx) => (
                      <div key={unit.label} className="flex items-center gap-2 sm:gap-3">
                        <div className="min-w-[54px] sm:min-w-[62px] rounded-xl border border-[#C5B6FF]/30 bg-white/[0.06] px-2.5 py-2 text-center">
                          <p className="text-xl sm:text-2xl font-bold tracking-wider text-[#FBF4E6] tabular-nums leading-none">
                            {unit.val}
                          </p>
                          <p className="mt-1 text-[9.5px] font-semibold tracking-[0.12em] text-[#C5B6FF]">
                            {unit.label}
                          </p>
                        </div>
                        {idx < 2 && (
                          <span className="text-lg font-bold text-[#C5B6FF]/70 -mt-3" aria-hidden="true">
                            :
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    );
  }

  // Desktop unlocked full showcase state served authoritatively after 2026-12-28 22:00 ICT
  return (
    <section
      id="with-dice-with-love"
      aria-labelledby="with-dice-with-love-heading"
      className="py-7 sm:py-12"
    >
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6">
        <motion.a
          href="/HNY2027/"
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="group block relative overflow-hidden rounded-[28px] border border-[#C5B6FF]/30 hover:border-[#C5B6FF]/60 transition-colors bg-gradient-to-br from-[#071022] via-[#0C1B38] to-[#0A162D] p-5 sm:p-8 lg:p-10 shadow-[0_28px_70px_-30px_rgba(6,12,26,0.72)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5B6FF]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-8 right-8 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#C5B6FF]/75 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-20 w-80 h-80 rounded-full bg-[#C5B6FF]/12 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[12%] -bottom-24 w-96 h-72 rounded-full bg-[#F19BB9]/14 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-[280px_1fr] lg:grid-cols-[330px_1fr] gap-6 sm:gap-9 lg:gap-12 items-center">
            <div className="mx-auto md:mx-0 w-full max-w-[280px] sm:max-w-[300px] lg:max-w-[330px]">
              <div className="aspect-[4/5] rounded-2xl overflow-hidden border border-[#C5B6FF]/35 bg-[#071022] shadow-[0_22px_50px_-18px_rgba(0,0,0,0.78)]">
                <img
                  src={payload.posterUrl}
                  alt={`With DICE, With LOVE — ${payload.title} (${payload.period})`}
                  loading="eager"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.025]"
                />
              </div>
            </div>

            <div className="flex flex-col justify-center space-y-5 sm:space-y-6 text-center md:text-left">
              <div className="space-y-2.5 sm:space-y-3">
                <p className="inline-flex items-center justify-center md:justify-start gap-2 text-[11px] sm:text-xs font-bold tracking-[0.22em] uppercase text-[#C5B6FF]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{payload.eyebrow}</span>
                </p>

                <h2
                  id="with-dice-with-love-heading"
                  className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-[#FBF4E6] leading-[1.06]"
                >
                  {payload.title}
                </h2>

                <p className="text-base sm:text-xl font-semibold tracking-wide text-[#F4B6CC]">
                  {payload.hashtag}
                </p>
              </div>

              <p className="text-sm sm:text-lg text-[#E2E8F5]/92 leading-relaxed max-w-xl mx-auto md:mx-0">
                {isEn ? payload.descriptionEn : payload.descriptionTh}
              </p>

              <div className="pt-5 border-t border-white/14 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 max-w-xl mx-auto md:mx-0 w-full">
                <div className="flex items-center justify-center md:justify-start gap-2.5 text-left">
                  <Calendar className="w-4 h-4 text-[#C5B6FF] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#9FB0CE]">
                      {isEn ? 'CAMPAIGN PERIOD' : 'ระยะเวลาแคมเปญ'}
                    </p>
                    <p className="text-sm sm:text-[15px] font-semibold tracking-[0.06em] text-[#FBF4E6] tabular-nums">
                      {payload.period}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-center sm:justify-end gap-4 sm:border-l sm:border-white/14 sm:pl-6">
                  <div className="text-center sm:text-right">
                    <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#9FB0CE]">
                      {isEn ? 'STATUS' : 'สถานะ'}
                    </p>
                    <p className="text-sm sm:text-[15px] font-bold text-[#C5B6FF] whitespace-nowrap">
                      {isEn ? campaignStatus.statusEn : campaignStatus.statusTh}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#C5B6FF] group-hover:bg-[#F3D89A] text-[#081226] px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap shadow-[0_10px_24px_-10px_rgba(233,201,131,0.75)] transition-colors">
                    <span>{isEn ? 'Join Campaign' : 'ร่วมแคมเปญ'}</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.a>
      </div>
    </section>
  );
}
