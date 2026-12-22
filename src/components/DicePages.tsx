import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  Dices,
  ExternalLink,
  Flame,
  GraduationCap,
  Hash,
  Headphones,
  Image as ImageIcon,
  Mail,
  Search,
  Snowflake,
  User,
  Users,
  X,
  Youtube,
  ZoomIn,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useTouchBlockPreview } from '../hooks/useTouchBlockPreview';
import {
  OFFICIAL_DICE_STREAMING_LINKS,
  OFFICIAL_DICE_YOUTUBE_CHANNELS,
  OFFICIAL_SONRAY_EMAILS,
} from '../data/artists';
import {
  ALL_MEMBER_HASHTAGS,
  ArtistMember,
  DiceCategoryBlock,
  MEMBER_HASHTAGS,
  OFFICIAL_DICE_TAGS,
} from '../types/cms';
import { DiceInformationTimeline } from './DiceInformationTimeline';
import { DiceMark, DicePrismStrip } from './DiceMark';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';
import { SmartMedia } from './SmartMedia';
import { getAdaptiveLogoClass, resolveAppAssetUrl, resolveOptimizedImageUrl, resolveTrimmedLogoUrl } from '../utils/assetUrl';

export type DiceSubPage = 'hub' | 'members' | 'about' | 'information';

interface DicePagesProps {
  subPage: DiceSubPage;
  diceBlocks: DiceCategoryBlock[];
  members: ArtistMember[];
  facts: { label: string; value: string }[];
  socialLinks: { label: string; handle: string; url: string }[];
  artistLogo: string;
  onNavigate: (path: string) => void;
}

interface LightboxMedia {
  src: string;
  title: string;
  caption?: string;
}

const DICE_ICON_MAP = {
  members: Users,
  about: Dices,
  information: BookOpen,
  gallery: ImageIcon,
} as const;

function getBrandLogoPlates(isEn: boolean) {
  return [
    {
      id: 'plate-brand',
      src: '/assets/aistudio/DICE_26f69836.png',
      title: 'DICE Brand Mark',
      caption: isEn
        ? 'New logo by -iSM Branded Entertainment Agency with upward slant strokes on the letters I and E.'
        : 'โลโก้ใหม่จาก -iSM Branded Entertainment Agency พร้อมแรงส่งเฉียงขึ้นบริเวณ I และ E',
    },
    {
      id: 'plate-concept',
      src: '/assets/aistudio/DICENEW_3bd5ae27.png',
      title: 'DICE New Logo Concept',
      caption: isEn
        ? 'New brand identity evolved from a 3D cube into a symmetrical Grid System typography.'
        : 'แนวคิดการออกแบบโลโก้ใหม่จากรูปทรงลูกเต๋า 3 มิติสู่ Grid System แบบสมมาตร',
    },
    {
      id: 'plate-grid',
      src: '/assets/aistudio/DICEPART_12855f4f.png',
      title: 'Structure Grid & Hidden Figure',
      caption: isEn
        ? 'Unfolded 3D cube pattern and a hidden dice silhouette crafted within the negative space of the letter C.'
        : 'การคลี่ Pattern ของลูกเต๋า 3 มิติ และกิมมิกรูปทรงลูกเต๋าที่ซ่อนอยู่ในพื้นที่ว่างของตัว C',
    },
  ];
}

function getShadeConcepts(isEn: boolean) {
  return [
    {
      id: 'diceblue',
      title: 'DICEBLUE — The Calm Shades of DICE',
      subtitle: isEn ? 'Blue Flame Concept' : 'Blue Flame Concept · เปลวไฟสีน้ำเงิน',
      icon: Snowflake,
      accentClass: 'text-blue-600 dark:text-blue-400',
      description: isEn
        ? 'DICEBLUE — THE CALM SHADES OF DICE draws inspiration from the "Blue Flame," the hottest part of a flame that projects intense heat beneath a calm, intriguing composure. Through typographic distortion, organic flame lines are sculpted into a clean Grid System — creating a sharp, powerful "DICEBLUE" wordmark that still carries the fluid grace of burning blue fire.'
        : 'DICEBLUE THE CALM SHADES OF DICE แนวคิดในการออกแบบเริ่มต้นจากการบอกเล่าถึงตัวตนว่าเปรียบเสมือนกับ “เปลวไฟสีน้ำเงิน” หรือ “BLUE FLAME” ซึ่งถือเป็นส่วนของเปลวไฟที่อุณหภูมิสูงร้อนแรง แต่กลับแฝงด้วยความนิ่งน่าค้นหา จึงเป็นที่มาของ CORE IDEA ในโลโก้นี้ โดยนำรูปทรงของเปลวไฟมาผ่านกระบวนการ DISTORTION เปลี่ยนเส้นสายที่อ่อนไหวให้กลายเป็นโครงสร้าง GRID SYSTEM สำหรับขึ้น TYPO จนเกิดเป็นโลโก้ “DICEBLUE” ที่คมชัดทรงพลัง แต่ยังแอบซ่อนความพลิ้วไหวเหมือนกับเปลวไฟที่ร้อนแรง',
      images: [
        {
          id: 'db-1',
          src: '/assets/aistudio/DICEBLUE_fa3c7675.png',
          title: 'DICEBLUE Typographic Mark',
          caption: isEn ? 'DICEBLUE wordmark in deep blue tone' : 'โลโก้ DICEBLUE ในโทนสีน้ำเงิน',
        },
        {
          id: 'db-2',
          src: '/assets/aistudio/DICEBLUEIDEA_5629cd9e.png',
          title: 'DICEBLUE Idea Logo',
          caption: isEn ? 'Blue Flame & Calm Shades concept sheet' : 'แนวคิด Blue Flame & Calm Shades',
        },
        {
          id: 'db-3',
          src: '/assets/aistudio/DICEBLUEPART_bae39155.png',
          title: 'Blue Flame Grid Distortion',
          caption: isEn
            ? 'Grid system distorted from the heat waves of a blue flame'
            : 'โครงสร้าง Grid System ที่แปรรูปจากคลื่นความร้อนของเปลวไฟสีน้ำเงิน',
        },
      ],
    },
    {
      id: 'dicered',
      title: 'DICERED — The Energetic Shades of DICE',
      subtitle: isEn ? 'Heartbeat Pulse Concept' : 'Heartbeat Pulse Concept · เส้นชีพจร',
      icon: Flame,
      accentClass: 'text-rose-600 dark:text-rose-400',
      description: isEn
        ? 'DICERED — THE ENERGETIC SHADES OF DICE embodies the "Heartbeat Pulse," capturing a racing pulse fueled by boundless adrenaline. Built by distorting an ECG pulse monitor grid into dynamic angled strokes, the resulting "DICERED" typography feels sleek, kinetic, and relentless — like a heartbeat surging forward without stopping.'
        : 'DICERED THE ENERGETIC SHADES OF DICE แนวคิดในการออกแบบเริ่มต้นจากการบอกเล่าถึงตัวตนว่าเปรียบเสมือนกับ “HEARTBEAT PULSE” หรือ “เส้นชีพจร” ซึ่งสะท้อนจังหวะหัวใจที่พุ่งพล่านจากพลังงาน ADRENALINE ที่สูบฉีดอย่างไร้ขีดจำกัด จึงเป็นที่มาของ CORE IDEA ในโลโก้นี้ ในส่วนของการดีไซน์จึงได้หยิบตารางมอนิเตอร์วัดชีพจรมาผ่านกระบวนการ DISTORTION ปรับองศาเส้นสายเพื่อให้คล้ายไดนามิกการเคลื่อนไหวของชีพจรให้กลายเป็น GRID SYSTEM สำหรับขึ้น TYPO จนเกิดเป็นโลโก้ “DICERED” ที่ดูโฉบเฉี่ยวพุ่งทะยาน เหมือนกับหัวใจที่เต้นพุ่งพล่านไม่หยุดนิ่ง',
      images: [
        {
          id: 'dr-1',
          src: '/assets/aistudio/DICERED_41e8cdc1.png',
          title: 'DICERED Typographic Mark',
          caption: isEn ? 'DICERED wordmark in crimson tone' : 'โลโก้ DICERED ในโทนสีแดง',
        },
        {
          id: 'dr-2',
          src: '/assets/aistudio/DICEREDIDEA_d54c30f5.png',
          title: 'DICERED Idea Logo',
          caption: isEn ? 'Heartbeat Pulse & Adrenaline concept sheet' : 'แนวคิด Heartbeat Pulse & Adrenaline',
        },
        {
          id: 'dr-3',
          src: '/assets/aistudio/DICEREDPART_2f25d02e.png',
          title: 'Heartbeat Pulse Grid Distortion',
          caption: isEn
            ? 'Grid system angled to follow the dynamic rhythm of a heartbeat pulse'
            : 'โครงสร้าง Grid System ที่ปรับองศาตามจังหวะเส้นชีพจร',
        },
      ],
    },
  ];
}

export function DicePages({
  subPage,
  diceBlocks,
  members,
  facts,
  socialLinks,
  artistLogo,
  onNavigate,
}: DicePagesProps) {
  const { isEn } = useLanguage();
  const [lightboxMedia, setLightboxMedia] = useState<LightboxMedia | null>(null);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [unitFilter, setUnitFilter] = useState<'ALL' | 'DICEBLUE' | 'DICERED'>('ALL');
  const [memberQuery, setMemberQuery] = useState('');
  const copyTimerRef = useRef<number | null>(null);

  const filteredMembers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (unitFilter !== 'ALL' && m.unit !== unitFilter) return false;
      if (!q) return true;
      const haystack = [
        m.stageName,
        m.thaiName,
        m.fullName,
        m.position,
        m.hashtag || '',
        m.unit || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [members, unitFilter, memberQuery]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const brandLogoPlates = getBrandLogoPlates(isEn);
  const shadeConcepts = getShadeConcepts(isEn);
  const { isArmed, handleBlockAction } = useTouchBlockPreview(subPage);
  const pageContent = usePageContent('dice', {
    eyebrow: 'DICE · SONRAY MUSIC (TADA Entertainment)',
    heading: isEn ? "Welcome to DICE's Story, P'PRIZE" : 'มาทำความรู้จักกับน้องไดซ์ (DICE) กันค้าบ',
    subtitle: isEn
      ? 'Nong Web-PRIZE collected all profiles of our 10-member T-POP boy group under SONRAY MUSIC (debuted March 19, 2024 with “Mona Lisa”). Official fandom: PRIZE!'
      : 'น้องเว็บไพรซ์รวมข้อมูลของบอยกรุ๊ป T-POP ทั้ง 10 คน ภายใต้สังกัด SONRAY MUSIC (เดบิวต์ 19 มี.ค. 2567 ด้วยเพลง “Mona Lisa”) และชื่อแฟนคลับ “PRIZE (ไพรซ์)” มาไว้ให้พี่ ๆ แล้วค้าบ',
  });
  if (pageContent.isHidden) return null;

  const handleCopyTag = async (tag: string) => {
    try {
      await navigator.clipboard.writeText(tag);
      setCopiedTag(tag);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedTag((prev) => (prev === tag ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };
  const activeBlock =
    subPage === 'hub' ? undefined : diceBlocks.find((b) => b.slug === subPage);
  const activeCategoryMedia = activeBlock
    ? [activeBlock.coverImage, ...(activeBlock.images ?? [])].filter((img): img is string =>
        Boolean(img)
      )
    : [];

  return (
    <section className="pt-20 sm:pt-28 pb-12 sm:pb-16">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-10">
        {subPage !== 'hub' && (
          <button
            type="button"
            onClick={() => onNavigate('/dice')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-[#EFEAFF] dark:bg-[#251D40] border border-[#DFD6FF]/85 dark:border-[#392E63] text-[11px] sm:text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF] dark:hover:bg-[#2E2450] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isEn ? 'Back to DICE Hub' : 'กลับไปหน้ารวมข้อมูล DICE'}</span>
          </button>
        )}

        {/* Group Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-center"
        >
          <div className="lg:col-span-6 flex items-start gap-3.5 sm:gap-5">
            <div className="h-14 w-28 sm:h-18 sm:w-36 rounded-2xl p-2.5 sm:p-3 pfd-glass-card flex items-center justify-center shrink-0">
              <img
                src={resolveTrimmedLogoUrl(artistLogo, 640)}
                alt="DICE Official Logo"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const el = e.currentTarget;
                  const direct = resolveAppAssetUrl(artistLogo);
                  if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                    el.dataset.fb = '1';
                    el.src = direct;
                  }
                }}
                className={`w-full h-full object-contain ${getAdaptiveLogoClass(artistLogo)}`}
              />
            </div>
            <div className="space-y-1.5 sm:space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <p className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold tracking-wider text-[#6D4AFF] dark:text-[#B9A7FF]">
                  <DiceMark className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" pips={6} colorful />
                  <span className="truncate">{pageContent.eyebrow}</span>
                </p>
                <DicePrismStrip size="xs" />
              </div>
              <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] [text-wrap:balance]">
                {subPage === 'members'
                  ? isEn
                    ? 'Meet All 10 DICE Members'
                    : 'ทำความรู้จักสมาชิกน้องไดซ์ทั้ง 10 คนค้าบ'
                  : subPage === 'information'
                    ? isEn
                      ? 'DICE Story & Journey'
                      : 'เส้นทางและเรื่องราวของน้องไดซ์ค้าบ'
                    : subPage === 'about'
                      ? isEn
                        ? 'About DICE — Meaning & Brand Identity'
                        : 'ความหมายและตัวตนของน้องไดซ์ (About DICE)'
                      : pageContent.heading}
              </h1>
              <p className="text-xs sm:text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.75] max-w-[65ch]">
                {pageContent.subtitle}
              </p>
            </div>
          </div>

          <dl className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-[#F8F5FF]/70 dark:bg-[#171326]/72 backdrop-blur-xl backdrop-saturate-150 border border-white/75 dark:border-white/12 shadow-[0_14px_34px_-16px_rgba(73,48,168,0.16),inset_0_1px_0_rgba(255,255,255,0.85)]">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-[11px] sm:text-xs text-[#5B576C] dark:text-[#B4AFC9]">{fact.label}</dt>
                <dd className="text-xs sm:text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] mt-1 tabular-nums">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>

        {/* Sub-page Switcher Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {diceBlocks.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => onNavigate(item.href)}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subPage === item.slug
                  ? 'bg-[#6D4AFF]/90 border-[#8E73FF]/50 text-white shadow-sm'
                  : 'bg-[#EFEAFF]/80 dark:bg-[#251D40]/80 border-[#DFD6FF]/85 dark:border-[#392E63] text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF]/90 dark:hover:bg-[#2E2450]/90'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Admin-uploaded cover & gallery images for the active DICE sub-page */}
        {subPage !== 'hub' && activeCategoryMedia.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B576C] dark:text-[#B4AFC9]">
              {isEn ? `${activeBlock?.label} Visuals` : `ภาพประกอบหมวด ${activeBlock?.label}`}
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
              {activeCategoryMedia.map((imgUrl, idx) => (
                <button
                  key={`${subPage}-media-${idx}`}
                  type="button"
                  onClick={() =>
                    setLightboxMedia({
                      src: imgUrl,
                      title: activeBlock?.label ?? 'DICE',
                      caption: activeBlock?.description,
                    })
                  }
                  className="group relative aspect-[16/9] rounded-2xl overflow-hidden border border-[#E6E3EF] dark:border-[#282438] bg-[#171326] cursor-pointer text-left"
                >
                  <SmartMedia
                    src={imgUrl}
                    alt={`${activeBlock?.label ?? 'DICE'} ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <span className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-black/50 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
                    <ZoomIn className="w-4 h-4" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Hub Menu Blocks */}
        {subPage === 'hub' && (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
            {diceBlocks.map((block, idx) => {
              const Icon = DICE_ICON_MAP[block.slug] ?? Dices;
              const palette = [
                {
                  face: 1 as const,
                  top: 'from-[#6D4AFF] to-[#9D82FF]',
                  iconBg: 'bg-[#F1ECFF] dark:bg-[#221B3A] text-[#6D4AFF] dark:text-[#D5C9FF] group-hover:bg-[#6D4AFF]',
                  accent: 'text-[#6D4AFF] dark:text-[#B9A7FF]',
                },
                {
                  face: 2 as const,
                  top: 'from-[#0EA5E9] to-[#38BDF8]',
                  iconBg: 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 group-hover:bg-sky-500',
                  accent: 'text-sky-600 dark:text-sky-400',
                },
                {
                  face: 3 as const,
                  top: 'from-[#F43F5E] to-[#FB7185]',
                  iconBg: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 group-hover:bg-rose-500',
                  accent: 'text-rose-600 dark:text-rose-400',
                },
                {
                  face: 5 as const,
                  top: 'from-[#F59E0B] to-[#10B981]',
                  iconBg: 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 group-hover:bg-amber-500',
                  accent: 'text-amber-600 dark:text-amber-400',
                },
              ][idx % 4];
              return (
                <button
                  key={block.slug}
                  type="button"
                  data-pfd-block={`dice-hub-${block.slug}`}
                  data-touch-armed={isArmed(`dice-hub-${block.slug}`) ? 'true' : undefined}
                  onClick={(e) =>
                    handleBlockAction(
                      `dice-hub-${block.slug}`,
                      () => onNavigate(block.href),
                      e
                    )
                  }
                  className="group relative overflow-hidden text-left rounded-2xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 hover:border-[#6D4AFF] flex flex-col justify-between transition-[transform,border-color,box-shadow] hover:-translate-y-0.5 shadow-[0_18px_44px_-18px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] cursor-pointer min-w-0"
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-0 inset-x-0 z-10 h-1 bg-gradient-to-r ${palette.top}`}
                  />
                  {block.coverImage && (
                    <div className="aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-[#171326] border-b border-[#E6E3EF] dark:border-[#282438]">
                      <SmartMedia
                        src={block.coverImage}
                        alt={block.label}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                  )}
                  <div className="p-3 sm:p-6 space-y-2.5 sm:space-y-4 flex-1 flex flex-col justify-between min-w-0">
                    <div className="flex items-center justify-between gap-1 pt-0.5">
                      <div
                        className={`w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl inline-flex items-center justify-center group-hover:text-white transition-colors shrink-0 ${palette.iconBg}`}
                      >
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <DiceMark className="hidden sm:block w-4 h-4" pips={palette.face} colorful />
                        <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#777584] group-hover:text-[#6D4AFF]" />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className={`text-[10px] sm:text-[11px] font-semibold tracking-wider truncate ${palette.accent}`}>
                        {block.englishLabel}
                      </p>
                      <h2 className="text-sm sm:text-xl font-bold leading-[1.35] sm:leading-[1.45] pb-[2px] mt-0.5 sm:mt-1 group-hover:text-[#6D4AFF] dark:group-hover:text-[#D5C9FF] transition-colors line-clamp-2">
                        <span className="pfd-card-title">{block.label}</span>
                      </h2>
                      <p className="text-[11px] sm:text-sm text-[#5B576C] dark:text-[#B4AFC9] mt-1 sm:mt-1.5 leading-[1.5] sm:leading-[1.7] max-w-[65ch] line-clamp-2">
                        {block.description}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Members Sub-page (Photos + Core Facts, no biography & no DICEBLUE/DICERED) */}
        {subPage === 'members' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm font-medium text-[#5B576C] dark:text-[#B4AFC9]">
                {isEn
                  ? `All ${members.length} Members · Click portrait to enlarge or click hashtag to copy`
                  : `สมาชิกทั้งหมด ${members.length} คน · กดที่รูปภาพเพื่อขยายหรือกดแฮชแท็กเพื่อคัดลอก`}
              </p>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F8F5FF] dark:bg-[#191529] border border-[#E6E3EF] dark:border-[#282438] text-[11px] font-medium text-[#5B576C] dark:text-[#B4AFC9]">
                {isEn ? 'Member data as of March 17, 2024' : 'ข้อมูลสมาชิก ณ วันที่ 17 มีนาคม 2024'}
              </span>
            </div>

            <div className="rounded-3xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#171326]/72 backdrop-blur-xl backdrop-saturate-150 shadow-[0_18px_44px_-18px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#22212A] dark:text-[#F4F3F8]">
                  <Hash className="w-4 h-4 text-[#6D4AFF]" />
                  <span>{isEn ? 'Official Member Hashtags' : 'แฮชแท็กประจำเมมเบอร์ทั้ง 10 คน'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyTag([...OFFICIAL_DICE_TAGS, ...ALL_MEMBER_HASHTAGS].join(' '))}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#6D4AFF] hover:bg-[#5B3DF5] border border-[#8E73FF]/50 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  {copiedTag === [...OFFICIAL_DICE_TAGS, ...ALL_MEMBER_HASHTAGS].join(' ') ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{isEn ? 'Copy All Hashtags' : 'คัดลอกทุกแท็ก'}</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {ALL_MEMBER_HASHTAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => void handleCopyTag(tag)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#251D40] border border-[#DFD6FF]/90 dark:border-[#392E63] text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF] dark:hover:bg-[#2E2450] cursor-pointer transition-colors"
                  >
                    {copiedTag === tag ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3 opacity-60" />}
                    <span>{tag}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Member Search & Unit Filter Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 shadow-xs p-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'ALL', label: isEn ? `All (${members.length})` : `ทั้งหมด (${members.length})` },
                    {
                      id: 'DICEBLUE',
                      label: `DICEBLUE (${members.filter((m) => m.unit === 'DICEBLUE').length})`,
                    },
                    {
                      id: 'DICERED',
                      label: `DICERED (${members.filter((m) => m.unit === 'DICERED').length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setUnitFilter(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      unitFilter === tab.id
                        ? 'bg-[#6D4AFF] border-[#6D4AFF] text-white shadow-xs'
                        : 'bg-[#FAF9FC] dark:bg-[#191625] border-[#E6E3EF] dark:border-[#2C2645] text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-68">
                <Search className="w-3.5 h-3.5 text-[#8E89A3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={memberQuery}
                  onChange={(e) => setMemberQuery(e.target.value)}
                  placeholder={isEn ? 'Search name, position, hashtag...' : 'ค้นหาชื่อ ตำแหน่ง แฮชแท็ก...'}
                  aria-label={isEn ? 'Search DICE members' : 'ค้นหาสมาชิก DICE'}
                  className="w-full h-9 pl-8 pr-3 rounded-full bg-[#FAF9FC] dark:bg-[#191625] border border-[#E6E3EF] dark:border-[#2C2645] text-xs text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#9C97AF] focus:outline-none focus:border-[#6D4AFF]"
                />
              </div>
            </div>

            {filteredMembers.length === 0 ? (
              <div className="rounded-3xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                  {isEn ? 'No matching DICE members found' : 'ไม่พบข้อมูลสมาชิกที่ค้นหา'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setUnitFilter('ALL');
                    setMemberQuery('');
                  }}
                  className="px-4 py-1.5 rounded-full bg-[#EFEAFF] dark:bg-[#241C42] text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF] cursor-pointer"
                >
                  {isEn ? 'Reset Filter' : 'แสดงสมาชิกทั้งหมด'}
                </button>
              </div>
            ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
              {filteredMembers.map((member) => (
                <article
                  key={member.id}
                  className="group rounded-2xl sm:rounded-3xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 p-2 sm:p-3 flex flex-col justify-between shadow-[0_18px_44px_-18px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] hover:shadow-[0_18px_40px_-18px_rgba(109,74,255,0.24)] hover:border-[#CBBDFB] dark:hover:border-[#4B3B82] transition-[border-color,box-shadow] min-w-0"
                >
                  <div className="space-y-2.5 sm:space-y-4">
                    <button
                      type="button"
                      onClick={() =>
                        member.photo &&
                        setLightboxMedia({
                          src: member.photo,
                          title: member.stageName,
                          caption: `${member.thaiName} (${member.fullName}) · ${member.position}`,
                        })
                      }
                      aria-label={
                        isEn
                          ? `View full-size portrait of ${member.stageName}`
                          : `ดูรูปขนาดเต็มของ ${member.stageName}`
                      }
                      className="block w-full aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden bg-[#171326] relative text-left cursor-pointer"
                    >
                      {member.photo ? (
                        <>
                          <img
                            src={resolveOptimizedImageUrl(member.photo, 800)}
                            alt={`${member.stageName} — DICE`}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              const el = e.currentTarget;
                              const direct = resolveAppAssetUrl(member.photo);
                              if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                                el.dataset.fb = '1';
                                el.src = direct;
                              }
                            }}
                            className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                          />
                          <span className="hidden sm:inline-flex absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <ZoomIn className="w-4 h-4" />
                          </span>
                        </>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#A19DB2]">
                          <User className="w-8 h-8 sm:w-10 sm:h-10" />
                          <span className="text-[11px] sm:text-xs font-medium">{member.stageName}</span>
                        </div>
                      )}
                    </button>

                    <div className="px-0.5 sm:px-2 space-y-2 sm:space-y-4 min-w-0">
                      <div className="space-y-1 sm:space-y-1.5 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-[#F3EFFF] dark:bg-[#231C3E] text-[10px] sm:text-xs font-semibold text-[#5B3DF5] dark:text-[#C5B6FF] tabular-nums truncate">
                            #{String(member.signatureNumber).padStart(2, '0')}
                            <span className="hidden sm:inline">&nbsp;· {member.position}</span>
                          </span>
                          <DiceMark
                            className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                            pips={(((member.signatureNumber - 1) % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6}
                            colorful
                          />
                        </div>
                        <h2 className="text-base sm:text-xl font-bold text-[#22212A] dark:text-[#F4F3F8] pt-0.5 sm:pt-1 truncate">
                          {member.stageName}
                        </h2>
                        <p className="text-[11px] sm:text-[13px] leading-[1.45] sm:leading-[1.65] text-[#5B576C] dark:text-[#B4AFC9] truncate">
                          {member.thaiName}
                          <span className="hidden sm:block text-xs text-[#5B576C] dark:text-[#B4AFC9]">
                            ({member.fullName})
                          </span>
                        </p>
                        {(member.hashtag || MEMBER_HASHTAGS[member.id]) && (
                          <div className="pt-0.5 sm:pt-1">
                            <button
                              type="button"
                              onClick={() => void handleCopyTag(member.hashtag || MEMBER_HASHTAGS[member.id])}
                              className="max-w-full inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-[#EFEAFF]/85 dark:bg-[#251D40]/85 border border-[#DFD6FF]/85 dark:border-[#392E63] text-[10px] sm:text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF]/90 cursor-pointer transition-colors"
                            >
                              {copiedTag === (member.hashtag || MEMBER_HASHTAGS[member.id]) ? (
                                <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                              ) : (
                                <Hash className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                              )}
                              <span className="truncate">{member.hashtag || MEMBER_HASHTAGS[member.id]}</span>
                            </button>
                          </div>
                        )}
                      </div>

                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-3.5 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-white/55 dark:bg-white/[0.04] border border-white/70 dark:border-white/10">
                        <div className="space-y-0.5">
                          <dt className="text-[10px] sm:text-[11px] font-medium text-[#5B576C] dark:text-[#B4AFC9]">
                            {isEn ? 'Birthday' : 'วันเกิด'}
                          </dt>
                          <dd className="text-[11px] sm:text-[13px] font-semibold text-[#22212A] dark:text-[#F4F3F8] leading-snug">
                            {member.birthday} {member.birthYear}
                          </dd>
                        </div>
                        {member.trainingStartDate && (
                          <div className="hidden sm:block space-y-0.5">
                            <dt className="text-[11px] font-medium text-[#5B576C] dark:text-[#B4AFC9]">
                              {isEn ? 'Trainee Since' : 'เริ่มเทรนนิ่ง'}
                            </dt>
                            <dd className="text-[13px] font-semibold text-[#22212A] dark:text-[#F4F3F8] leading-snug">
                              {member.trainingStartDate}
                            </dd>
                          </div>
                        )}
                        {(member.weight || member.height) && (
                          <div className="space-y-0.5">
                            <dt className="text-[10px] sm:text-[11px] font-medium text-[#5B576C] dark:text-[#B4AFC9]">
                              {isEn ? 'Weight / Height' : 'น้ำหนัก / ส่วนสูง'}
                            </dt>
                            <dd className="text-[11px] sm:text-[13px] font-semibold text-[#22212A] dark:text-[#F4F3F8] leading-snug">
                              {member.weight ?? '-'} · {member.height ?? '-'}
                            </dd>
                          </div>
                        )}
                        {(member.bloodType || member.zodiac) && (
                          <div className="hidden sm:block space-y-0.5">
                            <dt className="text-[11px] font-medium text-[#5B576C] dark:text-[#B4AFC9]">
                              {isEn ? 'Blood / Zodiac' : 'กรุ๊ปเลือด / ราศี'}
                            </dt>
                            <dd className="text-[13px] font-semibold text-[#22212A] dark:text-[#F4F3F8] leading-snug">
                              {member.bloodType ?? '-'} · {isEn ? (member.zodiac ?? '-') : `ราศี${member.zodiac ?? '-'}`}
                            </dd>
                          </div>
                        )}
                      </dl>

                      {member.education && (
                        <div className="flex items-start gap-2.5 rounded-2xl bg-white/55 dark:bg-white/[0.04] border border-white/60 dark:border-white/10 px-3.5 py-2.5 text-xs text-[#5B576C] dark:text-[#B4AFC9]">
                          <GraduationCap className="w-4 h-4 text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0 mt-0.5" />
                          <span className="leading-[1.7]">{member.education}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-2 pt-3.5 pb-1.5 mt-4 border-t border-[#EFEBF7] dark:border-[#262138] flex flex-wrap items-center gap-2 text-xs">
                    {member.xHandle && (
                      <a
                        href={`https://x.com/${member.xHandle.replace('@', '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EFEAFF]/80 dark:bg-[#251D40]/80 border border-[#DFD6FF]/85 dark:border-[#392E63] text-[#4930A8] dark:text-[#EFEAFF] font-semibold hover:bg-[#E4DBFF]/90 dark:hover:bg-[#2E2450]/90 transition-colors"
                      >
                        <span>X: {member.xHandle}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {member.igHandle && (
                      <a
                        href={`https://www.instagram.com/${member.igHandle.replace('@', '')}/`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EFEAFF]/80 dark:bg-[#251D40]/80 border border-[#DFD6FF]/85 dark:border-[#392E63] text-[#4930A8] dark:text-[#EFEAFF] font-semibold hover:bg-[#E4DBFF]/90 dark:hover:bg-[#2E2450]/90 transition-colors"
                      >
                        <span>IG: {member.igHandle}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
            )}
          </div>
        )}

        {/* Information (History) Sub-page */}
        {subPage === 'information' && <DiceInformationTimeline onNavigate={onNavigate} />}

        {/* About DICE (Meaning & Brand Identity) Sub-page */}
        {subPage === 'about' && (
          <div className="space-y-10">
            {/* Primary Feature: New Logo Meaning + Brand Identity Motion Video */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 rounded-2xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 shadow-[0_18px_44px_-18px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                    <span>NEW BRAND IDENTITY</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isEn
                        ? 'Designed by -iSM Branded Entertainment Agency'
                        : 'ออกแบบโดย -iSM Branded Entertainment Agency'}
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-bold leading-snug text-[#22212A] dark:text-[#F4F3F8] [text-wrap:balance]">
                    {isEn
                      ? 'The New Logo — A Symbol of Growth in Both Craft and the Distinct Identity of All 10 Members'
                      : 'โลโก้ใหม่ สัญลักษณ์ของการเติบโต ทั้งในด้านความสามารถและตัวตนที่ชัดเจนของสมาชิกทั้ง 10 คน'}
                  </h2>

                  <div className="space-y-3.5 text-sm sm:text-[15px] text-[#5B576C] dark:text-[#B4AFC9] leading-[1.75] max-w-[65ch]">
                    {isEn ? (
                      <>
                        <p>
                          DICE’s new chapter opens with a refreshed Brand Identity and logo reflecting the
                          group’s evolution across music, performance, and the sharp individuality of all
                          10 members. Designed by -iSM Branded Entertainment Agency, the visual direction
                          takes the “dice” — the emblem of the group’s name — as its central inspiration.
                        </p>
                        <p>
                          Developed from a 3D cube and unfolded into a clean, symmetrical Grid System,
                          the letterforms spell out ‘DICE’ in balanced proportions while concealing a
                          hidden dice silhouette inside the negative space of the letter ‘C’ as an iconic
                          visual signature.
                        </p>
                        <p>
                          Furthermore, upward diagonal cuts on the letters ‘I’ and ‘E’ echo the rhythm
                          and forward momentum of rolling a die — embodying relentless energy, focus,
                          and continuous growth today and into the future.
                        </p>
                      </>
                    ) : (
                      <>
                        <p>
                          การก้าวเข้าสู่บทใหม่ของ DICE เริ่มต้นด้วยการเผยโฉม Brand Identity และโลโก้ใหม่
                          ที่สะท้อนการเติบโตของวง ทั้งในด้านดนตรี Performance และอัตลักษณ์ที่ชัดเจนยิ่งขึ้นของสมาชิกทั้ง 10 คน
                          ออกแบบโดย -iSM Branded Entertainment Agency ภายใต้แนวคิดที่หยิบยก “ลูกเต๋า”
                          ซึ่งเป็นสัญลักษณ์ของชื่อวง มาเป็นแรงบันดาลใจหลักในการออกแบบ
                        </p>
                        <p>
                          โลโก้ใหม่ถูกพัฒนาจากรูปทรงสามมิติของลูกเต๋า คลี่ออกมาเป็นโครงสร้าง Grid System ที่มีสัดส่วนสมมาตร
                          เรียบง่าย และชัดเจน ก่อรูปเป็นตัวอักษรคำว่า ‘DICE’ ที่มีความลงตัวในทุกมิติ
                          พร้อมซ่อนลูกเล่นรูปทรงของลูกเต๋าไว้ภายในพื้นที่ว่าง (Negative Space) ของตัวอักษร ‘C’
                          เพื่อสร้างภาพจำอันเป็นเอกลักษณ์ (Iconic Signature) ของวงอย่างแท้จริง
                        </p>
                        <p>
                          นอกจากนี้ เส้นสายของโลโก้ยังถูกออกแบบให้มีทิศทางเฉียงขึ้นบริเวณตัวอักษร ‘I’ และ ‘E’
                          ซึ่งได้รับแรงบันดาลใจจากจังหวะและแรงส่งของการทอยลูกเต๋าไปข้างหน้า
                          สะท้อนถึงพลัง ความมุ่งมั่น และการเติบโตอย่างไม่หยุดยั้งของ DICE ทั้งในวันนี้และอนาคต
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {/* Fandom Meaning Block */}
                <div className="rounded-xl border border-white/70 dark:border-white/10 bg-white/55 dark:bg-white/[0.04] p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxMedia({
                        src: '/assets/aistudio/PRIZEBLACK_c433df6e.png',
                        title: 'PRIZE Official Logo',
                        caption: isEn
                          ? 'Official fandom logo of PRIZE (DICE’s official fandom name)'
                          : 'โลโก้ประจำด้อม PRIZE อย่างเป็นทางการ',
                      })
                    }
                    aria-label={isEn ? 'View PRIZE official logo' : 'ดูโลโก้ PRIZE ขนาดเต็ม'}
                    className="group relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-black border border-[#E6E3EF] dark:border-[#282438] cursor-pointer hover:border-[#6D4AFF] transition-colors"
                  >
                    <img
                      src={resolveOptimizedImageUrl('/assets/aistudio/PRIZEBLACK_c433df6e.png', 480)}
                      alt="PRIZE Official Logo"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const el = e.currentTarget;
                        const direct = resolveAppAssetUrl('/assets/aistudio/PRIZEBLACK_c433df6e.png');
                        if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                          el.dataset.fb = '1';
                          el.src = direct;
                        }
                      }}
                      className="w-full h-full object-contain group-hover:scale-[1.04] transition-transform duration-300"
                    />
                    <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-black/60 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </span>
                  </button>
                  <div className="space-y-2 min-w-0">
                    <p className="text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                      FANDOM “PRIZE” · PRIZE FOR DICE
                    </p>
                    <h3 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                      {isEn ? 'Meaning of PRIZE & Platform Philosophy' : 'ความหมายของ PRIZE และแนวคิดของเว็บไซต์'}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.75] max-w-[65ch]">
                      {isEn
                        ? 'PRIZE is DICE’s official fandom name — representing the cherished reward of every journey. PRIZE FOR DICE was created under the motto “Every Roll Has a Story. Every Story Has a Beginning.” to preserve every chapter, schedule, and release in one place.'
                        : 'PRIZE (ไพรซ์) คือชื่อแฟนคลับอย่างเป็นทางการของวง DICE ที่เปรียบเสมือนรางวัลอันล้ำค่าของการเดินทาง เว็บไซต์ PRIZE FOR DICE จึงถูกสร้างขึ้นภายใต้แนวคิด “Every Roll Has a Story. Every Story Has a Beginning.” เพื่อเก็บรวบรวมเรื่องราว ตารางงาน และผลงานทุกบทของ DICE ไว้ด้วยกัน'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Official Motion Reveal Video + Logo Plates */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-black overflow-hidden">
                  <video
                    src={resolveAppAssetUrl('/assets/aistudio/DICE_a9f512bd.mp4')}
                    controls
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    className="w-full aspect-[4/5] max-h-[500px] object-contain bg-black mx-auto"
                  />
                  <div className="px-4 py-3 border-t border-[#282438] bg-[#0B0A10] flex items-center justify-between text-xs text-[#A19DB2]">
                    <span className="font-semibold text-[#F4F3F8]">DICE Brand Identity Motion</span>
                    <span>-iSM Agency</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 flex-1">
                  {brandLogoPlates.map((plate) => (
                    <button
                      key={plate.id}
                      type="button"
                      onClick={() => setLightboxMedia(plate)}
                      className="group rounded-xl border border-[#E6E3EF] dark:border-[#282438] bg-[#0B0A10] overflow-hidden flex flex-col text-left cursor-pointer hover:border-[#6D4AFF] transition-colors"
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden relative bg-black">
                        <img
                          src={resolveOptimizedImageUrl(plate.src, 800)}
                          alt={plate.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const el = e.currentTarget;
                            const direct = resolveAppAssetUrl(plate.src);
                            if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                              el.dataset.fb = '1';
                              el.src = direct;
                            }
                          }}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-md bg-black/60 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <ZoomIn className="w-3.5 h-3.5" />
                        </span>
                      </div>
                      <span className="px-2.5 py-2 text-[11px] font-medium text-[#F4F3F8] truncate w-full">
                        {plate.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Section 2: DICEBLUE & DICERED Brand Concept Sheets */}
            <div className="space-y-5">
              <div className="space-y-1">
                <p className="text-xs font-semibold tracking-wider text-[#6D4AFF] dark:text-[#B9A7FF]">
                  DUAL IDENTITY CONCEPT · DICEBLUE & DICERED
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
                  {isEn ? 'Design Concept Behind the Two Shades of DICE' : 'แนวคิดการออกแบบอัตลักษณ์สองเฉดสีของ DICE'}
                </h2>
                <p className="text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.7] max-w-[65ch]">
                  {isEn
                    ? 'Click any Grid System or concept sheet below to inspect it at full resolution.'
                    : 'กดที่ภาพโครงสร้าง Grid System และแนวคิดการออกแบบแต่ละภาพเพื่อเปิดดูความละเอียดเต็ม'}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {shadeConcepts.map((shade) => {
                  const Icon = shade.icon;
                  return (
                    <article
                      key={shade.id}
                      className="rounded-2xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 shadow-[0_18px_44px_-18px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-6 space-y-5"
                    >
                      <div className="space-y-1.5">
                        <div className={`inline-flex items-center gap-2 text-xs font-semibold ${shade.accentClass}`}>
                          <Icon className="w-4 h-4" />
                          <span>{shade.subtitle}</span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
                          {shade.title}
                        </h3>
                      </div>

                      <p className="text-xs sm:text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.75] max-w-[65ch]">
                        {shade.description}
                      </p>

                      <div className="grid grid-cols-3 gap-3">
                        {shade.images.map((img) => (
                          <button
                            key={img.id}
                            type="button"
                            onClick={() => setLightboxMedia(img)}
                            className="group rounded-xl border border-[#E6E3EF] dark:border-[#282438] bg-[#0B0A10] overflow-hidden text-left cursor-pointer hover:border-[#6D4AFF] transition-colors"
                          >
                            <div className="aspect-[4/5] w-full overflow-hidden relative bg-black">
                              <img
                                src={resolveOptimizedImageUrl(img.src, 800)}
                                alt={img.title}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  const el = e.currentTarget;
                                  const direct = resolveAppAssetUrl(img.src);
                                  if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                                    el.dataset.fb = '1';
                                    el.src = direct;
                                  }
                                }}
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                              />
                              <span className="absolute top-2 right-2 w-6 h-6 rounded-md bg-black/60 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <ZoomIn className="w-3.5 h-3.5" />
                              </span>
                            </div>
                            <div className="px-2.5 py-2">
                              <p className="text-[11px] font-medium text-[#F4F3F8] truncate">
                                {img.title}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Official Channels & Hashtags */}
        <div className="rounded-2xl bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 border border-white/75 dark:border-white/12 shadow-[0_18px_44px_-18px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8]">
              {isEn ? 'Official DICE Channels (SONRAY MUSIC):' : 'ช่องทางทางการของ DICE (SONRAY MUSIC):'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {socialLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EFEAFF] dark:bg-[#251D40] border border-[#DFD6FF]/85 dark:border-[#392E63] text-xs font-medium text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF] dark:hover:bg-[#2E2450] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>
                    {link.label}: {link.handle}
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E6E3EF] dark:border-[#282438] grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="rounded-xl bg-white/55 dark:bg-white/[0.04] border border-white/70 dark:border-white/10 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#22212A] dark:text-[#F4F3F8]">
                <Youtube className="w-4 h-4 text-rose-500" />
                <span>YouTube Channels</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {OFFICIAL_DICE_YOUTUBE_CHANNELS.map((ch) => (
                  <a
                    key={ch.id}
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8FF] dark:bg-[#14111F] border border-[#E6E0F5] dark:border-[#2C2545] text-xs font-medium text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{ch.label}</span>
                    <ArrowUpRight className="w-3 h-3 opacity-75" />
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-white/55 dark:bg-white/[0.04] border border-white/70 dark:border-white/10 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#22212A] dark:text-[#F4F3F8]">
                <Headphones className="w-4 h-4 text-[#6D4AFF]" />
                <span>Streaming Platforms</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {OFFICIAL_DICE_STREAMING_LINKS.map((st) => (
                  <a
                    key={st.id}
                    href={st.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8FF] dark:bg-[#14111F] border border-[#E6E0F5] dark:border-[#2C2545] text-xs font-medium text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{st.label}</span>
                    <ArrowUpRight className="w-3 h-3 opacity-75" />
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-white/55 dark:bg-white/[0.04] border border-white/70 dark:border-white/10 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#22212A] dark:text-[#F4F3F8]">
                <Mail className="w-4 h-4 text-[#6D4AFF]" />
                <span>SONRAY MUSIC Emails</span>
              </div>
              <div className="space-y-1 text-[11px]">
                {OFFICIAL_SONRAY_EMAILS.map((em) => (
                  <div key={em.id} className="flex items-center justify-between gap-2">
                    <span className="text-[#5B576C] dark:text-[#B4AFC9] truncate">{em.department}</span>
                    <a
                      href={`mailto:${em.email}`}
                      className="font-mono font-medium text-[#4930A8] dark:text-[#C5B6FF] hover:underline shrink-0"
                    >
                      {em.email}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E6E3EF] dark:border-[#282438] flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#5B576C] dark:text-[#B4AFC9]">
              {isEn ? 'Official Group Hashtags:' : 'แฮชแท็กหลักของวง:'}
            </span>
            {OFFICIAL_DICE_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => void handleCopyTag(tag)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EFEAFF] dark:bg-[#251D40] border border-[#DFD6FF]/85 dark:border-[#392E63] text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:bg-[#E4DBFF] dark:hover:bg-[#2E2450] cursor-pointer transition-colors"
              >
                {copiedTag === tag ? <Check className="w-3 h-3" /> : <Hash className="w-3 h-3" />}
                <span>{tag}</span>
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-[#E6E3EF] dark:border-[#282438] flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs font-semibold text-[#5B576C] dark:text-[#B4AFC9]">
              {isEn ? 'Explore More DICE Sections:' : 'สำรวจข้อมูล DICE เพิ่มเติม:'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('/works')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1B1729] border border-[#E6E3EF] dark:border-[#2C2545] hover:border-[#6D4AFF] text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] cursor-pointer transition-colors"
              >
                <span>{isEn ? 'Discography' : 'ผลงานเพลง & อัลบั้ม'}</span>
                <ArrowUpRight className="w-3 h-3 text-[#6D4AFF]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/schedule')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1B1729] border border-[#E6E3EF] dark:border-[#2C2545] hover:border-[#6D4AFF] text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] cursor-pointer transition-colors"
              >
                <span>#DICESCHEDULE</span>
                <ArrowUpRight className="w-3 h-3 text-[#6D4AFF]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/help')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1B1729] border border-[#E6E3EF] dark:border-[#2C2545] hover:border-[#6D4AFF] text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] cursor-pointer transition-colors"
              >
                <span>{isEn ? 'Fan FAQ & Guide' : 'คำถามที่พบบ่อย (FAQ)'}</span>
                <ArrowUpRight className="w-3 h-3 text-[#6D4AFF]" />
              </button>
            </div>
          </div>
        </div>

        <PageCustomBlocks pageKey="dice" onNavigate={onNavigate} />
      </div>

      {/* Lightbox Modal for Member Portraits & Brand Identity Sheets */}
      <AnimatePresence>
        {lightboxMedia && (
          <motion.div
            key="dice-lightbox-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setLightboxMedia(null)}
            role="dialog"
            aria-modal="true"
            aria-label={lightboxMedia.title}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-2xl w-full rounded-2xl bg-[#15131E] border border-[#282438] overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#282438]">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#F4F3F8] truncate">
                    {lightboxMedia.title}
                  </h3>
                  {lightboxMedia.caption && (
                    <p className="text-xs text-[#A19DB2] truncate">{lightboxMedia.caption}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxMedia(null)}
                  aria-label={isEn ? 'Close enlarged image' : 'ปิดภาพขยาย'}
                  className="w-8 h-8 rounded-full inline-flex items-center justify-center bg-[#EFEAFF]/20 hover:bg-[#EFEAFF]/35 text-[#F4F3F8] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-[#0B0A10] flex items-center justify-center p-4 sm:p-6 max-h-[80vh]">
                <img
                  src={resolveOptimizedImageUrl(lightboxMedia.src, 1600)}
                  alt={lightboxMedia.title}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const el = e.currentTarget;
                    const direct = resolveAppAssetUrl(lightboxMedia.src);
                    if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                      el.dataset.fb = '1';
                      el.src = direct;
                    }
                  }}
                  className="max-h-[72vh] w-auto object-contain rounded-lg"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
