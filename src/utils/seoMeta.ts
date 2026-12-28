export interface RouteSeoMeta {
  title: string;
  description: string;
  h1: string;
  lead: string;
  pageType: string;
  canonicalPath: string;
  breadcrumbLabel: string;
  parentPath?: string;
  noIndex?: boolean;
  ogType?: 'website' | 'article';
  ogImage?: string;
}

export interface PrimarySitelinkItem {
  path: string;
  navLabel: string;
  schemaName: string;
  description: string;
}

export const HOME_DEFAULT_TITLE =
  'PRIZE FOR DICE | HOME';

export const HOME_DEFAULT_DESCRIPTION =
  'เว็บไซต์แฟนคลับ PRIZE FOR DICE รวบรวมตารางงาน DICE (#DICESCHEDULE) ประวัติสมาชิกทั้ง 10 คน ผลงานเพลง และข้อมูลวงไดซ์ (SONRAY MUSIC)';

export const PRIMARY_SITELINK_ITEMS: PrimarySitelinkItem[] = [
  {
    path: '/schedule',
    navLabel: 'Schedule | ตารางงาน DICE',
    schemaName: 'ตารางงาน DICE (#DICESCHEDULE)',
    description: 'อัปเดตตารางงาน DICE งานเปิด งานปิด คอนเสิร์ต และรายการออกอากาศของวงไดซ์',
  },
  {
    path: '/dice/members',
    navLabel: 'DICE Members | สมาชิก 10 คน',
    schemaName: 'สมาชิกวง DICE ทั้ง 10 คน',
    description: 'ประวัติ ข้อมูล และช่องทางติดตามสมาชิกวง DICE ทั้ง 10 คน (SONRAY MUSIC)',
  },
  {
    path: '/works',
    navLabel: 'Works | ผลงานเพลงและอัลบั้ม',
    schemaName: 'Works & Discography | ผลงานเพลง DICE',
    description: 'รวมผลงานเพลง อัลบั้ม POSSIBILITIES และซิงเกิลยูนิต DICEBLUE / DICERED',
  },
  {
    path: '/prize-guide',
    navLabel: "P'PRIZE Guide | คู่มือแฟนคลับ",
    schemaName: "P'PRIZE Guide | คู่มือแฟนคลับ DICE",
    description: 'คู่มือเริ่มต้นติดตามวง DICE สำหรับแฟนคลับใหม่และช่องทาง Official',
  },
  {
    path: '/about',
    navLabel: 'About Website | เกี่ยวกับเว็บ',
    schemaName: 'About Website | เกี่ยวกับ PRIZE FOR DICE',
    description: 'ข้อมูลความเป็นมาและเจตนารมณ์ของเว็บไซต์แฟนคลับ PRIZE FOR DICE',
  },
  {
    path: '/contact',
    navLabel: 'Contact | ติดต่อทีมงาน',
    schemaName: 'Contact | ติดต่อ PRIZE FOR DICE',
    description: 'ช่องทางติดต่อผู้ดูแลเว็บไซต์แฟนคลับ PRIZE FOR DICE',
  },
];

export function normalizeSeoPath(rawPath: string): string {
  const clean = (rawPath || '/').split('?')[0].trim() || '/';
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function slugifySeoSlug(input: string, fallbackPrefix = 'item'): string {
  const ascii = (input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0E00-\u0E7F]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return ascii || `${fallbackPrefix}-${Date.now()}`;
}

export function truncateSeoText(text: string, maxLen: number): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean || clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(10, maxLen - 1)).trim()}…`;
}


export interface DynamicScheduleMetaInput {
  id: string;
  title: string;
  date?: string;
  timeDisplay?: string;
  location?: string;
  relatedArtist?: string;
  description?: string;
  posterImage?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export function buildScheduleItemSeoMeta(item: DynamicScheduleMetaInput): RouteSeoMeta {
  const datePart = item.date ? ` (${item.date})` : '';
  const baseTitle = item.seoTitle?.trim()
    ? item.seoTitle.trim()
    : `${truncateSeoText(item.title, 52)}${datePart} | SCHEDULE | PRIZE FOR DICE`;
  const locationPart = item.location && item.location !== '-' ? ` สถานที่: ${item.location}` : '';
  const timePart = item.timeDisplay ? ` เวลา ${item.timeDisplay}` : '';
  const artistPart = item.relatedArtist ? ` ศิลปิน: ${item.relatedArtist}` : '';
  const autoDesc = `ตารางงาน DICE วันที่ ${item.date || ''}${timePart} — ${item.title}${locationPart}${artistPart}`.trim();
  const rawDesc = item.seoDescription?.trim() || item.description?.trim() || autoDesc;
  return {
    title: baseTitle,
    description: truncateSeoText(rawDesc, 160),
    h1: `${item.title} — ตารางงาน DICE (${item.date || 'TBA'})`,
    lead: truncateSeoText(item.description?.trim() || autoDesc, 220),
    pageType: 'WebPage',
    canonicalPath: `/schedule/${encodeURIComponent(item.id)}`,
    breadcrumbLabel: truncateSeoText(item.title, 40),
    parentPath: '/schedule',
    ogType: 'website',
    ogImage: item.posterImage?.trim() || undefined,
  };
}

export function getRouteSeoMeta(rawPath: string, isNotFound = false): RouteSeoMeta {
  const pathname = normalizeSeoPath(rawPath);

  if (isNotFound) {
    return {
      title: 'ไม่พบหน้าที่ต้องการ (404) — PRIZE FOR DICE',
      description: 'ไม่พบหน้าที่คุณต้องการบนเว็บไซต์แฟนคลับ PRIZE FOR DICE (prizefordice.com)',
      h1: '404 — ไม่พบหน้าที่ต้องการ (Page Not Found)',
      lead: 'ลิงก์หรือเส้นทางที่คุณเปิดไม่มีอยู่ในระบบ กรุณากลับสู่หน้าหลักหรือเลือกหมวดหมู่ที่ต้องการ',
      pageType: 'WebPage',
      canonicalPath: pathname,
      breadcrumbLabel: '404 Not Found',
      noIndex: true,
    };
  }

  if (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/forgot-password' ||
    pathname === '/dashboard' ||
    pathname === '/account'
  ) {
    const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
    return {
      title: isAdmin ? 'Admin | PRIZE FOR DICE' : 'Member Account | PRIZE FOR DICE',
      description: 'พื้นที่จัดการบัญชีและระบบหลังบ้านสำหรับสมาชิกและผู้ดูแล PRIZE FOR DICE',
      h1: isAdmin ? 'ระบบจัดการเว็บไซต์ PRIZE FOR DICE' : 'บัญชีสมาชิก PRIZE FOR DICE',
      lead: 'พื้นที่สำหรับเข้าสู่ระบบและจัดการข้อมูลบัญชีบน prizefordice.com',
      pageType: 'WebPage',
      canonicalPath: pathname,
      breadcrumbLabel: isAdmin ? 'Admin' : 'Account',
      noIndex: true,
    };
  }

  switch (pathname) {
    case '/':
      return {
        title: HOME_DEFAULT_TITLE,
        description: HOME_DEFAULT_DESCRIPTION,
        h1: 'PRIZE FOR DICE — รวมตารางงาน ผลงาน และข้อมูลวง DICE โดยแฟนคลับ',
        lead: 'พื้นที่แฟนคลับอิสระสำหรับติดตามวง DICE (ไดซ์) ค่าย SONRAY MUSIC ทั้งตารางงาน #DICESCHEDULE ผลงานเพลง คลังภาพ และประวัติสมาชิกทั้ง 10 คน',
        pageType: 'WebPage',
        canonicalPath: '/',
        breadcrumbLabel: 'Home',
      };
    case '/about':
      return {
        title: 'ABOUT WEBSITE | PRIZE FOR DICE',
        description:
          'ทำความรู้จักเว็บไซต์ PRIZE FOR DICE เว็บไซต์แฟนคลับอิสระของวง DICE (ไดซ์) ค่าย SONRAY MUSIC ที่รวบรวมข่าว ตารางงาน ผลงาน และข้อมูลสมาชิกทั้ง 10 คน',
        h1: 'เกี่ยวกับเว็บไซต์แฟนคลับ PRIZE FOR DICE',
        lead: 'เว็บไซต์ที่จัดทำขึ้นโดยแฟนคลับเพื่อประชาสัมพันธ์ข่าวสาร ตารางงาน #DICESCHEDULE ผลงานเพลง คลังภาพ และข้อมูลวง DICE ให้แฟนคลับและผู้สนใจรู้จัก DICE มากขึ้น',
        pageType: 'AboutPage',
        canonicalPath: '/about',
        breadcrumbLabel: 'About Website',
      };
    case '/contact':
      return {
        title: 'CONTACT | PRIZE FOR DICE',
        description:
          'ช่องทางติดต่อผู้ดูแลเว็บไซต์แฟนคลับ PRIZE FOR DICE สำหรับแจ้งแก้ไขข้อมูลข่าว ตารางงาน แจ้งปัญหาการใช้งาน หรือส่งข้อเสนอแนะ',
        h1: 'ติดต่อทีมงาน PRIZE FOR DICE (Contact)',
        lead: 'สอบถาม แจ้งปัญหาการใช้งานเว็บไซต์ หรือส่งข้อมูลเพิ่มเติมถึงผู้ดูแล PRIZE FOR DICE ได้ทางอีเมลและช่องทางทางการของเรา',
        pageType: 'ContactPage',
        canonicalPath: '/contact',
        breadcrumbLabel: 'Contact',
      };
    case '/terms':
    case '/terms-of-service':
      return {
        title: 'TERMS | PRIZE FOR DICE',
        description:
          'ข้อกำหนดและเงื่อนไขการใช้งานเว็บไซต์แฟนคลับ PRIZE FOR DICE (prizefordice.com) และกติกาการแบ่งปันสื่อในคลังภาพวง DICE',
        h1: 'ข้อกำหนดการใช้งาน (Terms of Service)',
        lead: 'เงื่อนไขการใช้งานแพลตฟอร์มแฟนคลับอิสระ prizefordice.com และแนวทางการอัปโหลดภาพถ่ายในคลังแกลเลอรี่',
        pageType: 'WebPage',
        canonicalPath: '/terms',
        breadcrumbLabel: 'Terms of Service',
      };
    case '/privacy':
    case '/privacy-policy':
      return {
        title: 'PRIVACY POLICY | PRIZE FOR DICE',
        description:
          'นโยบายความเป็นส่วนตัวและการคุ้มครองข้อมูลส่วนบุคคลสำหรับสมาชิกและผู้เข้าชมเว็บไซต์ PRIZE FOR DICE (prizefordice.com)',
        h1: 'นโยบายความเป็นส่วนตัว (Privacy Policy)',
        lead: 'รายละเอียดการเก็บรวบรวม ใช้ และคุ้มครองข้อมูลของสมาชิกบนเว็บไซต์ prizefordice.com',
        pageType: 'WebPage',
        canonicalPath: '/privacy',
        breadcrumbLabel: 'Privacy Policy',
      };
    case '/disclaimer':
      return {
        title: 'DISCLAIMER | PRIZE FOR DICE',
        description:
          'คำชี้แจงสถานะเว็บไซต์แฟนคลับอิสระ PRIZEFORDICE.COM สิทธิ์ในทรัพย์สินทางปัญญา ความถูกต้องของข้อมูล การไม่แสวงหากำไร และข้อจำกัดความรับผิดชอบ',
        h1: 'ข้อจำกัดความรับผิดชอบ (Disclaimer)',
        lead: 'PRIZEFORDICE.COM เป็นเว็บไซต์แฟนคลับอิสระสำหรับสนับสนุนวง DICE โดยไม่เกี่ยวข้องอย่างเป็นทางการกับต้นสังกัด SONRAY MUSIC และไม่แสวงหากำไร',
        pageType: 'WebPage',
        canonicalPath: '/disclaimer',
        breadcrumbLabel: 'Disclaimer',
      };
    case '/copyright':
    case '/copyright-policy':
      return {
        title: 'COPYRIGHT | PRIZE FOR DICE',
        description:
          'นโยบายลิขสิทธิ์ของ PRIZEFORDICE.COM คำชี้แจงสถานะเว็บไซต์แฟนคลับอิสระไม่แสวงหากำไร การให้เครดิตเจ้าของสิทธิ์ และขั้นตอนแจ้งลบเนื้อหา',
        h1: 'นโยบายลิขสิทธิ์และทรัพย์สินทางปัญญา (Copyright Policy)',
        lead: 'คำชี้แจงเรื่องสิทธิ์ในภาพถ่าย วิดีโอ ชื่อศิลปิน และผลงานของบุคคลที่สาม รวมถึงช่องทางติดต่อสำหรับเจ้าของลิขสิทธิ์บน PRIZEFORDICE.COM',
        pageType: 'WebPage',
        canonicalPath: '/copyright',
        breadcrumbLabel: 'Copyright Policy',
      };
    case '/apps':
    case '/app':
      return {
        title: 'APPS | PRIZE FOR DICE',
        description:
          'ดาวน์โหลดและติดตั้งแอป PRIZE FOR DICE สำหรับ iPhone, iPad, Android และคอมพิวเตอร์ ใช้งานเต็มจอเหมือนแอปจริง ฟรี ไม่เปลืองพื้นที่เครื่อง',
        h1: 'ดาวน์โหลดแอป PRIZE FOR DICE',
        lead: 'ติดตั้งแอป PRIZE FOR DICE บนหน้าจอโฮมเพื่อติดตามตารางงาน ผลงาน และอัปเดตของ DICE แบบเต็มจอ',
        pageType: 'WebPage',
        canonicalPath: '/apps',
        breadcrumbLabel: 'Apps',
      };
    case '/help':
      return {
        title: 'HELP & FAQ | PRIZE FOR DICE',
        description:
          'คู่มือการใช้งานเว็บไซต์ PRIZE FOR DICE วิธีบันทึกตารางงาน DICE ลงปฏิทิน การติดตั้งแอป และคำถามที่พบบ่อยสำหรับแฟนคลับ',
        h1: 'ศูนย์ช่วยเหลือและคำถามที่พบบ่อย (Help & FAQ)',
        lead: 'รวมคำตอบและวิธีใช้งานปฏิทินตารางงาน #DICESCHEDULE คลังภาพ Gallery ระบบสมาชิก และการติดตั้งแอป',
        pageType: 'FAQPage',
        canonicalPath: '/help',
        breadcrumbLabel: 'Help & FAQ',
      };
    case '/status':
      return {
        title: 'SYSTEM STATUS | PRIZE FOR DICE',
        description:
          'ตรวจสอบสถานะความพร้อมใช้งานของเว็บไซต์ PRIZE FOR DICE ระบบสมาชิก คลังภาพ Gallery และ A Little Galaxy for DICE แบบเรียลไทม์',
        h1: 'สถานะเว็บไซต์ PRIZE FOR DICE (System Status)',
        lead: 'ตรวจสอบความพร้อมใช้งานของ API ระบบสมาชิก คลังข้อมูล และ A Little Galaxy for DICE',
        pageType: 'WebPage',
        canonicalPath: '/status',
        breadcrumbLabel: 'System Status',
      };
    case '/schedule':
      return {
        title: 'SCHEDULE | PRIZE FOR DICE',
        description:
          'เช็กตารางงานวง DICE (#DICESCHEDULE) ครบทุกงานเปิด งานปิด รายการทีวี คอนเสิร์ต และไลฟ์สตรีม พร้อมเวลา สถานที่ และรายชื่อสมาชิกที่เข้าร่วม',
        h1: 'ตารางงานวง DICE (#DICESCHEDULE)',
        lead: 'ติดตามกำหนดการอีเวนต์ งานเปิด งานปิด รายการออกอากาศ และตารางงานทั้งหมดของวง DICE (SONRAY MUSIC) ในปฏิทินเดียว',
        pageType: 'CollectionPage',
        canonicalPath: '/schedule',
        breadcrumbLabel: 'ตารางงาน DICE',
      };
    case '/works':
      return {
        title: 'WORK | PRIZE FOR DICE',
        description:
          'รวมผลงานเพลงและอัลบั้มทั้งหมดของวง DICE ค่าย SONRAY MUSIC ทั้งอัลบั้ม POSSIBILITIES, DICE 1st Single Album 2 และยูนิต DICEBLUE / DICERED',
        h1: 'ผลงานเพลงและอัลบั้มของวง DICE (Works & Discography)',
        lead: 'สำรวจสตูดิโออัลบั้ม POSSIBILITIES (9 เพลง), DICE 1st Single Album 2 และซิงเกิลจากยูนิต DICEBLUE / DICERED พร้อมลิงก์ฟังเพลง Official',
        pageType: 'CollectionPage',
        canonicalPath: '/works',
        breadcrumbLabel: 'ผลงานเพลง DICE',
      };
    case '/works/music':
      return {
        title: 'ALL SONG | PRIZE FOR DICE',
        description:
          'ฟังและดูรายชื่อซิงเกิลทั้งหมดของวง DICE ตั้งแต่ Mona Lisa ถึงเพลงล่าสุดและยูนิต DICEBLUE / DICERED พร้อมลิงก์สตรีมมิงทางการ',
        h1: 'เพลงและซิงเกิลทั้งหมดของ DICE (All Songs)',
        lead: 'รวมเพลงทุกซิงเกิลของวง DICE ค่าย SONRAY MUSIC และยูนิตย่อย พร้อมลิงก์รับฟังและรับชม MV อย่างเป็นทางการ',
        pageType: 'CollectionPage',
        canonicalPath: '/works/music',
        breadcrumbLabel: 'All Songs',
        parentPath: '/works',
      };
    case '/works/albums':
      return {
        title: 'ALBUMS | PRIZE FOR DICE',
        description:
          'รายละเอียดอัลบั้ม POSSIBILITIES, DICE 1st Single Album 2 และยูนิตพิเศษ DICEBLUE / DICERED ของวง DICE พร้อมรายชื่อแทร็กครบทุกเพลง',
        h1: 'อัลบั้มและยูนิตของวง DICE (Albums & Units)',
        lead: 'รวบรวมข้อมูลสตูดิโออัลบั้ม ซิงเกิลอัลบั้ม และโปรเจกต์ยูนิต DICEBLUE / DICERED ของ DICE',
        pageType: 'CollectionPage',
        canonicalPath: '/works/albums',
        breadcrumbLabel: 'Albums & Units',
        parentPath: '/works',
      };
    case '/dice':
      return {
        title: 'DICE | PRIZE FOR DICE',
        description:
          'ทำความรู้จักวง DICE (ไดซ์) บอยกรุ๊ป T-Pop 10 สมาชิกภายใต้สังกัด SONRAY MUSIC (TADA Entertainment) เดบิวต์ 19 มีนาคม 2567 พร้อมสมาชิก ผลงาน และข้อมูลวง',
        h1: 'ทำความรู้จักวง DICE (ไดซ์) — SONRAY MUSIC',
        lead: 'ศูนย์รวมข้อมูลวง DICE บอยกรุ๊ป T-Pop 10 คนจากรายการ 789 SURVIVAL สู่การเดบิวต์ภายใต้ SONRAY MUSIC',
        pageType: 'ProfilePage',
        canonicalPath: '/dice',
        breadcrumbLabel: 'รู้จักวง DICE',
      };
    case '/dice/members':
      return {
        title: 'MEMBERS | PRIZE FOR DICE',
        description:
          'ประวัติสมาชิกวง DICE ทั้ง 10 คน: MIN (มิน), ALEX (อเล็กซ์), JAY (เจย์), APO (อาโป), JISANG (จีซัง), OBO (โอโบ), CHEESE (ชีส), MADDOC (แมดดอค), OTTO (อ๊อตโต้), FRAME (เฟรม)',
        h1: 'สมาชิกวง DICE ทั้ง 10 คน (DICE Members)',
        lead: 'ทำความรู้จักสมาชิกทั้ง 10 คนของวง DICE ยูนิต DICEBLUE และ DICERED พร้อมวันเกิด ตำแหน่ง และช่องทาง IG / X / TikTok',
        pageType: 'ProfilePage',
        canonicalPath: '/dice/members',
        breadcrumbLabel: 'สมาชิก DICE',
        parentPath: '/dice',
      };
    case '/dice/about':
    case '/dice/meaning':
      return {
        title: 'ABOUT DICE | PRIZE FOR DICE',
        description:
          'ความหมายของชื่อวง DICE (Every Roll Moves Forward), ที่มาของชื่อแฟนคลับ PRIZE และแนวคิดยูนิต DICEBLUE กับ DICERED',
        h1: 'ความหมายชื่อวง DICE, ยูนิต และแฟนคลับ PRIZE',
        lead: 'เจาะลึกความหมายชื่อวง DICE สัญลักษณ์ลูกเต๋า ความหมายของคำว่า PRIZE และความแตกต่างของยูนิต DICEBLUE และ DICERED',
        pageType: 'AboutPage',
        canonicalPath: '/dice/about',
        breadcrumbLabel: 'ความหมายวง DICE',
        parentPath: '/dice',
      };
    case '/dice/information':
    case '/dice/history':
    case '/information':
      return {
        title: 'INFORMATION | PRIZE FOR DICE',
        description:
          'ประวัติวง DICE ตั้งแต่จุดเริ่มต้นในรายการ 789 SURVIVAL การฟอร์มวง 10 สมาชิก และวันเดบิวต์ 19 มีนาคม 2567 ด้วยซิงเกิล Mona Lisa',
        h1: 'เส้นทางและประวัติของวง DICE (SONRAY MUSIC)',
        lead: 'ไทม์ไลน์เส้นทางการเติบโตของสมาชิกวง DICE ตั้งแต่ช่วงฝึกซ้อม 789 SURVIVAL จนถึงการเดบิวต์และผลงานปัจจุบัน',
        pageType: 'AboutPage',
        canonicalPath: pathname === '/information' ? '/dice' : '/dice/information',
        breadcrumbLabel: 'ประวัติวง DICE',
        parentPath: '/dice',
      };
    case '/gallery':
    case '/dice/gallery':
    case '/gallery/upload':
      return {
        title: 'ปิดให้บริการชั่วคราว (Temporarily Suspended) | PRIZE FOR DICE',
        description:
          'เนื่องจากเกิดข้อผิดพลาดบางอย่าง จึงทำให้ต้องปิดให้บริการชั่วคราว - จากทีมงาน PRIZE FOR DICE - | Due to an unexpected error, this service has been temporarily suspended. - PRIZE FOR DICE Team -',
        h1: 'เนื่องจากเกิดข้อผิดพลาดบางอย่าง จึงทำให้ต้องปิดให้บริการชั่วคราว',
        lead: 'เนื่องจากเกิดข้อผิดพลาดบางอย่าง จึงทำให้ต้องปิดให้บริการชั่วคราว - จากทีมงาน PRIZE FOR DICE - / Due to an unexpected error, this service has been temporarily suspended. - PRIZE FOR DICE Team -',
        pageType: 'WebPage',
        canonicalPath: pathname,
        breadcrumbLabel: 'Service Notice',
        noIndex: true,
      };
    case '/prize-guide':
      return {
        title: "P'PRIZE GUIDE | PRIZE FOR DICE",
        description:
          'คู่มือพี่ไพรซ์สำหรับผู้ที่เพิ่งเริ่มรู้จักวง DICE รวมขั้นตอนติดตามประวัติสมาชิก ผลงานเพลง ตารางงาน #DICESCHEDULE และลิงก์ Official ครบทุกช่องทาง',
        h1: "คู่มือพี่ไพรซ์ (P'PRIZE Guide) สำหรับติดตามวง DICE",
        lead: 'เริ่มต้นทำความรู้จักวง DICE อย่างเป็นระบบ ตั้งแต่สมาชิก 10 คน เพลงแนะนำ ตารางงาน ไปจนถึงช่องทาง Official ของ SONRAY MUSIC',
        pageType: 'WebPage',
        canonicalPath: '/prize-guide',
        breadcrumbLabel: "P'PRIZE Guide",
      };
    case '/fanbase':
    case '/fanbases':
      return {
        title: 'FANBASE | PRIZE FOR DICE',
        description:
          'ศูนย์รวบรวมข้อมูลบ้านแฟนเบสสมาชิกวง DICE ทั้ง 10 คน ทีมซัพพอร์ตในไทย และบ้านแฟนเบสต่างประเทศของชาว PRIZE',
        h1: 'ข้อมูลบ้านแฟนเบสวง DICE (PRIZE Fanbases)',
        lead: 'ศูนย์รวมรายชื่อบ้านแฟนเบสสมาชิก 10 คน ทีมซัพพอร์ตในไทย (DICE Chart, PRIZE PROJECT, VOTE & STREAM) และบ้านแฟนเบสต่างประเทศ',
        pageType: 'WebPage',
        canonicalPath: '/fanbase',
        breadcrumbLabel: 'ข้อมูลแฟนเบส',
      };
    case '/roadmap':
      return {
        title: 'ROADMAP | PRIZE FOR DICE',
        description:
          'เส้นทางการเดินทางของวง DICE รวมก้าวสำคัญ โปรเจกต์ คอนเสิร์ต และอัลบั้มของ DICE จาก SONRAY MUSIC',
        h1: 'เส้นทางการเดินทางของวง DICE (DICE Roadmap)',
        lead: 'รวมก้าวสำคัญ โปรเจกต์ คอนเสิร์ต และอัลบั้มบนเส้นทางการเดินทางของวง DICE',
        pageType: 'WebPage',
        canonicalPath: '/roadmap',
        breadcrumbLabel: 'Roadmap',
      };
    case '/search':
      return {
        title: 'SEARCH | PRIZE FOR DICE',
        description:
          'ค้นหาข่าว DICE ตารางงาน #DICESCHEDULE ผลงานเพลง สมาชิก และภาพในคลังแกลเลอรี่บน PRIZE FOR DICE',
        h1: 'ค้นหาข้อมูลใน PRIZE FOR DICE',
        lead: 'ค้นหาข่าวสาร ตารางงาน เพลง อัลบั้ม และข้อมูลสมาชิกวง DICE ทั้งหมดในเว็บไซต์',
        pageType: 'SearchResultsPage',
        canonicalPath: '/search',
        breadcrumbLabel: 'Search',
        noIndex: true,
      };
    case '/extension':
      return {
        title: 'EXTENSION | PRIZE FOR DICE',
        description:
          'รวมเครื่องมือเสริมสำหรับแฟนคลับ PRIZE ทั้ง DICE Chart และ DICE Live Count สำหรับติดตามผลงานวง DICE',
        h1: 'ส่วนเสริมและเครื่องมือติดตามสถิติวง DICE',
        lead: 'รวมหน้า DICE Chart และ DICE Live Count สำหรับติดตามชาร์ตเพลงและยอดวิวของวง DICE',
        pageType: 'WebPage',
        canonicalPath: '/extension',
        breadcrumbLabel: 'Extensions',
      };
    case '/extension/dice-chart':
      return {
        title: 'DICE CHART | PRIZE FOR DICE',
        description:
          'DICE CHART ศูนย์รวมติดตามอันดับเพลง ยอดวิว YouTube / YouTube Music และสถิติสตรีมมิงวง DICE บน Spotify',
        h1: 'DICE CHART — DICE Music Ranking & Streaming Tracker',
        lead: 'ศูนย์รวมอันดับเพลงและสถิติสตรีมมิงวง DICE บน YouTube / YouTube Music และ Spotify',
        pageType: 'WebPage',
        canonicalPath: '/extension/dice-chart',
        breadcrumbLabel: 'DICE CHART',
        parentPath: '/extension',
      };
    case '/extension/dice-live-count':
    case '/dice-live-count':
    case '/dice-mv-counter':
    case '/extension/dice-mv-counter':
    case '/mv-counter':
      return {
        title: 'DICE LIVE COUNT | PRIZE FOR DICE',
        description:
          'DICE LIVE COUNT ระบบติดตามและแสดงยอดวิว Music Video อย่างเป็นทางการของวง DICE จาก YouTube Data API v3 อัปเดตทุก 60 วินาที พร้อมกราฟการเติบโต',
        h1: 'DICE LIVE COUNT — ระบบติดตามยอดวิว MV วง DICE',
        lead: 'ติดตามยอดรับชมจริงจาก YouTube Data API v3 เป้าหมายยอดวิว และกราฟสถิติการเติบโตของทุก MV วง DICE',
        pageType: 'WebPage',
        canonicalPath: '/extension/dice-live-count',
        breadcrumbLabel: 'DICE LIVE COUNT',
        parentPath: '/extension',
      };
    case '/letter-to-sonray':
      return {
        title: 'LETTER TO SONRAY | PRIZE FOR DICE',
        description:
          'พื้นที่รวบรวมจดหมายและกำลังใจจากแฟนคลับ PRIZE ส่งถึงสมาชิกวง DICE และทีมงาน SONRAY MUSIC',
        h1: 'Letter to SONRAY — จดหมายถึงวง DICE',
        lead: 'พื้นที่ส่งต่อความรู้สึกและกำลังใจจากแฟนคลับถึงน้องไดซ์และทีมงาน SONRAY MUSIC',
        pageType: 'WebPage',
        canonicalPath: '/letter-to-sonray',
        breadcrumbLabel: 'Letter to SONRAY',
      };
    case '/little-galaxy':
    case '/memory-chain':
      return {
        title: 'ปิดให้บริการชั่วคราว (Temporarily Suspended) | PRIZE FOR DICE',
        description:
          'เนื่องจากเกิดข้อผิดพลาดบางอย่าง จึงทำให้ต้องปิดให้บริการชั่วคราว - จากทีมงาน PRIZE FOR DICE - | Due to an unexpected error, this service has been temporarily suspended. - PRIZE FOR DICE Team -',
        h1: 'เนื่องจากเกิดข้อผิดพลาดบางอย่าง จึงทำให้ต้องปิดให้บริการชั่วคราว',
        lead: 'เนื่องจากเกิดข้อผิดพลาดบางอย่าง จึงทำให้ต้องปิดให้บริการชั่วคราว - จากทีมงาน PRIZE FOR DICE - / Due to an unexpected error, this service has been temporarily suspended. - PRIZE FOR DICE Team -',
        pageType: 'WebPage',
        canonicalPath: pathname,
        breadcrumbLabel: 'Service Notice',
        noIndex: true,
      };
    default: {
      const lowerClean = pathname.toLowerCase().replace(/\/+$/, '');
      if (lowerClean === '/giveaway') {
        return {
          title: 'GiveAway — คลังแจกไฟล์ | PRIZE FOR DICE',
          description:
            'รวมโฟลเดอร์แจกไฟล์ GiveAway สำหรับพี่ไพรซ์ เลือกดูและดาวน์โหลดชุดไฟล์ปฏิทิน ภาพ และเอกสารได้ฟรี',
          h1: 'GiveAway — คลังแจกไฟล์สำหรับพี่ไพรซ์',
          lead: 'เลือกโฟลเดอร์ที่ต้องการดาวน์โหลดด้านล่าง',
          pageType: 'WebPage',
          canonicalPath: '/GiveAway',
          breadcrumbLabel: 'GiveAway',
        };
      }
      if (/^\/giveaway\/[a-z0-9_-]{2,64}$/.test(lowerClean)) {
        const slugPart = pathname.replace(/\/+$/, '').split('/').pop() || 'GiveAway';
        return {
          title: `${slugPart} — GiveAway | PRIZE FOR DICE`,
          description: `โฟลเดอร์ดาวน์โหลด ${slugPart} ในคลังแจกไฟล์ GiveAway ของ PRIZE FOR DICE`,
          h1: `${slugPart} — GiveAway Download Folder`,
          lead: `เปิดดูตัวอย่างและดาวน์โหลดไฟล์ในโฟลเดอร์ /GiveAway/${slugPart}`,
          pageType: 'WebPage',
          canonicalPath: `/GiveAway/${slugPart}`,
          breadcrumbLabel: slugPart,
          parentPath: '/GiveAway',
        };
      }
      if (pathname.startsWith('/extension/dice-chart/')) {
        return {
          title: 'DICE CHART | PRIZE FOR DICE',
          description:
            'ติดตามอันดับเพลง ยอดวิว YouTube / YouTube Music และสถิติเพลงวง DICE บน Spotify ผ่านระบบ DICE CHART',
          h1: 'DICE CHART — DICE Music Ranking & Streaming Tracker',
          lead: 'ศูนย์รวมอันดับเพลงและสถิติสตรีมมิงวง DICE บน YouTube และ Spotify',
          pageType: 'WebPage',
          canonicalPath: pathname,
          breadcrumbLabel: 'DICE CHART',
          parentPath: '/extension/dice-chart',
        };
      }
      if (
        pathname.startsWith('/gallery/') ||
        pathname.startsWith('/little-galaxy/') ||
        pathname.startsWith('/memory-chain/')
      ) {
        return {
          title: 'ปิดให้บริการชั่วคราว (Temporarily Suspended) | PRIZE FOR DICE',
          description:
            'เนื่องจากเกิดข้อผิดพลาดบางอย่าง จึงทำให้ต้องปิดให้บริการชั่วคราว - จากทีมงาน PRIZE FOR DICE - | Due to an unexpected error, this service has been temporarily suspended. - PRIZE FOR DICE Team -',
          h1: 'เนื่องจากเกิดข้อผิดพลาดบางอย่าง จึงทำให้ต้องปิดให้บริการชั่วคราว',
          lead: 'เนื่องจากเกิดข้อผิดพลาดบางอย่าง จึงทำให้ต้องปิดให้บริการชั่วคราว - จากทีมงาน PRIZE FOR DICE - / Due to an unexpected error, this service has been temporarily suspended. - PRIZE FOR DICE Team -',
          pageType: 'WebPage',
          canonicalPath: pathname,
          breadcrumbLabel: 'Service Notice',
          noIndex: true,
        };
      }
      return {
        title: HOME_DEFAULT_TITLE,
        description: HOME_DEFAULT_DESCRIPTION,
        h1: 'PRIZE FOR DICE — รวมข่าวสาร ตารางงาน และข้อมูลวง DICE โดยแฟนคลับ',
        lead: 'พื้นที่แฟนคลับอิสระสำหรับติดตามวง DICE (ไดซ์) ค่าย SONRAY MUSIC ทั้งข่าว DICE ตารางงาน #DICESCHEDULE ผลงานเพลง คลังภาพ และประวัติสมาชิกทั้ง 10 คน',
        pageType: 'WebPage',
        canonicalPath: '/',
        breadcrumbLabel: 'Home',
      };
    }
  }
}
