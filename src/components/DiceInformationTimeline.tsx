import { ArrowUpRight, Flame, Snowflake } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface DiceInformationTimelineProps {
  onNavigate?: (path: string) => void;
}

const FIRST_YEAR_SINGLES = [
  {
    date: '19 MAR 2024',
    tag: 'Debut Single',
    title: 'Mona Lisa',
    desc: 'ผลงานเปิดตัวที่นำเสนอเอกลักษณ์ของ DICE ผ่านแนวคิดด้านศิลปะและการแสดง',
  },
  {
    date: '26 JUN 2024',
    tag: '2nd Single',
    title: 'โคตรชอบเลยอ่ะ (Hey! I Like You)',
    desc: 'ถ่ายทอดความรู้สึกของการชื่นชอบใครสักคนผ่านภาพลักษณ์ที่สดใสและเป็นกันเอง',
  },
  {
    date: '28 AUG 2024',
    tag: '3rd Single',
    title: 'Trap U',
    desc: 'นำเสนออีกด้านของ DICE ผ่านภาพลักษณ์ที่มีความเข้มข้นและการแสดงที่เต็มไปด้วยพลัง',
  },
  {
    date: '12 OCT 2024',
    tag: '4th Single',
    title: 'YES MAN',
    desc: 'อีกหนึ่งผลงานที่ขยายความหลากหลายทางดนตรีและบุคลิกของวง',
  },
  {
    date: '23 NOV 2024',
    tag: '5th Single',
    title: 'พูดไม่ฟัง (Comeback No Comeback)',
    desc: 'ถ่ายทอดเรื่องราวของความสัมพันธ์และความรู้สึกผ่านมุมมองทางดนตรีอีกด้านหนึ่ง',
  },
];

const RELEASES_2025 = [
  { date: '17 MAR 2025', title: 'BANG!' },
  { date: '30 APR 2025', title: 'ยิ่งคบยิ่งไม่รัก (Why?)' },
  {
    date: '11 JUN 2025',
    title: 'อยากแชร์เพลงรักทุกเพลงให้เธอ อยากแชร์เพลงรักให้เธอทุกวัน y(our) song',
  },
  { date: '27 AUG 2025', title: 'BILLIONAIRE' },
  { date: '01 SEP 2025', title: 'POSSIBILITIES — The First Album', highlight: true },
];

const POSSIBILITIES_TRACKLIST = [
  'Mona Lisa',
  'โคตรชอบเลยอ่ะ (Hey! I Like You)',
  'TRAP U',
  'YES MAN',
  'พูดไม่ฟัง (Comeback No Comeback)',
  'ยิ่งคบยิ่งไม่รัก (Why?)',
  'BANG!',
  'อยากแชร์เพลงรักทุกเพลงให้เธอ อยากแชร์เพลงรักให้เธอทุกวัน y(our) song',
  'BILLIONAIRE',
];

const RELEASES_2026 = [
  { date: '14 JAN 2026', title: 'SWIPE UP' },
  { date: '25 FEB 2026', title: 'แค่อกยังไม่เท่าไหล่ (Not That Bad)' },
  { date: '24 MAR 2026', title: 'Season' },
  { date: '01 APR 2026', title: 'โซ๊ะ เดิ้น (SO DERN)' },
];

const BODY_CLASS =
  'space-y-4 text-[15px] sm:text-base text-[#3D3750] dark:text-[#CFCBE0] leading-[1.9]';

function ChapterHeading({
  label,
  title,
  subtitle,
}: {
  label: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="space-y-1.5">
      <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#6D4AFF] dark:text-[#B9A7FF]">
        {label}
      </p>
      <h2 className="text-xl sm:text-[26px] font-bold tracking-tight text-[#1A1726] dark:text-[#F6F4FB] leading-snug">
        {title}
      </h2>
      {subtitle && (
        <p className="text-xs sm:text-sm font-medium text-[#6C6682] dark:text-[#AAA3C2]">
          {subtitle}
        </p>
      )}
    </header>
  );
}

export function DiceInformationTimeline({ onNavigate }: DiceInformationTimelineProps) {
  const { isEn } = useLanguage();

  return (
    <article className="max-w-3xl mx-auto rounded-3xl border border-white/75 dark:border-white/12 bg-white/82 dark:bg-[#15131E]/82 backdrop-blur-xl backdrop-saturate-150 shadow-[0_20px_50px_-24px_rgba(73,48,168,0.18)] dark:shadow-[0_20px_50px_-24px_rgba(0,0,0,0.65)] px-6 sm:px-10 md:px-12 py-8 sm:py-12 divide-y divide-[#EBE6F5] dark:divide-[#28223A]">
      {/* 01 — ABOUT DICE */}
      <section className="pb-10 space-y-5">
        <ChapterHeading label="01 — ABOUT DICE" title="ทำความรู้จัก DICE" />

        <p className="text-[15px] sm:text-base text-[#3D3750] dark:text-[#CFCBE0] leading-[1.9]">
          <strong className="font-bold text-[#1A1726] dark:text-white">DICE (ไดซ์)</strong>{' '}
          คือศิลปินกลุ่มชายสัญชาติไทยในวงการ T-POP ภายใต้สังกัด{' '}
          <strong className="font-semibold text-[#1A1726] dark:text-white">SONRAY MUSIC</strong>{' '}
          ในเครือ TADA Entertainment ประกอบด้วยสมาชิกทั้งหมด 10 คน ที่มีความแตกต่างทั้งในด้านบุคลิก ความสามารถ ประสบการณ์ และเอกลักษณ์เฉพาะตัว โดยมีจุดเริ่มต้นร่วมกันจากการเป็นเด็กฝึกในโครงการ{' '}
          <strong className="font-semibold text-[#1A1726] dark:text-white">789TRAINEE</strong>{' '}
          และการเข้าร่วมรายการ{' '}
          <strong className="font-semibold text-[#1A1726] dark:text-white">789 SURVIVAL</strong>{' '}
          ก่อนเปิดตัวอย่างเป็นทางการในฐานะ DICE เมื่อวันที่{' '}
          <strong className="font-semibold text-[#1A1726] dark:text-white">19 มีนาคม 2024</strong>
        </p>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#F0ECF8] dark:border-[#241F36]">
          <div>
            <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">สมาชิก</dt>
            <dd className="text-sm font-bold text-[#1A1726] dark:text-[#F6F4FB] mt-0.5">10 คน</dd>
          </div>
          <div>
            <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">ต้นสังกัด</dt>
            <dd className="text-sm font-bold text-[#1A1726] dark:text-[#F6F4FB] mt-0.5">SONRAY MUSIC</dd>
          </div>
          <div>
            <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">วันเดบิวต์</dt>
            <dd className="text-sm font-bold text-[#1A1726] dark:text-[#F6F4FB] mt-0.5">19 มี.ค. 2024</dd>
          </div>
          <div>
            <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">ยูนิตย่อย</dt>
            <dd className="text-sm font-bold text-[#1A1726] dark:text-[#F6F4FB] mt-0.5">BLUE & RED</dd>
          </div>
        </dl>
      </section>

      {/* 02 — THE MEANING OF DICE */}
      <section className="py-10 space-y-5">
        <ChapterHeading label="02 — THE MEANING OF DICE" title="ความหมายและตัวตนของ DICE" />

        <blockquote className="pl-4 border-l-3 border-[#6D4AFF] text-[15px] sm:text-[17px] font-medium text-[#2A2247] dark:text-[#EAE4FF] leading-[1.85]">
          ชื่อ DICE มีความหมายตรงตัวว่า “ลูกเต๋า” ซึ่งเป็นสัญลักษณ์ของความสนุก ความตื่นเต้น ความเป็นไปได้ และการก้าวไปข้างหน้า
        </blockquote>

        <div className={BODY_CLASS}>
          <p>
            ทุกครั้งที่ลูกเต๋าถูกทอยออกไป ไม่มีใครสามารถกำหนดผลลัพธ์ล่วงหน้าได้ แต่ไม่ว่าผลลัพธ์จะออกมาเป็นอย่างไร การทอยลูกเต๋าแต่ละครั้งย่อมเป็นจุดเริ่มต้นของการเคลื่อนที่ไปยังตำแหน่งใหม่เสมอ
          </p>
          <p>
            แนวคิดดังกล่าวสะท้อนถึงเส้นทางของสมาชิกทั้ง 10 คน ที่พร้อมเรียนรู้ ทดลองสิ่งใหม่ และพัฒนาตัวเองผ่านทุกโอกาสที่ได้รับ โดยไม่จำกัดตัวตนของวงไว้กับรูปแบบใดรูปแบบหนึ่ง
          </p>
          <p>
            DICE จึงไม่ได้เป็นเพียงชื่อของศิลปินกลุ่มหนึ่ง แต่ยังเป็นตัวแทนของการเดินทางที่เต็มไปด้วยความเป็นไปได้และการเติบโตอย่างต่อเนื่อง
          </p>
        </div>
      </section>

      {/* 03 — BEFORE THE BEGINNING */}
      <section className="py-10 space-y-5">
        <ChapterHeading
          label="03 — BEFORE THE BEGINNING"
          title="ก่อนจุดเริ่มต้นของ DICE"
          subtitle="BEFORE 2021 — THE INDIVIDUAL JOURNEYS"
        />
        <div className={BODY_CLASS}>
          <p>
            ก่อนที่ชื่อ DICE จะเกิดขึ้น สมาชิกทั้ง 10 คนต่างมีเส้นทางชีวิต ความสนใจ และประสบการณ์ของตัวเอง บางคนเริ่มต้นจากความสนใจด้านการเต้น บางคนมีพื้นฐานด้านดนตรี การร้องเพลง การแสดง หรือการทำกิจกรรมต่าง ๆ ตั้งแต่อายุยังน้อย
          </p>
          <p>
            ในช่วงเวลาดังกล่าว พวกเขายังไม่ได้รู้จักกันทั้งหมด และยังไม่ได้มีเป้าหมายร่วมกันในฐานะศิลปินกลุ่ม แต่ประสบการณ์ที่แต่ละคนได้สะสมมาก่อนเข้าสู่ระบบเด็กฝึก กลายเป็นส่วนหนึ่งของทักษะและเอกลักษณ์ที่นำมาประกอบกันเป็น DICE ในเวลาต่อมา
          </p>
          <p>
            การเริ่มต้นของสมาชิกแต่ละคนไม่ได้เกิดขึ้นพร้อมกัน และไม่ได้มีเส้นทางที่เหมือนกันทั้งหมด ความแตกต่างเหล่านี้จึงเป็นพื้นฐานสำคัญของตัวตนของวงในปัจจุบัน
          </p>
        </div>
      </section>

      {/* 04 — THE TRAINEE ERA */}
      <section className="py-10 space-y-5">
        <ChapterHeading
          label="04 — THE TRAINEE ERA"
          title="จุดเริ่มต้นในฐานะเด็กฝึก"
          subtitle="2021 – 2023"
        />
        <div className={BODY_CLASS}>
          <p>
            การเข้าสู่ระบบเด็กฝึกเป็นช่วงเวลาที่สมาชิกเริ่มพัฒนาทักษะเพื่อเตรียมความพร้อมสำหรับการเป็นศิลปินอย่างจริงจัง โดยมีทั้งการฝึกฝนด้านการร้องเพลง การเต้น การแสดงบนเวที การทำงานร่วมกับผู้อื่น และการพัฒนาบุคลิกภาพ
          </p>
          <p>
            สมาชิกทยอยเข้าสู่ระบบเด็กฝึกในช่วงเวลาที่แตกต่างกัน ก่อนจะกลายเป็นส่วนหนึ่งของกลุ่มเด็กฝึกที่รู้จักกันในชื่อ{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">789TRAINEE</strong>
          </p>
          <p>
            ในปี 2022 โครงการ{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">789 AUDITION</strong>{' '}
            ได้เปิดรับสมัครเพิ่มเติม เพื่อค้นหาเด็กฝึกที่มีศักยภาพในการพัฒนาเป็นศิลปินกลุ่ม ก่อนรวบรวมเด็กฝึกทั้งหมด{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">24 คน</strong> เข้าสู่โครงการ
          </p>
          <p>
            ช่วงเวลาของการเป็นเด็กฝึกไม่ได้มุ่งเน้นเพียงความสามารถเฉพาะบุคคล แต่ยังเป็นการเรียนรู้ถึงความรับผิดชอบ ระเบียบวินัย การปรับตัว และการทำงานร่วมกัน ซึ่งเป็นองค์ประกอบสำคัญของการเป็นศิลปินกลุ่มในอนาคต
          </p>
        </div>
      </section>

      {/* 05 — 789 SURVIVAL */}
      <section className="py-10 space-y-5">
        <ChapterHeading
          label="05 — 789 SURVIVAL"
          title="รายการ 789 SURVIVAL"
          subtitle="26 พฤษภาคม 2023 · ช่องวัน 31"
        />
        <div className={BODY_CLASS}>
          <p>
            วันที่ 26 พฤษภาคม 2023 รายการ{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">789 SURVIVAL</strong>{' '}
            เริ่มออกอากาศอย่างเป็นทางการทางช่องวัน 31 โดยเป็นรายการที่นำเด็กฝึกทั้ง 24 คนมาพัฒนาความสามารถและทดสอบการทำงานร่วมกันผ่านภารกิจต่าง ๆ เพื่อค้นหาศิลปินกลุ่มชายวงแรกของ SONRAY MUSIC
          </p>
          <p>
            รูปแบบของรายการเปิดโอกาสให้เด็กฝึกได้สลับสมาชิกในการทำงานแต่ละภารกิจ ทดลองแนวเพลงและรูปแบบการแสดงที่หลากหลาย รวมถึงเรียนรู้การปรับตัวให้เข้ากับเพื่อนร่วมทีมที่มีความสามารถและบุคลิกแตกต่างกัน
          </p>
          <p>
            นอกจากการแสดงบนเวทีแล้ว การใช้ชีวิตร่วมกันภายใน{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">789HOME</strong>{' '}
            ยังเป็นอีกหนึ่งส่วนสำคัญที่ทำให้เด็กฝึกได้เรียนรู้กันมากขึ้น ทั้งในด้านการทำงาน การฝึกซ้อม และการใช้ชีวิตประจำวัน
          </p>
          <p>
            ตลอดระยะเวลาของรายการ สมาชิกที่ต่อมาได้กลายเป็น DICE ทั้ง 10 คน มีโอกาสแสดงความสามารถและพัฒนาศักยภาพของตัวเองต่อหน้าผู้ชม พร้อมกับเริ่มสร้างความสัมพันธ์กับแฟน ๆ ที่ติดตามและสนับสนุนพวกเขามาตั้งแต่ยังเป็นเด็กฝึก
          </p>
          <p>
            เมื่อการแข่งขันสิ้นสุดลง สมาชิกทั้ง 10 คนไม่ได้เป็นส่วนหนึ่งของรายชื่อศิลปินกลุ่มที่ได้รับเลือกให้เดบิวต์จากรายการ ซึ่งต่อมาได้ก่อตั้งเป็นวง{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              BUS because of you i shine
            </strong>
          </p>
          <p>
            อย่างไรก็ตาม การสิ้นสุดของรายการไม่ได้หมายถึงการสิ้นสุดเส้นทางการเป็นศิลปินของพวกเขา แต่เป็นจุดเปลี่ยนที่นำไปสู่การเดินทางในรูปแบบใหม่
          </p>
        </div>
      </section>

      {/* 06 — THE ROAD TO DEBUT */}
      <section className="py-10 space-y-5">
        <ChapterHeading
          label="06 — THE ROAD TO DEBUT"
          title="เส้นทางก่อนการก่อตั้ง DICE"
          subtitle="AUGUST 2023 – FEBRUARY 2024"
        />
        <div className={BODY_CLASS}>
          <p>
            หลังจากสิ้นสุดรายการ 789 SURVIVAL เด็กฝึกที่ไม่ได้อยู่ในรายชื่อศิลปินกลุ่มแรกยังคงมีโอกาสพัฒนาความสามารถต่อไป โดยในช่วงแรกมีเด็กฝึกที่เหลือจากรายการจำนวน{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">12 คน</strong>
          </p>
          <p>
            ระหว่างการเตรียมความพร้อมสำหรับโครงการศิลปินกลุ่มถัดไป ได้เกิดการเปลี่ยนแปลงจำนวนสมาชิก โดยเพชรและยูวาตานาเบะไม่ได้ร่วมเดินทางต่อในโครงการเดบิวต์ดังกล่าว
          </p>
          <p>
            วันที่{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              29 กุมภาพันธ์ 2024
            </strong>{' '}
            SONRAY MUSIC เปิดเผยแผนการเปิดตัวศิลปินกลุ่มชายวงใหม่จากสมาชิก 789TRAINEE ก่อนที่ชื่อและตัวตนของวงจะได้รับการเปิดเผยในวันถัดมา
          </p>
          <p>
            สมาชิกที่เดินทางมาถึงจุดเริ่มต้นครั้งใหม่นี้ประกอบด้วย{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              มิน, อเล็กซ์, เจย์, อาโป, จีซัง, โอโบ, ชีส, แมดดอค, อ๊อตโต้ และเฟรม
            </strong>
          </p>
          <p>
            ทั้ง 10 คนได้เริ่มต้นการเดินทางร่วมกันในฐานะศิลปินกลุ่มที่มีตัวตนและเส้นทางเป็นของตัวเอง ภายใต้ชื่อ{' '}
            <strong className="font-bold text-[#5B3DF5] dark:text-[#C4B5FD]">DICE</strong>
          </p>
        </div>
      </section>

      {/* 07 — THE BIRTH OF DICE */}
      <section className="py-10 space-y-5">
        <ChapterHeading
          label="07 — THE BIRTH OF DICE"
          title="การเปิดตัวอย่างเป็นทางการ"
          subtitle="01 MARCH 2024"
        />
        <div className={BODY_CLASS}>
          <p>
            วันที่{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              1 มีนาคม 2024
            </strong>{' '}
            ชื่อ DICE ได้รับการเปิดเผยต่อสาธารณะอย่างเป็นทางการ พร้อมการเปิดตัวช่องทางโซเชียลมีเดียของวงและการประกาศกำหนดวันเดบิวต์
          </p>
          <p>
            การเปิดตัวครั้งนี้ถือเป็นจุดเริ่มต้นของ DICE ในฐานะศิลปินกลุ่มชายวงที่สองของ SONRAY MUSIC โดยมีสมาชิกทั้งหมด 10 คน
          </p>
          <p>
            DICE เริ่มสร้างเอกลักษณ์ของวงผ่านแนวคิดที่เชื่อมโยงกับลูกเต๋า การเดินทาง และความเป็นไปได้ พร้อมเปิดพื้นที่ให้สมาชิกแต่ละคนสามารถนำเสนอความสามารถและบุคลิกของตัวเองภายใต้การทำงานร่วมกันของสมาชิกทั้ง 10 คน
          </p>
        </div>
      </section>

      {/* 08 — THE FIRST ROLL */}
      <section className="py-10 space-y-5">
        <ChapterHeading
          label="08 — THE FIRST ROLL"
          title="การเดบิวต์อย่างเป็นทางการ"
          subtitle="19 MARCH 2024 · EMSPHERE"
        />
        <div className={BODY_CLASS}>
          <p>
            วันที่{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              19 มีนาคม 2024
            </strong>{' '}
            DICE เดบิวต์อย่างเป็นทางการด้วยซิงเกิลแรก{' '}
            <strong className="font-bold text-[#5B3DF5] dark:text-[#C4B5FD]">Mona Lisa</strong>{' '}
            พร้อมจัดงาน{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              DICE DEBUT SHOWCASE ณ EMSPHERE
            </strong>
          </p>
          <p>
            Mona Lisa เป็นผลงานที่ใช้เปิดตัว DICE ต่อวงการ T-POP ผ่านการนำเสนอภาพลักษณ์ ดนตรี และการแสดงที่เชื่อมโยงกับแนวคิดด้านศิลปะ
          </p>
          <p>
            ภายในงานเดบิวต์ สมาชิกทั้ง 10 คนได้แสดงผลงานเพลงของตัวเอง พร้อมนำเพลงเดบิวต์ของศิลปิน T-POP รุ่นพี่มาถ่ายทอดผ่านการแสดงในรูปแบบของ DICE
          </p>
          <p>
            วันที่ 19 มีนาคม จึงกลายเป็นวันสำคัญประจำปีของวง และเป็นวันที่ใช้บันทึกการเริ่มต้นเส้นทางของสมาชิกทั้ง 10 คนในฐานะ DICE อย่างเป็นทางการ
          </p>
        </div>
      </section>

      {/* 09 — DICE & PRIZE */}
      <section className="py-10 space-y-5">
        <ChapterHeading
          label="09 — DICE & PRIZE"
          title="ความสัมพันธ์ระหว่าง DICE และ PRIZE"
        />
        <div className={BODY_CLASS}>
          <p>
            <strong className="font-bold text-[#5B3DF5] dark:text-[#C4B5FD]">PRIZE (ไพรซ์)</strong>{' '}
            คือชื่อแฟนคลับอย่างเป็นทางการของ DICE มีความหมายถึงรางวัลและสิ่งที่มีคุณค่า
          </p>
          <p>
            เมื่อ DICE เปรียบเสมือนลูกเต๋าที่ถูกทอยออกไปเพื่อเดินทางข้างหน้า PRIZE ก็เปรียบเสมือนรางวัลอันมีค่าที่อยู่บนเส้นทางการเดินทางนั้น
          </p>
          <p>
            ความสัมพันธ์ระหว่าง DICE และ PRIZE ได้รับการพัฒนาผ่านการสนับสนุน การติดตามผลงาน การเข้าร่วมกิจกรรม และการสร้างความทรงจำร่วมกันในแต่ละช่วงเวลาของวง
          </p>
          <p>
            จากผู้ชมที่เริ่มติดตามสมาชิกตั้งแต่ช่วงการเป็นเด็กฝึก ไปจนถึงผู้ที่ได้รู้จัก DICE ผ่านผลงานเพลงและการแสดงในเวลาต่อมา ทุกคนต่างเป็นส่วนหนึ่งของเรื่องราวที่กำลังเติบโตไปพร้อมกับวง
          </p>
        </div>
      </section>

      {/* 10 — THE FIRST YEAR */}
      <section className="py-10 space-y-6">
        <ChapterHeading
          label="10 — THE FIRST YEAR"
          title="ปีแรกของการเดินทาง"
          subtitle="2024 — ESTABLISHING THE IDENTITY"
        />
        <p className="text-[15px] sm:text-base text-[#3D3750] dark:text-[#CFCBE0] leading-[1.9]">
          ปี 2024 เป็นช่วงเวลาที่ DICE เริ่มสร้างตัวตนในฐานะศิลปิน T-POP อย่างเต็มรูปแบบ ผ่านการเผยแพร่ผลงานเพลง การแสดงสด การเข้าร่วมเทศกาลดนตรี กิจกรรมพบปะแฟนคลับ และการสร้างสรรค์คอนเทนต์ของวง ผลงานในปีแรกนำเสนอความหลากหลายทั้งด้านดนตรี ภาพลักษณ์ และการแสดง เปิดโอกาสให้สมาชิกได้ทดลองบทบาทใหม่ ๆ นอกเหนือจากสิ่งที่เคยแสดงในช่วงการเป็นเด็กฝึก
        </p>

        <ol className="divide-y divide-[#F0ECF8] dark:divide-[#241F36] border-y border-[#F0ECF8] dark:border-[#241F36]">
          {FIRST_YEAR_SINGLES.map((single) => (
            <li
              key={single.title}
              className="py-4 grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-1.5 sm:gap-5"
            >
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#5B3DF5] dark:text-[#B9A7FF] tabular-nums">
                  {single.date}
                </p>
                <p className="text-[11px] uppercase tracking-wider text-[#7A748F] dark:text-[#9D96B5]">
                  {single.tag}
                </p>
              </div>
              <div className="space-y-1">
                <h3 className="text-[15px] sm:text-base font-bold text-[#1A1726] dark:text-[#F6F4FB]">
                  {single.title}
                </h3>
                <p className="text-sm text-[#544E68] dark:text-[#BEB8D2] leading-[1.75]">
                  {single.desc}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 11 — DICE YEAR ONE */}
      <section className="py-10 space-y-5">
        <ChapterHeading
          label="11 — DICE YEAR ONE"
          title="DICE YEAR ONE: Birthday but with DICE"
          subtitle="19 MARCH 2025 · 1ST ANNIVERSARY FANCON · MGI HALL"
        />
        <div className={BODY_CLASS}>
          <p>
            วันที่{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              19 มีนาคม 2025
            </strong>{' '}
            DICE เดินทางมาถึงวันครบรอบหนึ่งปีของการเดบิวต์อย่างเป็นทางการ พร้อมจัดงาน{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              DICE YEAR ONE: Birthday but with DICE — 1ST ANNIVERSARY FANCON
            </strong>{' '}
            ณ MGI HALL
          </p>
          <p>
            งานแฟนคอนครั้งนี้เป็นพื้นที่สำหรับการเฉลิมฉลองและรวบรวมความทรงจำตลอดหนึ่งปีแรกของ DICE และ PRIZE ผ่านการแสดงดนตรี กิจกรรม และการนำเสนอความสามารถของสมาชิกในรูปแบบที่แตกต่างจากการแสดงตามปกติ
          </p>
          <p>
            หนึ่งในองค์ประกอบของงานคือการแสดงเรื่อง{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              DICE ‘Birthday but with Dia…mond’
            </strong>{' '}
            ซึ่งเปิดพื้นที่ให้สมาชิกได้ถ่ายทอดความสามารถด้านการแสดงและการสร้างความบันเทิงนอกเหนือจากบทบาทของการเป็นศิลปินเพลง
          </p>
          <p>
            การครบรอบหนึ่งปีถือเป็นอีกหนึ่งหมุดหมายของการเติบโต จากวันแรกที่สมาชิกทั้ง 10 คนได้เริ่มต้นในฐานะ DICE สู่วันที่วงมีผลงานและความทรงจำร่วมกับ PRIZE เป็นของตัวเอง
          </p>
        </div>
      </section>

      {/* 12 — THE POSSIBILITIES ERA */}
      <section className="py-10 space-y-6">
        <ChapterHeading
          label="12 — THE POSSIBILITIES ERA"
          title="ยุคอัลบั้มเต็มชุดแรก POSSIBILITIES"
          subtitle="2025"
        />
        <p className="text-[15px] sm:text-base text-[#3D3750] dark:text-[#CFCBE0] leading-[1.9]">
          ปีที่สองของ DICE เป็นช่วงเวลาของการขยายขอบเขตทางดนตรี การพัฒนาศักยภาพด้านการแสดง และการเตรียมความพร้อมสำหรับหมุดหมายสำคัญอย่างอัลบั้มและคอนเสิร์ตเต็มรูปแบบครั้งแรก สมาชิกเริ่มมีประสบการณ์ในการทำงานในฐานะศิลปินมากขึ้น พร้อมนำเสนอผลงานที่สะท้อนความหลากหลายทางอารมณ์และรูปแบบดนตรี
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-[#E3DCFA] dark:border-[#342B52] text-xs font-bold text-[#5B3DF5] dark:text-[#B9A7FF]">
                <th className="py-2.5 pr-4 whitespace-nowrap w-[140px]">วันที่เผยแพร่</th>
                <th className="py-2.5">ผลงาน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECF8] dark:divide-[#241F36] text-sm">
              {RELEASES_2025.map((row) => (
                <tr
                  key={row.date}
                  className={
                    row.highlight
                      ? 'font-bold text-[#4930A8] dark:text-[#E2D9FF]'
                      : 'text-[#242034] dark:text-[#E8E4F5]'
                  }
                >
                  <td className="py-3 pr-4 whitespace-nowrap tabular-nums text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                    {row.date}
                  </td>
                  <td className="py-3 leading-relaxed">{row.title}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pt-5 border-t border-[#F0ECF8] dark:border-[#241F36] space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF] dark:text-[#B9A7FF]">
                The First Album · 01 September 2025 · 9 Tracks
              </p>
              <h3 className="text-lg sm:text-xl font-bold text-[#1A1726] dark:text-white mt-0.5">
                POSSIBILITIES
              </h3>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/works/albums')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B3DF5] dark:text-[#C4B5FD] hover:underline cursor-pointer"
              >
                <span>{isEn ? 'View Albums' : 'ดูหน้าอัลบั้ม'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <p className="text-sm text-[#544E68] dark:text-[#BEB8D2] leading-[1.75]">
            อัลบั้มที่รวบรวมผลงานจากการเดินทางในช่วงแรกของ DICE และสะท้อนถึงความเป็นไปได้ทางดนตรีของสมาชิกทั้ง 10 คน
          </p>

          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 text-sm pt-1">
            {POSSIBILITIES_TRACKLIST.map((track, idx) => (
              <li
                key={track}
                className="flex items-start gap-2.5 py-1 text-[#2A253A] dark:text-[#EAE6F7]"
              >
                <span className="w-5 text-xs font-bold text-[#6D4AFF] dark:text-[#B9A7FF] tabular-nums shrink-0 mt-1">
                  {idx + 1}.
                </span>
                <span className="leading-relaxed">{track}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 13 — THE FIRST CONCERT */}
      <section className="py-10 space-y-5">
        <ChapterHeading
          label="13 — THE FIRST CONCERT"
          title="คอนเสิร์ตเต็มรูปแบบครั้งแรกของ DICE"
          subtitle="06 SEPTEMBER 2025 · THUNDER DOME เมืองทองธานี"
        />

        <p className="pl-4 border-l-3 border-[#6D4AFF] text-[15px] sm:text-base font-bold text-[#2A2247] dark:text-[#EAE4FF]">
          DICE THE FIRST CONCERT : THE MYSTIC ROLL Presented by Gangnam Clinic
        </p>

        <div className={BODY_CLASS}>
          <p>
            วันที่{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              6 กันยายน 2025
            </strong>{' '}
            DICE จัดคอนเสิร์ตเต็มรูปแบบครั้งแรก ณ{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              THUNDER DOME เมืองทองธานี
            </strong>
          </p>
          <p>
            THE MYSTIC ROLL เป็นหมุดหมายสำคัญของวงที่เปิดโอกาสให้สมาชิกทั้ง 10 คนได้ถ่ายทอดศักยภาพในฐานะศิลปินผ่านเวทีคอนเสิร์ตของตัวเองอย่างเต็มรูปแบบ
          </p>
          <p>
            การแสดงภายในคอนเสิร์ตเป็นการรวบรวมผลงานและประสบการณ์ที่สมาชิกได้สะสมมาตลอดเส้นทาง ตั้งแต่การเป็นเด็กฝึก การเดบิวต์ ไปจนถึงการมีอัลบั้มแรกเป็นของตัวเอง
          </p>
          <p>
            คอนเสิร์ตครั้งนี้จึงเป็นทั้งพื้นที่แสดงความสามารถของ DICE และพื้นที่แห่งความทรงจำร่วมกันระหว่างวงกับ PRIZE ซึ่งได้เดินทางมาถึงอีกหนึ่งหมุดหมายสำคัญด้วยกัน
          </p>
        </div>
      </section>

      {/* 15 — DICE YEAR TWO */}
      <section className="py-10 space-y-6">
        <ChapterHeading
          label="15 — DICE YEAR TWO"
          title="ก้าวสู่ปี 2026"
          subtitle="2026"
        />
        <div className={BODY_CLASS}>
          <p>
            ปี 2026 เป็นช่วงเวลาของการเปลี่ยนแปลงและการขยายขอบเขตการทำงานของ DICE ทั้งในด้านดนตรี การบริหารบทบาทภายในวง ภาพลักษณ์ และการนำเสนอศักยภาพของสมาชิกในรูปแบบใหม่
          </p>
          <p>
            หลังจากผ่านการทำงานในฐานะศิลปินมาเป็นระยะเวลาสองปี DICE ยังคงพัฒนาผลงานอย่างต่อเนื่อง พร้อมเปิดพื้นที่ให้สมาชิกได้แสดงความสามารถที่หลากหลายมากยิ่งขึ้น
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-bold text-[#1A1726] dark:text-[#F6F4FB]">
            ผลงานเพลงในช่วงต้นปี 2026
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-[#E3DCFA] dark:border-[#342B52] text-xs font-bold text-[#5B3DF5] dark:text-[#B9A7FF]">
                  <th className="py-2.5 pr-4 whitespace-nowrap w-[140px]">วันที่เผยแพร่</th>
                  <th className="py-2.5">ผลงาน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECF8] dark:divide-[#241F36] text-sm">
                {RELEASES_2026.map((row) => (
                  <tr key={row.date} className="text-[#242034] dark:text-[#E8E4F5]">
                    <td className="py-3 pr-4 whitespace-nowrap tabular-nums text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                      {row.date}
                    </td>
                    <td className="py-3 leading-relaxed">{row.title}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 16 — A NEW IDENTITY */}
      <section className="py-10 space-y-5">
        <ChapterHeading
          label="16 — A NEW IDENTITY"
          title="การเปลี่ยนแปลงภาพลักษณ์ของ DICE"
          subtitle="16 กรกฎาคม 2026"
        />

        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-[#4B4561] dark:text-[#C5C0D8]">
          <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-300">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            แดง (DICERED)
          </span>
          <span aria-hidden="true">+</span>
          <span className="inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-300">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            น้ำเงิน (DICEBLUE)
          </span>
          <span aria-hidden="true">=</span>
          <span className="inline-flex items-center gap-1.5 text-[#5B3DF5] dark:text-[#C4B5FD]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#6D4AFF]" />
            ม่วง (DICE)
          </span>
        </div>

        <div className={BODY_CLASS}>
          <p>
            วันที่{' '}
            <strong className="font-semibold text-[#1A1726] dark:text-white">
              16 กรกฎาคม 2026
            </strong>{' '}
            DICE เปิดตัวอัตลักษณ์ใหม่ของวง พร้อมประกาศการทำงานในรูปแบบยูนิตย่อยเป็นครั้งแรก
          </p>
          <p>
            อัตลักษณ์ใหม่ยังคงรักษาแนวคิดหลักที่เกี่ยวข้องกับลูกเต๋าและการเคลื่อนไหว โดยนำมาพัฒนาให้สะท้อนถึงการเติบโตและทิศทางการทำงานในช่วงถัดไป
          </p>
          <p>
            สีม่วงถูกนำมาใช้เป็นส่วนหนึ่งของภาพลักษณ์ใหม่ โดยเกิดจากการผสมผสานระหว่างสีแดงและสีน้ำเงิน ซึ่งเป็นสีตัวแทนของยูนิตย่อยทั้งสอง
          </p>
          <p>
            การเปลี่ยนแปลงครั้งนี้ไม่ได้เป็นการแทนที่ตัวตนเดิมของ DICE แต่เป็นการขยายพื้นที่ในการนำเสนอความสามารถของสมาชิกทั้ง 10 คน ผ่านแนวทางดนตรีและภาพลักษณ์ที่หลากหลายมากขึ้น
          </p>
        </div>
      </section>

      {/* 17 — TWO COLORS, ONE DICE */}
      <section className="pt-10 space-y-8">
        <div className="space-y-4">
          <ChapterHeading
            label="17 — TWO COLORS, ONE DICE"
            title="สองสีสัน ภายใต้ตัวตนเดียวกัน"
          />
          <p className="text-[15px] sm:text-base text-[#3D3750] dark:text-[#CFCBE0] leading-[1.9]">
            การเปิดตัว{' '}
            <strong className="font-semibold text-rose-600 dark:text-rose-300">DICERED</strong>{' '}
            และ{' '}
            <strong className="font-semibold text-sky-600 dark:text-sky-300">DICEBLUE</strong>{' '}
            เป็นการเพิ่มรูปแบบการทำงานของ DICE ผ่านยูนิตย่อยจำนวนสองยูนิต ยูนิตละ 5 สมาชิก โดยแต่ละยูนิตมีแนวทางการนำเสนอผลงานและเอกลักษณ์เฉพาะตัว
          </p>
        </div>

        {/* DICEBLUE */}
        <div className="pt-6 border-t-2 border-sky-400/70 space-y-4">
          <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300">
            <Snowflake className="w-5 h-5 shrink-0" />
            <h3 className="text-lg sm:text-xl font-bold">DICEBLUE</h3>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm border-y border-[#F0ECF8] dark:border-[#241F36] py-3.5">
            <div>
              <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">Members</dt>
              <dd className="font-semibold text-[#1A1726] dark:text-[#F6F4FB]">
                ALEX, JAY, JISANG, OBO, CHEESE
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">Debut</dt>
              <dd className="font-semibold text-[#1A1726] dark:text-[#F6F4FB]">22 July 2026</dd>
            </div>
            <div>
              <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">Debut Single</dt>
              <dd className="font-semibold text-[#1A1726] dark:text-[#F6F4FB]">ลองกอด (smoke)</dd>
            </div>
            <div>
              <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">Representative Color</dt>
              <dd className="font-semibold text-sky-600 dark:text-sky-300">Blue</dd>
            </div>
          </dl>

          <div className={BODY_CLASS}>
            <p>
              DICEBLUE เป็นยูนิตที่นำเสนออีกด้านของ DICE ผ่านภาพลักษณ์ที่มีความผ่อนคลายและแนวทางดนตรีที่เปิดพื้นที่ให้กับการถ่ายทอดอารมณ์และความรู้สึก
            </p>
            <p>
              วันที่ 22 กรกฎาคม 2026 DICEBLUE เปิดตัวด้วยซิงเกิลแรก{' '}
              <strong className="font-semibold text-[#1A1726] dark:text-white">
                ลองกอด (smoke)
              </strong>{' '}
              ก่อนนำเสนอความสดใสและความขี้เล่นผ่านซิงเกิลที่สอง{' '}
              <strong className="font-semibold text-[#1A1726] dark:text-white">
                รอ SIS (TER)
              </strong>{' '}
              ซึ่งเผยแพร่บนแพลตฟอร์มสตรีมมิงเมื่อวันที่ 8 ตุลาคม 2026 และเผยแพร่มิวสิกวิดีโอเมื่อวันที่ 21 ตุลาคม 2026
            </p>
            <p>
              ผลงานดังกล่าวเป็นการขยายตัวตนทางดนตรีของสมาชิกทั้ง 5 คน พร้อมสร้างพื้นที่สำหรับการนำเสนอความสามารถที่แตกต่างจากการทำงานในรูปแบบสมาชิกเต็มวง
            </p>
          </div>
        </div>

        {/* DICERED */}
        <div className="pt-6 border-t-2 border-rose-400/70 space-y-4">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
            <Flame className="w-5 h-5 shrink-0" />
            <h3 className="text-lg sm:text-xl font-bold">DICERED</h3>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm border-y border-[#F0ECF8] dark:border-[#241F36] py-3.5">
            <div>
              <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">Members</dt>
              <dd className="font-semibold text-[#1A1726] dark:text-[#F6F4FB]">
                MIN, APO, MADDOC, OTTO, FRAME
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">Debut</dt>
              <dd className="font-semibold text-[#1A1726] dark:text-[#F6F4FB]">22 August 2026</dd>
            </div>
            <div>
              <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">Debut Single</dt>
              <dd className="font-semibold text-[#1A1726] dark:text-[#F6F4FB]">
                ล็อกเป้า (LOCK PAO)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#736D88] dark:text-[#9F98B8]">Representative Color</dt>
              <dd className="font-semibold text-rose-600 dark:text-rose-300">Red</dd>
            </div>
          </dl>

          <div className={BODY_CLASS}>
            <p>
              DICERED เป็นยูนิตที่นำเสนอพลังงาน ความมั่นใจ และความสนุกสนานผ่านแนวทางดนตรีและการแสดงที่มีเอกลักษณ์เฉพาะตัว
            </p>
            <p>
              วันที่ 22 สิงหาคม 2026 DICERED เปิดตัวอย่างเป็นทางการด้วยซิงเกิลแรก{' '}
              <strong className="font-semibold text-[#1A1726] dark:text-white">
                ล็อกเป้า (LOCK PAO)
              </strong>{' '}
              ก่อนเผยแพร่ซิงเกิลที่สอง{' '}
              <strong className="font-semibold text-[#1A1726] dark:text-white">
                สอนที (Teach Me)
              </strong>{' '}
              ร่วมกับศิลปิน{' '}
              <strong className="font-semibold text-[#1A1726] dark:text-white">GALCHANIE</strong>{' '}
              ในเดือนพฤศจิกายน 2026
            </p>
            <p>
              การทำงานในรูปแบบยูนิตเปิดโอกาสให้สมาชิกทั้ง 5 คนได้ทดลองแนวทางการแสดงและการถ่ายทอดผลงานในรูปแบบใหม่ ควบคู่ไปกับการทำงานในฐานะสมาชิก DICE
            </p>
          </div>
        </div>

        {/* Global Expansion */}
        <div className="pt-8 border-t border-[#EBE6F5] dark:border-[#28223A] space-y-4">
          <h3 className="text-lg sm:text-xl font-bold text-[#1A1726] dark:text-[#F6F4FB]">
            การเติบโตสู่ผู้ฟังระดับนานาชาติ
          </h3>
          <div className={BODY_CLASS}>
            <p>
              จากการเริ่มต้นในฐานะศิลปิน T-POP ในประเทศไทย DICE ได้ขยายพื้นที่การทำงานและการเข้าถึงผู้ฟังผ่านแพลตฟอร์มดิจิทัล การเผยแพร่ผลงานเพลง และกิจกรรมที่เชื่อมโยงกับผู้ติดตามจากต่างประเทศ
            </p>
            <p>
              การเติบโตของฐานผู้ติดตามในระดับนานาชาติเป็นอีกหนึ่งองค์ประกอบที่เปิดโอกาสให้ DICE สามารถนำเสนอผลงานเพลงภาษาไทยและการแสดงของศิลปิน T-POP ไปยังผู้ชมที่มีความหลากหลายทางภาษาและวัฒนธรรม
            </p>
            <p>
              ในปี <strong className="font-semibold text-[#1A1726] dark:text-white">2026</strong>{' '}
              มีการเปิดเผยแผนการเดินทางไปแสดงในต่างประเทศ โดยมี{' '}
              <strong className="font-semibold text-[#1A1726] dark:text-white">เวียดนาม</strong>{' '}
              เป็นจุดหมายหนึ่งของการขยายเส้นทางการแสดงของวง ก่อนที่ในช่วงปลายปีจะมีการประกาศกิจกรรมเพิ่มเติมในภูมิภาค{' '}
              <strong className="font-semibold text-[#1A1726] dark:text-white">
                อเมริกาเหนือและลาตินอเมริกา
              </strong>{' '}
              สำหรับปี{' '}
              <strong className="font-semibold text-[#1A1726] dark:text-white">2027</strong>
            </p>
          </div>
        </div>
      </section>
    </article>
  );
}
