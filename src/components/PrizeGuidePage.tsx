import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  Copy,
  FileText,
  Film,
  Headphones,
  Home,
  Image as ImageIcon,
  Mail,
  Megaphone,
  Menu,
  MessageCircleQuestion,
  Newspaper,
  PlayCircle,
  Puzzle,
  Search,
  ShieldCheck,
  Users,
  Youtube,
} from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useTouchBlockPreview } from '../hooks/useTouchBlockPreview';

interface PrizeGuidePageProps {
  onNavigate: (path: string) => void;
}

interface MenuGuideItem {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: typeof Newspaper;
}

interface StepGuideItem {
  stepNumber: number;
  title: string;
  description: string;
  icon: typeof Menu;
}

interface FaqItem {
  id: string;
  badgeLabel?: string;
  question: string;
  answer: string;
}

const DICE_HOT_FAQS: FaqItem[] = [
  {
    id: 'faq-dice-members',
    badgeLabel: 'คำถามยอดฮิต 01',
    question: 'สมาชิกวง DICE (น้องไดซ์) มีกี่คน และมีใครบ้าง?',
    answer:
      'วง DICE จากค่าย SONRAY MUSIC มีสมาชิกทั้งหมด 10 คน เดบิวต์เมื่อวันที่ 19 มีนาคม 2567 ด้วยซิงเกิลแรก “Mona Lisa” ได้แก่ มิน (MIN), อเล็กซ์ (ALEX), เจย์ (JAY), อาโป (APO), จีซัง (JISANG), โอโบ (OBO), ชีส (CHEESE), แมดดอค (MADDOC), อ๊อตโต้ (OTTO) และ เฟรม (FRAME) ค้าบ',
  },
  {
    id: 'faq-dice-unit-what',
    badgeLabel: 'คำถามยอดฮิต 02',
    question: 'ยูนิต (Unit) คืออะไร และวง DICE มีกี่ยูนิต?',
    answer:
      'ยูนิตคือการแบ่งกลุ่มย่อยของสมาชิกภายในวงเพื่อทำผลงานเพลงและคอนเซปต์เฉพาะทางที่หลากหลายขึ้น โดย DICE แบ่งออกเป็น 2 ยูนิต ยูนิตละ 5 คน ได้แก่ DICEBLUE และ DICERED ค้าบ',
  },
  {
    id: 'faq-dice-red-blue',
    badgeLabel: 'คำถามยอดฮิต 03',
    question: 'DICEBLUE กับ DICERED คืออะไร และต่างกันอย่างไร?',
    answer:
      'DICEBLUE (อเล็กซ์, เจย์, จีซัง, โอโบ, ชีส) มาในคอนเซปต์ “เปลวไฟสีน้ำเงิน (Blue Flame)” ที่สุขุม นุ่มลึก น่าค้นหา และโดดเด่นด้านพลังเสียงร้อง ส่วน DICERED (มิน, อาโป, แมดดอค, อ๊อตโต้, เฟรม) มาในคอนเซปต์ “เส้นชีพจร (Heartbeat Pulse)” ที่เต็มไปด้วยความมั่นใจ ความสนุก และพลังเพอร์ฟอร์แมนซ์สุดร้อนแรงบนเวทีค้าบ',
  },
  {
    id: 'faq-dice-why-split',
    badgeLabel: 'คำถามยอดฮิต 04',
    question: 'ทำไมถึงต้องแยกยูนิตเป็น DICEBLUE และ DICERED?',
    answer:
      'การแยกเป็น 2 ยูนิตช่วยเปิดพื้นที่ให้น้อง ๆ แต่ละคนได้โชว์ความถนัด คาแรกเตอร์ และสไตล์ดนตรีเฉพาะตัวได้ชัดเจนยิ่งขึ้น ทั้งฝั่งละมุนนุ่มลึกและฝั่งพลังดุดัน โดยที่ทั้ง 10 คนยังคงรวมตัวทำงานและขึ้นแสดงร่วมกันในนามวง DICE เหมือนเดิม ให้พี่ไพรซ์ได้ติดตามผลงานที่หลากหลายครบรสมากขึ้นค้าบ',
  },
  {
    id: 'faq-dice-prize-meaning',
    badgeLabel: 'คำถามยอดฮิต 05',
    question: 'ชื่อวง DICE และชื่อแฟนคลับ PRIZE มีความหมายว่าอะไร?',
    answer:
      'DICE (ลูกเต๋า) สื่อถึงการก้าวไปข้างหน้าและโอกาสใหม่ ๆ ที่หมุนเปลี่ยนอย่างน่าตื่นเต้นทุกครั้งที่ถูกทอย ส่วน PRIZE (ไพรซ์) คือชื่อแฟนคลับอย่างเป็นทางการ ที่มีความหมายว่า “รางวัล” อันล้ำค่าของน้องไดซ์ทั้ง 10 คนค้าบ',
  },
];

const WEBSITE_FAQS: FaqItem[] = [
  {
    id: 'faq-what-is',
    question: 'PRIZE FOR DICE คือเว็บไซต์อะไร?',
    answer:
      'PRIZE FOR DICE เป็นเว็บไซต์แฟนคลับที่น้องเว็บไพรซ์ช่วยรวบรวมข่าวสาร ตารางงาน รูปภาพ คลังวิดีโอ และเรื่องราวต่าง ๆ ของน้องไดซ์ไว้ให้พี่ ๆ ในพื้นที่เดียวเลยค้าบ',
  },
  {
    id: 'faq-membership',
    question: 'ต้องสมัครสมาชิกก่อนใช้งานไหม?',
    answer:
      'พี่ไพรซ์สามารถเข้าชมเนื้อหาที่เปิดให้ทุกคนดูได้ทันทีแบบไม่ต้องสมัครสมาชิกเลยค้าบ ส่วนฟังก์ชันไหนที่ต้องเข้าสู่ระบบ เว็บไซต์จะแจ้งให้พี่ ๆ ทราบก่อนใช้งานแน่นอน',
  },
  {
    id: 'faq-error-report',
    question: 'ถ้าพบข้อมูลผิดพลาดต้องทำอย่างไร?',
    answer:
      'สามารถแจ้งทีมงานผ่านหน้าติดต่อทีมงานที่เว็บไซต์ระบุ พร้อมแนบลิงก์หรือรายละเอียดของข้อมูลที่ต้องการแจ้งได้เลยค้าบ',
  },
  {
    id: 'faq-official',
    question: 'เว็บไซต์นี้เป็นเว็บไซต์ทางการของ DICE หรือไม่?',
    answer:
      'PRIZE FOR DICE เป็นเว็บไซต์แฟนคลับที่จัดทำขึ้นด้วยใจเพื่อรวบรวมและแบ่งปันข้อมูลเกี่ยวกับน้องไดซ์ ไม่ใช่เว็บไซต์ทางการของศิลปินหรือค่ายเพลงนะค้าบ',
  },
];

const MAIN_MENUS: MenuGuideItem[] = [
  {
    id: 'menu-blog',
    title: 'BLOG — บทความและเรื่องราว DICE',
    description: 'อ่านบทความพิเศษ เรื่องราวเบื้องหลัง และความหมายเพลงของ DICE ได้ที่นี่',
    href: 'https://blog.prizefordice.com',
    icon: Newspaper,
  },
  {
    id: 'menu-schedule',
    title: 'Schedule — ตารางงาน',
    description: 'เช็กวัน เวลา และสถานที่ทำงานของน้องไดซ์ เพื่อเตรียมตัวไปเจอกัน',
    href: '/schedule',
    icon: Calendar,
  },
  {
    id: 'menu-documentary',
    title: 'Documentary — สารคดีน้องไดซ์',
    description: 'ย้อนชมเรื่องราวและเส้นทางของน้องไดซ์ผ่านสารคดี',
    href: 'https://documentary.prizefordice.com',
    icon: Film,
  },
  {
    id: 'menu-dicetube',
    title: 'DICETUBE — คลังวิดีโอน้องไดซ์',
    description: 'รับชมมิวสิกวิดีโอ Vlog เบื้องหลัง และคลิปโมเมนต์ต่าง ๆ ของ DICE ได้ที่นี่',
    href: '/dicetube',
    icon: PlayCircle,
  },
  {
    id: 'menu-fanbase',
    title: 'Fanbase — ข้อมูลแฟนเบส',
    description: 'รวมบ้านแฟนเบสสมาชิกทั้ง 10 คน ทีมซัพพอร์ตในไทย และบ้านแฟนเบสต่างประเทศ',
    href: '/fanbase',
    icon: Users,
  },
  {
    id: 'menu-fanchant',
    title: 'Fanchant — แฟนชานท์',
    description: 'ลำดับการเรียกชื่อสมาชิกทั้ง 10 คน ยูนิต และพื้นที่จดโน้ตฝึกซ้อมแฟนชานท์รายเพลง',
    href: '/fanchant',
    icon: Megaphone,
  },
  {
    id: 'menu-extension',
    title: 'Extension — เครื่องมือเสริม DICE',
    description: 'รวมเครื่องมือเสริมสำหรับพี่ไพรซ์ เช่น DICE Chart และระบบติดตามยอดวิวเรียลไทม์',
    href: '/extension',
    icon: Puzzle,
  },
];

const USAGE_STEPS: StepGuideItem[] = [
  {
    stepNumber: 1,
    title: 'ขั้นตอนที่ 1 — เลือกเมนูที่สนใจ',
    description:
      'พี่ไพรซ์สามารถเลือกเมนูจากแถบนำทางของเว็บไซต์ หรือเลือกจากหน้าหลักได้เลยค้าบ',
    icon: Menu,
  },
  {
    stepNumber: 2,
    title: 'ขั้นตอนที่ 2 — ค้นหาข้อมูล',
    description:
      'ลองใช้ช่องค้นหาหรือหมวดหมู่ต่าง ๆ เพื่อหาข่าวสาร รูปภาพ หรือข้อมูลที่พี่ ๆ กำลังสนใจ',
    icon: Search,
  },
  {
    stepNumber: 3,
    title: 'ขั้นตอนที่ 3 — ร่วมแบ่งปันความทรงจำ',
    description:
      'หากอยากแบ่งปันรูปภาพหรือร่วมกิจกรรม สามารถเข้าไปยังเมนูที่เกี่ยวข้อง แล้วทำตามขั้นตอนที่เว็บไซต์แสดงไว้ได้เลย',
    icon: ImageIcon,
  },
];

interface OfficialLinkItem {
  label: string;
  subtitle: string;
  url: string;
}

interface SonrayEmailItem {
  department: string;
  email: string;
}

const YOUTUBE_CHANNELS: OfficialLinkItem[] = [
  {
    label: 'TADA Labels',
    subtitle: 'youtube.com/@TADALabels',
    url: 'https://www.youtube.com/@TADALabels',
  },
  {
    label: 'DICE.SONRAY',
    subtitle: 'youtube.com/@DICE.SONRAY',
    url: 'https://www.youtube.com/@DICE.SONRAY',
  },
];

const STREAMING_PLATFORMS: OfficialLinkItem[] = [
  {
    label: 'Spotify',
    subtitle: 'ฟังเพลงและอัลบั้มของ DICE',
    url: 'https://open.spotify.com/artist/4TowSWXul9J5jxTyntRJEv?si=xH0sY0chSISGHZcQTrGCoA',
  },
  {
    label: 'Apple Music',
    subtitle: 'DICE on Apple Music',
    url: 'https://music.apple.com/th/artist/dice/1735958668',
  },
  {
    label: 'YouTube Music',
    subtitle: 'music.youtube.com/@DICE.SONRAY',
    url: 'https://music.youtube.com/@DICE.SONRAY',
  },
  {
    label: 'JOOX',
    subtitle: 'ฟังเพลง DICE บน JOOX',
    url: 'https://www.joox.com/th/artist/IDHRq1lQ+7rDUPVk7dUaRA==',
  },
];

const SONRAY_EMAILS: SonrayEmailItem[] = [
  {
    department: 'Fan Project & Support',
    email: 'fan.project@sonraymusic.co',
  },
  {
    department: 'Artist Information',
    email: 'artist.information@sonraymusic.co',
  },
  {
    department: 'Marketing & Business',
    email: 'marketing@sonraymusic.co',
  },
];

export function PrizeGuidePage({ onNavigate }: PrizeGuidePageProps) {
  const { isEn } = useLanguage();
  const { isArmed, handleBlockAction, handleExternalLinkAction } = useTouchBlockPreview('prize-guide');
  const [openDiceFaqIds, setOpenDiceFaqIds] = useState<string[]>([
    'faq-dice-members',
    'faq-dice-red-blue',
  ]);
  const [openWebFaqId, setOpenWebFaqId] = useState<string | null>(WEBSITE_FAQS[0].id);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const handleCopyEmail = (email: string) => {
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // Ignore fallback failure
      }
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        void navigator.clipboard.writeText(email).catch(() => {
          fallbackCopy();
        });
      } else {
        fallbackCopy();
      }
    } catch {
      fallbackCopy();
    }
    setCopiedEmail(email);
    window.setTimeout(() => {
      setCopiedEmail((curr) => (curr === email ? null : curr));
    }, 1800);
  };

  const toggleDiceFaq = (id: string) => {
    setOpenDiceFaqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allDiceExpanded = openDiceFaqIds.length === DICE_HOT_FAQS.length;
  const toggleAllDiceFaqs = () => {
    setOpenDiceFaqIds(allDiceExpanded ? [] : DICE_HOT_FAQS.map((item) => item.id));
  };

  const scrollToSection = (id: string) => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="w-full bg-transparent text-[#241C18] dark:text-[#F4F3F8]">
      {/* 1. Editorial Hero Section — Clean Typographic Canvas */}
      <section className="pt-24 sm:pt-32 pb-12 sm:pb-16 border-b border-[#E3D7C7] dark:border-[#263B32] bg-transparent">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8">
          <div className="max-w-3xl space-y-5 sm:space-y-6">
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#A52B35] dark:text-[#DEC084]">
              คู่มือแฟนคลับ
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#241C18] dark:text-[#F4F3F8] leading-[1.22] tracking-tight [text-wrap:balance]">
              ยินดีต้อนรับสู่คู่มือ PRIZE FOR DICE
            </h1>

            <p className="text-[15px] sm:text-[17px] text-[#4C4959] dark:text-[#C7C2D8] leading-[1.8] max-w-[65ch]">
              สวัสดีพี่ไพรซ์ทุกคนค้าบ น้องเว็บไพรซ์จะพาพี่ ๆ มาทำความรู้จักกับเว็บไซต์ของเราเอง
              ไม่ว่าจะเป็นการดูข่าวสาร ตารางงาน หรือแบ่งปันรูปภาพ ถ้าพร้อมแล้ว มาเริ่มกันเลยค้าบ!
            </p>

            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('guide-dice-faq')}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#A52B35] hover:bg-[#8A222B] text-white text-sm sm:text-[15px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0C1411]"
              >
                <MessageCircleQuestion className="w-4 h-4 shrink-0" />
                <span>คำถามที่พบบ่อย</span>
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('guide-menus')}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md border border-white/75 dark:border-white/15 text-[#241C18] dark:text-[#F4F3F8] hover:border-[#A52B35] hover:text-[#8A222B] dark:hover:text-[#C5B4FF] text-sm sm:text-[15px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0C1411] shadow-xs"
              >
                <span>ดูแผนผังเว็บไซต์</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('guide-official-channels')}
                className="min-h-[44px] inline-flex items-center justify-center sm:justify-start gap-2 px-2 sm:px-3 py-2 text-sm sm:text-[15px] font-semibold text-[#8A222B] dark:text-[#C5B4FF] hover:text-[#A52B35] hover:underline underline-offset-4 transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35] rounded-lg"
              >
                <Headphones className="w-4 h-4 shrink-0" />
                <span>สอบถาม DICE &amp; ค่าย SONRAY</span>
              </button>
            </div>

            {isEn && (
              <p className="text-xs sm:text-sm text-[#62544A] dark:text-[#BEB3A2]">
                Official User Guide presented in Thai by Nong Web-PRIZE.
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-[1120px] mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-16 sm:space-y-24">
        {/* 2. DICE Introduction & Hot FAQ Accordion */}
        <section id="guide-dice-faq" className="scroll-mt-24 space-y-8 sm:space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#E3D7C7] dark:border-[#263B32]">
            <div className="space-y-3 max-w-[65ch]">
              <p className="text-xs sm:text-sm font-semibold text-[#A52B35] dark:text-[#DEC084]">
                คำถามยอดฮิตที่มีคนถามบ่อยที่สุด
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#241C18] dark:text-[#F4F3F8] leading-snug [text-wrap:balance]">
                รู้จักน้องไดซ์ (DICE) แบบเข้าใจง่ายใน 1 นาที
              </h2>
              <p className="text-[15px] sm:text-base text-[#524F5E] dark:text-[#C4BFD6] leading-[1.8]">
                น้องเว็บไพรซ์รวมคำตอบของคำถามที่พี่ไพรซ์มือใหม่ถามเข้ามามากที่สุด ทั้งเรื่องจำนวนสมาชิก
                ความหมายของยูนิต และความแตกต่างระหว่าง DICEBLUE กับ DICERED ไว้ให้ตรงนี้เลยค้าบ
              </p>
            </div>

            <button
              type="button"
              onClick={toggleAllDiceFaqs}
              className="min-h-[42px] self-start md:self-auto px-4 py-2 rounded-xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md border border-white/75 dark:border-white/15 text-xs sm:text-sm font-semibold text-[#8A222B] dark:text-[#EBD5A7] hover:border-[#A52B35] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35] shadow-xs"
            >
              {allDiceExpanded ? 'พับคำตอบทั้งหมด' : 'เปิดอ่านครบทั้ง 5 ข้อ'}
            </button>
          </div>

          {/* สรุปยูนิต: DICEBLUE vs DICERED */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
            <article className="min-w-0 rounded-2xl bg-white/70 dark:bg-[#141722]/74 backdrop-blur-md backdrop-saturate-[1.45] border border-sky-200/80 dark:border-[#243952] shadow-[0_18px_44px_-18px_rgba(14,165,233,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] p-3 sm:p-7 space-y-1.5 sm:space-y-3 transition-colors duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-3">
                <h3 className="text-xs sm:text-lg font-bold text-sky-700 dark:text-sky-300 leading-snug">
                  DICEBLUE · เปลวไฟสีน้ำเงิน
                </h3>
                <span className="text-[11px] sm:text-sm font-semibold text-sky-700 dark:text-sky-300 tabular-nums shrink-0">
                  5 คน
                </span>
              </div>
              <p className="text-[11px] sm:text-base font-semibold text-[#241C18] dark:text-[#F4F3F8] leading-snug sm:leading-relaxed">
                อเล็กซ์ · เจย์ · จีซัง · โอโบ · ชีส
              </p>
              <p className="text-[11px] sm:text-[15px] text-[#524F5E] dark:text-[#B8C2D6] leading-[1.5] sm:leading-[1.75]">
                สายสุขุม นุ่มลึก น่าค้นหา และโดดเด่นด้านพลังเสียงร้อง
              </p>
            </article>

            <article className="min-w-0 rounded-2xl bg-white/70 dark:bg-[#1B1319]/74 backdrop-blur-md backdrop-saturate-[1.45] border border-rose-200/80 dark:border-[#522434] shadow-[0_18px_44px_-18px_rgba(165,43,53,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] p-3 sm:p-7 space-y-1.5 sm:space-y-3 transition-colors duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-3">
                <h3 className="text-xs sm:text-lg font-bold text-rose-700 dark:text-rose-300 leading-snug">
                  DICERED · เส้นชีพจร
                </h3>
                <span className="text-[11px] sm:text-sm font-semibold text-rose-700 dark:text-rose-300 tabular-nums shrink-0">
                  5 คน
                </span>
              </div>
              <p className="text-[11px] sm:text-base font-semibold text-[#241C18] dark:text-[#F4F3F8] leading-snug sm:leading-relaxed">
                มิน · อาโป · แมดดอค · อ๊อตโต้ · เฟรม
              </p>
              <p className="text-[11px] sm:text-[15px] text-[#524F5E] dark:text-[#D2B8C2] leading-[1.5] sm:leading-[1.75]">
                สายมั่นใจ สนุกสนาน และเต็มไปด้วยพลังเพอร์ฟอร์แมนซ์บนเวที
              </p>
            </article>
          </div>

          {/* คำถามยอดฮิต 5 ข้อ — Smooth Clean Accordion */}
          <div className="space-y-3.5">
            {DICE_HOT_FAQS.map((faq, idx) => {
              const isOpen = openDiceFaqIds.includes(faq.id);
              const numLabel = String(idx + 1).padStart(2, '0');
              return (
                <div
                  key={faq.id}
                  className="rounded-2xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md backdrop-saturate-[1.45] border border-white/75 dark:border-white/12 shadow-[0_16px_38px_-18px_rgba(165,43,53,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] overflow-hidden transition-colors duration-150"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleDiceFaq(faq.id)}
                    className={`w-full min-h-[60px] px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A52B35] ${
                      isOpen
                        ? 'bg-[#F7F7FA] dark:bg-[#191625]'
                        : 'hover:bg-[#F7F7FA] dark:hover:bg-[#191625]'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                      <span className="font-mono text-sm font-bold text-[#A52B35] dark:text-[#DEC084] tabular-nums shrink-0 mt-0.5 sm:mt-0">
                        {numLabel}
                      </span>
                      <span className="text-[15px] sm:text-[17px] font-semibold text-[#241C18] dark:text-[#F4F3F8] leading-[1.5]">
                        {faq.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-[#A52B35] dark:text-[#DEC084] shrink-0 transition-transform duration-200 ease-out ${
                        isOpen ? 'rotate-180' : 'rotate-0'
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-5 sm:px-6 py-4 sm:py-5 bg-[#F5EAE4]/55 dark:bg-[#1A162B] border-t border-[#E3D7C7] dark:border-[#263B32]">
                        <p className="text-[15px] sm:text-base text-[#3D3A47] dark:text-[#D5D0E4] leading-[1.8] max-w-[68ch] sm:pl-9">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <p className="text-[15px] text-[#62544A] dark:text-[#BEB3A2]">
              อยากรู้จักประวัติและช่องทางติดตามของน้องไดซ์แต่ละคนเพิ่มเติมไหมค้าบ?
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('/dice/members')}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#A52B35] hover:bg-[#8A222B] text-white text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35] focus-visible:ring-offset-2"
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>ดูสมาชิกทั้ง 10 คน</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/dice/about')}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md border border-white/75 dark:border-white/15 text-[#8A222B] dark:text-[#EBD5A7] hover:border-[#A52B35] text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35]"
              >
                <span>อ่านเรื่องราวและยูนิตเพิ่มเติม</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </section>

        {/* 3. Navigation Guide Section — แนะนำเมนูต่าง ๆ */}
        <section
          id="guide-menus"
          className="scroll-mt-24 pt-12 sm:pt-16 border-t border-[#E3D7C7] dark:border-[#263B32] space-y-8"
        >
          <div className="space-y-2.5 max-w-[65ch]">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#241C18] dark:text-[#F4F3F8]">
              แนะนำเมนูต่าง ๆ
            </h2>
            <p className="text-[15px] sm:text-base text-[#524F5E] dark:text-[#B4AFC7] leading-[1.75]">
              น้องเว็บไพรซ์สรุปเมนูหลักของเว็บไซต์มาให้พี่ไพรซ์เลือกเข้าชมได้สะดวกเลยค้าบ
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
            {MAIN_MENUS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.id}
                  data-pfd-block={`guide-menu-${item.id}`}
                  data-touch-armed={isArmed(`guide-menu-${item.id}`) ? 'true' : undefined}
                  onClick={(e) =>
                    handleBlockAction(
                      `guide-menu-${item.id}`,
                      () => onNavigate(item.href),
                      e
                    )
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleBlockAction(
                        `guide-menu-${item.id}`,
                        () => onNavigate(item.href),
                        e
                      );
                    }
                  }}
                  className="group min-w-0 rounded-2xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md backdrop-saturate-[1.45] border border-white/75 dark:border-white/12 shadow-[0_18px_44px_-18px_rgba(165,43,53,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-3 sm:p-7 flex flex-col justify-between gap-3 sm:gap-6 hover:border-[#A52B35]/60 dark:hover:border-[#D24B57]/60 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="space-y-2 sm:space-y-4 min-w-0">
                    <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-[#F5EAE4] dark:bg-[#1B2D25] text-[#A52B35] dark:text-[#DEC084] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="space-y-1 sm:space-y-2 min-w-0">
                      <h3 className="text-xs sm:text-lg font-bold leading-[1.35] sm:leading-[1.45] pb-[2px] text-[#241C18] dark:text-[#F4F3F8] group-hover:text-[#A52B35] dark:group-hover:text-[#DEC084] transition-colors line-clamp-2">
                        <span className="pfd-card-title">{item.title}</span>
                      </h3>
                      <p className="text-[11px] sm:text-[15px] text-[#524F5E] dark:text-[#B8B3CC] leading-[1.5] sm:leading-[1.75] line-clamp-2 sm:line-clamp-none">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#F3F1F7] dark:border-[#221E33]">
                    <span className="min-h-[28px] sm:min-h-[40px] w-full inline-flex items-center justify-between text-[11px] sm:text-sm font-semibold text-[#8A222B] dark:text-[#C5B4FF] group-hover:text-[#A52B35] transition-colors duration-150">
                      <span>ไปยังเมนู</span>
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-150 group-hover:translate-x-0.5 shrink-0" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 4. Usage Steps — วิธีใช้งานเว็บไซต์ */}
        <section className="pt-12 sm:pt-16 border-t border-[#E3D7C7] dark:border-[#263B32] space-y-8">
          <div className="space-y-2.5 max-w-[65ch]">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#241C18] dark:text-[#F4F3F8]">
              วิธีใช้งานเว็บไซต์
            </h2>
            <p className="text-[15px] sm:text-base text-[#524F5E] dark:text-[#B4AFC7] leading-[1.75]">
              3 ขั้นตอนง่าย ๆ ที่จะช่วยให้พี่ไพรซ์เริ่มต้นใช้งานเว็บไซต์ได้อย่างคล่องตัวค้าบ
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-6">
            {USAGE_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <article
                  key={step.stepNumber}
                  className="min-w-0 last:col-span-2 md:last:col-span-1 rounded-2xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md backdrop-saturate-[1.45] border border-white/75 dark:border-white/12 shadow-[0_18px_44px_-18px_rgba(165,43,53,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-3 sm:p-7 space-y-2 sm:space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 sm:gap-3">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#F5EAE4] dark:bg-[#1B2D25] text-[#A52B35] dark:text-[#DEC084] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <span className="font-mono text-[11px] sm:text-xs font-bold text-[#62544A] dark:text-[#BEB3A2] tabular-nums">
                      0{step.stepNumber}
                    </span>
                  </div>
                  <div className="space-y-1 sm:space-y-2">
                    <h3 className="text-xs sm:text-lg font-bold text-[#241C18] dark:text-[#F4F3F8] leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-[11px] sm:text-[15px] text-[#524F5E] dark:text-[#B8B3CC] leading-[1.55] sm:leading-[1.75]">
                      {step.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 5. Website FAQs — คำถามเกี่ยวกับการใช้งานเว็บไซต์ */}
        <section className="pt-12 sm:pt-16 border-t border-[#E3D7C7] dark:border-[#263B32] space-y-8">
          <div className="space-y-2.5 max-w-[65ch]">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#241C18] dark:text-[#F4F3F8]">
              คำถามเกี่ยวกับการใช้งานเว็บไซต์
            </h2>
            <p className="text-[15px] sm:text-base text-[#524F5E] dark:text-[#B4AFC7] leading-[1.75]">
              คำแนะนำเพิ่มเติมสำหรับพี่ไพรซ์ในการใช้งานและส่งข้อมูลบนเว็บไซต์ PRIZE FOR DICE ค้าบ
            </p>
          </div>

          <div className="space-y-3.5">
            {WEBSITE_FAQS.map((faq, idx) => {
              const isOpen = openWebFaqId === faq.id;
              const numLabel = String(idx + 1).padStart(2, '0');
              return (
                <div
                  key={faq.id}
                  className="rounded-2xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md backdrop-saturate-[1.45] border border-white/75 dark:border-white/12 shadow-[0_16px_38px_-18px_rgba(165,43,53,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] overflow-hidden transition-colors duration-150"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenWebFaqId((prev) => (prev === faq.id ? null : faq.id))}
                    className={`w-full min-h-[60px] px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A52B35] ${
                      isOpen
                        ? 'bg-[#F7F7FA] dark:bg-[#191625]'
                        : 'hover:bg-[#F7F7FA] dark:hover:bg-[#191625]'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                      <span className="font-mono text-sm font-bold text-[#A52B35] dark:text-[#DEC084] tabular-nums shrink-0 mt-0.5 sm:mt-0">
                        {numLabel}
                      </span>
                      <span className="text-[15px] sm:text-[17px] font-semibold text-[#241C18] dark:text-[#F4F3F8] leading-[1.5]">
                        {faq.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-[#A52B35] dark:text-[#DEC084] shrink-0 transition-transform duration-200 ease-out ${
                        isOpen ? 'rotate-180' : 'rotate-0'
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-5 sm:px-6 py-4 sm:py-5 bg-[#F5EAE4]/55 dark:bg-[#1A162B] border-t border-[#E3D7C7] dark:border-[#263B32]">
                        <p className="text-[15px] sm:text-base text-[#3D3A47] dark:text-[#D5D0E4] leading-[1.8] max-w-[68ch] sm:pl-9">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. Official Channels & SONRAY MUSIC Contacts */}
        <section
          id="guide-official-channels"
          className="scroll-mt-24 pt-12 sm:pt-16 border-t border-[#E3D7C7] dark:border-[#263B32] space-y-8"
        >
          <div className="space-y-2.5 max-w-[65ch]">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#241C18] dark:text-[#F4F3F8]">
              ช่องทางติดตาม DICE &amp; ติดต่อ SONRAY MUSIC
            </h2>
            <p className="text-[15px] sm:text-base text-[#524F5E] dark:text-[#B4AFC7] leading-[1.75]">
              รวมช่องทาง YouTube, แพลตฟอร์มสตรีมมิ่งหลักของน้องไดซ์ และอีเมลติดต่อค่าย SONRAY MUSIC
              อย่างเป็นทางการค้าบ
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* YouTube Channels */}
            <div className="rounded-2xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md backdrop-saturate-[1.45] border border-white/75 dark:border-white/12 shadow-[0_18px_44px_-18px_rgba(165,43,53,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-6 sm:p-7 space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Youtube className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#241C18] dark:text-[#F4F3F8]">
                    YouTube Channels
                  </h3>
                  <p className="text-xs sm:text-sm text-[#62544A] dark:text-[#BEB3A2]">
                    ช่อง YouTube ทางการสำหรับติดตาม MV และคอนเทนต์ของ DICE
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#E3D7C7]/60 dark:divide-white/10 rounded-xl bg-white/55 dark:bg-white/[0.04] border border-white/70 dark:border-white/10 overflow-hidden">
                {YOUTUBE_CHANNELS.map((ch) => (
                  <a
                    key={ch.label}
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-pfd-block={`guide-yt-${ch.label}`}
                    data-touch-armed={isArmed(`guide-yt-${ch.label}`) ? 'true' : undefined}
                    onClick={(e) => handleExternalLinkAction(`guide-yt-${ch.label}`, e)}
                    className="group min-h-[58px] flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#F7F7FA] dark:hover:bg-[#191625] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A52B35]"
                  >
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold leading-[1.45] pb-[1px] text-[#241C18] dark:text-[#F4F3F8] group-hover:text-[#A52B35] dark:group-hover:text-[#DEC084] transition-colors">
                        <span className="pfd-card-title">{ch.label}</span>
                      </p>
                      <p className="text-xs sm:text-sm text-[#62544A] dark:text-[#BEB3A2] truncate">
                        {ch.subtitle}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#777580] group-hover:text-[#A52B35] dark:group-hover:text-[#DEC084] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                ))}
              </div>
            </div>

            {/* Streaming Platforms */}
            <div className="rounded-2xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md backdrop-saturate-[1.45] border border-white/75 dark:border-white/12 shadow-[0_18px_44px_-18px_rgba(165,43,53,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-6 sm:p-7 space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#F5EAE4] dark:bg-[#1B2D25] text-[#A52B35] dark:text-[#DEC084] flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#241C18] dark:text-[#F4F3F8]">
                    Streaming Platforms
                  </h3>
                  <p className="text-xs sm:text-sm text-[#62544A] dark:text-[#BEB3A2]">
                    ฟังเพลงและสนับสนุนยอดสตรีมของน้องไดซ์ได้ทุกแพลตฟอร์ม
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STREAMING_PLATFORMS.map((platform) => (
                  <a
                    key={platform.label}
                    href={platform.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-pfd-block={`guide-stream-${platform.label}`}
                    data-touch-armed={isArmed(`guide-stream-${platform.label}`) ? 'true' : undefined}
                    onClick={(e) => handleExternalLinkAction(`guide-stream-${platform.label}`, e)}
                    className="group min-h-[60px] flex items-center justify-between gap-2.5 rounded-xl bg-white/55 dark:bg-white/[0.04] border border-white/70 dark:border-white/10 px-4 py-3 hover:border-[#A52B35] dark:hover:border-[#D24B57] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35]"
                  >
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold leading-[1.45] pb-[1px] text-[#241C18] dark:text-[#F4F3F8] group-hover:text-[#A52B35] dark:group-hover:text-[#DEC084] transition-colors">
                        <span className="pfd-card-title">{platform.label}</span>
                      </p>
                      <p className="text-xs text-[#62544A] dark:text-[#BEB3A2] truncate">
                        {platform.subtitle}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#777580] group-hover:text-[#A52B35] dark:group-hover:text-[#DEC084] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* SONRAY MUSIC Emails */}
          <div className="rounded-2xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md backdrop-saturate-[1.45] border border-white/75 dark:border-white/12 shadow-[0_18px_44px_-18px_rgba(165,43,53,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#F5EAE4] dark:bg-[#1B2D25] text-[#8A222B] dark:text-[#EBD5A7] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#241C18] dark:text-[#F4F3F8]">
                  SONRAY MUSIC Emails
                </h3>
                <p className="text-xs sm:text-sm text-[#62544A] dark:text-[#BEB3A2]">
                  อีเมลสำหรับติดต่อโปรเจกต์แฟนคลับ ข้อมูลศิลปิน และงานธุรกิจกับค่าย SONRAY MUSIC
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SONRAY_EMAILS.map((item) => {
                const isCopied = copiedEmail === item.email;
                return (
                  <div
                    key={item.email}
                    className="rounded-xl bg-white/55 dark:bg-white/[0.04] border border-white/70 dark:border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#8A222B] dark:text-[#C5B4FF]">
                        {item.department}
                      </p>
                      <a
                        href={`mailto:${item.email}`}
                        className="block font-mono text-xs sm:text-[13px] text-[#241C18] dark:text-[#F4F3F8] hover:text-[#A52B35] dark:hover:text-[#DEC084] break-all underline decoration-[#DFD0BC] dark:decoration-[#3A305E] underline-offset-4"
                      >
                        {item.email}
                      </a>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E3D7C7]/80 dark:border-[#263B32]">
                      <a
                        href={`mailto:${item.email}`}
                        className="min-h-[36px] inline-flex items-center text-xs sm:text-sm font-semibold text-[#A52B35] dark:text-[#DEC084] hover:underline whitespace-nowrap"
                      >
                        ส่งอีเมล
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyEmail(item.email)}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#191625] border border-[#E3D7C7] dark:border-[#302A47] text-xs font-medium text-[#241C18] dark:text-[#EBD5A7] hover:border-[#A52B35] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35]"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>คัดลอกแล้ว</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>คัดลอก</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Terms & Contact */}
        <section className="rounded-2xl bg-white/70 dark:bg-[#13201B]/72 backdrop-blur-md backdrop-saturate-[1.45] border border-white/75 dark:border-white/12 shadow-[0_18px_44px_-18px_rgba(165,43,53,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-6 sm:p-8 space-y-6">
          <div className="space-y-2 max-w-[65ch]">
            <h2 className="text-xl sm:text-2xl font-bold text-[#241C18] dark:text-[#F4F3F8]">
              ข้อกำหนดและการติดต่อ
            </h2>
            <p className="text-[15px] sm:text-base text-[#524F5E] dark:text-[#C4BFD6] leading-[1.75]">
              หากพี่ไพรซ์มีข้อสงสัยหรือพบปัญหาในการใช้งาน สามารถติดต่อทีมงานได้เลยนะค้าบ
              น้องเว็บไพรซ์ยินดีช่วยเหลือเสมอ
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/terms')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-[#13201B] border border-[#E3D7C7] dark:border-[#322C4D] text-sm font-medium text-[#241C18] dark:text-[#EBD5A7] hover:border-[#A52B35] hover:text-[#8A222B] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35]"
            >
              <FileText className="w-4 h-4 text-[#A52B35] dark:text-[#DEC084] shrink-0" />
              <span>ข้อกำหนดการใช้งาน (Terms of Service)</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/privacy')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-[#13201B] border border-[#E3D7C7] dark:border-[#322C4D] text-sm font-medium text-[#241C18] dark:text-[#EBD5A7] hover:border-[#A52B35] hover:text-[#8A222B] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35]"
            >
              <ShieldCheck className="w-4 h-4 text-[#A52B35] dark:text-[#DEC084] shrink-0" />
              <span>นโยบายความเป็นส่วนตัว (Privacy Policy)</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-[#13201B] border border-[#E3D7C7] dark:border-[#322C4D] text-sm font-medium text-[#241C18] dark:text-[#EBD5A7] hover:border-[#A52B35] hover:text-[#8A222B] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35]"
            >
              <Mail className="w-4 h-4 text-[#A52B35] dark:text-[#DEC084] shrink-0" />
              <span>ติดต่อทีมงาน (Contact)</span>
            </button>
          </div>
        </section>

        {/* 8. Editorial Closing */}
        <section className="rounded-2xl bg-[#F5EAE4]/65 dark:bg-[#171329]/72 backdrop-blur-md backdrop-saturate-[1.45] border border-white/75 dark:border-white/12 shadow-[0_18px_44px_-18px_rgba(165,43,53,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] p-7 sm:p-10 text-center space-y-6">
          <p className="text-[15px] sm:text-lg leading-[1.8] max-w-[60ch] mx-auto text-[#241C18] dark:text-[#ECE8FA]">
            ขอบคุณพี่ไพรซ์ที่แวะมาอ่านคู่มือของน้องเว็บไพรซ์นะค้าบ หวังว่าพี่ ๆ จะสนุกกับการใช้งานเว็บไซต์
            PRIZE FOR DICE และได้เจอเรื่องราวดี ๆ ของน้องไดซ์กันเยอะ ๆ เลย 💜
          </p>

          <div>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#A52B35] hover:bg-[#8A222B] text-white text-sm sm:text-[15px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35] focus-visible:ring-offset-2"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>กลับสู่หน้าหลัก</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
