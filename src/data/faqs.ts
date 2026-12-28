import type { FaqItem } from '../types/cms';

export const defaultFaqs: FaqItem[] = [
  {
    id: 'faq-account',
    category: 'account',
    question: 'ต้องเข้าสู่ระบบเพื่อใช้งานเว็บไซต์หรือไม่? ระบบล็อกอินเปิดใช้งานอยู่ไหม?',
    questionEn: 'Do I need to sign in to use the website? Is member login enabled?',
    answer:
      'ขณะนี้เว็บไซต์ปิดระบบเข้าสู่ระบบสมาชิกชั่วคราว (Email / Google / X) พี่ไพรซ์สามารถใช้งานทุกฟีเจอร์หลักได้ทันทีโดยไม่ต้องล็อกอิน ทั้งดูข่าวสาร ตารางงาน ค้นหาข้อมูล ส่งออกปฏิทิน และปักหมุดนัดหมายส่วนตัว (บันทึกเฉพาะในอุปกรณ์ของคุณ)',
    answerEn:
      'Member sign-in (Email / Google / X) is currently disabled. You can browse all main features directly without logging in — including news, schedules, search, calendar export, and personal event pins saved locally on your device.',
    order: 1,
    isVisible: true,
  },
  {
    id: 'faq-pwa',
    category: 'guide',
    question: 'วิธีติดตั้งเว็บไซต์ PRIZE FOR DICE เป็นแอปบน iPhone, Android และคอมพิวเตอร์',
    questionEn: 'How do I install PRIZE FOR DICE as an app on iPhone, Android, or PC?',
    answer:
      'กดปุ่ม "ติดตั้งแอป PRIZE FOR DICE" ในเมนูโปรไฟล์ เมนู ☰ หรือท้ายเว็บ เพื่อเปิดหน้าต่างชี้ตำแหน่งกดแบบละเอียด สำหรับ iPhone/iPad ต้องเปิดผ่าน Safari แล้วกดปุ่มแชร์ตรงกลางด้านล่าง -> เลื่อนหา "เพิ่มลงในหน้าจอโฮม" -> กด "เพิ่ม" ส่วน Android (Chrome) สามารถกดติดตั้งจากหน้าต่างป๊อปอัป หรือกดจุด 3 จุดมุมขวาบน (⋮) แล้วเลือก "ติดตั้งแอป / เพิ่มลงในหน้าจอหลัก" ได้ทันที',
    answerEn:
      'Tap "Install PRIZE FOR DICE App" in the profile menu, mobile menu, or footer. On iPhone/iPad, open the site in Safari, tap the middle Share button at the bottom bar, scroll down and choose "Add to Home Screen", then tap Add. On Android Chrome, tap the install prompt or open the top-right ⋮ menu and select "Install app" / "Add to Home screen".',
    order: 2,
    isVisible: true,
  },
  {
    id: 'faq-gallery',
    category: 'gallery',
    question: 'วิธีอัปโหลด ค้นหา บันทึกสื่อ และกติกาการลงรูป/คลิปในหน้า Gallery',
    questionEn: 'How do I upload, search, and save photos/videos in Gallery — and what are the rules?',
    answer:
      'ในหน้า Gallery คุณสามารถเลือกดูหน้าแรก (รีเฟรชการจัดเรียงใหม่ทุกครั้งที่เข้ามา), ค้นหาตามชื่อเมมเบอร์หรือแฮชแท็ก, กด "บันทึกลงอุปกรณ์" มุมขวาบนของรูป/คลิป หรือกด "เพิ่มรูปภาพ / วิดีโอ" (รองรับ PNG, JPG, WEBP, MP4, WEBM) โดยกรุณาใส่ชื่อเรื่อง แท็ก และเครดิตเจ้าของภาพให้ครบถ้วน ห้ามอัปโหลดภาพละเมิดความเป็นส่วนตัว เนื้อหาไม่เหมาะสม หรือสแปม ทุกโพสต์จะผ่านการตรวจสอบอัตโนมัติ และหากต้องการแจ้งลบหรือแก้ไขภาพสามารถติดต่อทีมงานได้ที่หน้า "ติดต่อ"',
    answerEn:
      'Inside Gallery, browse Home, switch to Search, or click "Upload Media" (supported formats: PNG, JPG, WEBP, MP4, WEBM). Always include an accurate title, member tags, and source credit. Do not upload private/unreleased/inappropriate content or spam — all uploads pass automated moderation. To request edits or removal of a post, contact us via the Contact page.',
    order: 3,
    isVisible: true,
  },
  {
    id: 'faq-schedule',
    category: 'schedule',
    question: 'สีในปฏิทินตารางงาน DICE หมายถึงอะไร และตั้งแจ้งเตือนลงปฏิทินมือถือได้อย่างไร?',
    questionEn: 'What do the colors on the DICE Schedule Calendar mean, and how do I set reminders on my phone?',
    answer:
      'สีในปฏิทินแบ่งตามยูนิตของวง ได้แก่ สีม่วง (DICE / รวมสมาชิก), สีแดง (DICERED) และสีฟ้า (DICEBLUE) โดยคุณสามารถกดที่งานที่สนใจเพื่อบันทึกลง Google Calendar, ดาวน์โหลดไฟล์ .ics เข้าปฏิทินในมือถือ (iOS/Android) หรือกดบันทึกนัดหมายเตือนความจำไว้บนหน้าเว็บได้ทันที',
    answerEn:
      'Calendar date tiles and badges are color-coded by unit: Purple represents DICE / All Members, Red represents DICERED, and Blue represents DICEBLUE. Open any event to save it directly to Google Calendar or download a calendar file (.ics) for iPhone and Android reminders.',
    order: 4,
    isVisible: true,
  },
  {
    id: 'faq-language-theme',
    category: 'general',
    question: 'วิธีเปลี่ยนภาษา (รองรับ 8 ภาษา) และสลับโหมดมืด / สว่าง (Theme)',
    questionEn: 'How do I switch between the 8 supported languages and Dark/Light mode?',
    answer:
      'กดที่ไอคอนโปรไฟล์มุมขวาบน (หรือเมนู ☰ บนมือถือ) แล้วเลือก "เลือกภาษา" ได้ 8 ภาษา (ไทย, EN, 中文, 日本語, 한국어, ID, VI, MS) รวมถึงสลับ "ธีมสว่าง / ธีมมืด" ได้ทันที โดยระบบจะจดจำการตั้งค่าของคุณไว้สำหรับการเข้าใช้งานครั้งถัดไป',
    answerEn:
      'Click the globe icon or top-right menu (☰ on mobile), then select your preferred language (Thai, English, Chinese, Japanese, Korean, Indonesian, Vietnamese, or Malay) or toggle between Light and Dark mode. Your preference is saved automatically for future visits.',
    order: 5,
    isVisible: true,
  },
  {
    id: 'faq-extensions',
    category: 'tools',
    question: 'เครื่องมือ Extension สำหรับ PRIZE มีอะไรบ้าง และใช้งานอย่างไร?',
    questionEn: 'What tools are included in Extensions (/extension)?',
    answer:
      'เปิดเมนู "หน้าทั้งหมด -> Extension" เพื่อเข้าใช้งาน DICE Chart (ติดตามอันดับชาร์ตเพลงและลิงก์สตรีมมิง) และ DICE Live Count (เช็กยอดวิว/สถิติแบบเรียลไทม์) นอกจากนี้ยังมีหน้า RoadMap และ Letter to SONRAY ให้ใช้งานจากเมนูหรือส่วนท้ายเว็บ',
    answerEn:
      'Open "All Pages -> Extension" to access DICE Chart (music chart rankings & streaming links) and DICE Live Count (real-time view/milestone tracker). You can also explore RoadMap and Letter to SONRAY from the menu or footer.',
    order: 6,
    isVisible: true,
  },
  {
    id: 'faq-password',
    category: 'account',
    question: 'หากเคยมีบัญชี พี่ไพรซ์ หรือต้องการจัดการข้อมูลบัญชีต้องทำอย่างไร?',
    questionEn: 'What if I previously had a member account or need account help?',
    answer:
      'เนื่องจากระบบเข้าสู่ระบบสมาชิกถูกปิดใช้งานในปัจจุบัน จึงยังไม่ต้องใช้รหัสผ่านหรือรีเซ็ตรหัสผ่านในการเข้าใช้งานเว็บไซต์ หากต้องการสอบถามข้อมูลหรือแจ้งปัญหาเกี่ยวกับบัญชีเดิม สามารถติดต่อทีมงานผ่านหน้า "ติดต่อ" หรืออีเมล contact@prizefordice.com ได้ตลอดเวลา',
    answerEn:
      'Since member sign-in is currently disabled, no password or password reset is required to use the site. If you have questions regarding a previous account, please reach out via the Contact page or email contact@prizefordice.com.',
    order: 7,
    isVisible: true,
  },
  {
    id: 'faq-report-disclaimer',
    category: 'general',
    question: 'ต้องการแจ้งแก้ไขข้อมูล แจ้งลบภาพ หรือสอบถามสิทธิ์ความเป็นส่วนตัวต้องทำอย่างไร? เว็บไซต์นี้เกี่ยวข้องกับสังกัดหรือไม่?',
    questionEn: 'How do I report incorrect info or request content removal, and is this an official SONRAY site?',
    answer:
      'PRIZEFORDICE.COM เป็นเว็บไซต์แฟนคลับอิสระที่จัดทำขึ้นเพื่อสนับสนุนและรวบรวมข้อมูลวง DICE โดยไม่ได้มีความเกี่ยวข้องอย่างเป็นทางการกับศิลปินหรือสังกัด SONRAY MUSIC / TADA Entertainment หากพบข้อมูลตารางงาน ข่าวสาร หรือเครดิตไม่ถูกต้อง หรือเป็นเจ้าของลิขสิทธิ์ภาพที่ต้องการแจ้งแก้ไข/นำออก สามารถแจ้งผ่านหน้า "ติดต่อ" หรืออีเมล contact@prizefordice.com ได้ตลอดเวลา',
    answerEn:
      'PRIZEFORDICE.COM is an independent fan-made information website supporting DICE and is not officially affiliated with SONRAY MUSIC or TADA Entertainment. If you are a copyright/photo owner or spot outdated schedule, news, or member details, please contact us via the Contact page or email contact@prizefordice.com for prompt review.',
    order: 8,
    isVisible: true,
  },
];
