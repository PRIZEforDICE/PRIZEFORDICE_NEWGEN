import {
  BLOG_BRAND_ASSETS,
  BlogActivityLog,
  BlogAdminUser,
  BlogArticle,
  BlogCategory,
  BlogSiteSettings,
} from './types';

// 100% REAL, verified official media assets (TADA LABELS / DICE.SONRAY HD YouTube thumbnails + official uploaded posters)
const ytThumb = (videoId: string) => `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;

const IMG = {
  dice2027Stage: '/assets/aistudio/841465229_1427363702826066_5349752809897265780_n_c21460b4.jpg',
  busDiceUsa: '/assets/aistudio/images__1__2366f9c2.jpg',
  diceredLatam: '/assets/aistudio/HZgwqA9WYAEfSq8_c871af7e.jpg',
  iconsiamCountdown: '/assets/aistudio/939742761_2213629752522408_5099400904760566215_n_a705cfeb.jpg',
  ctwCountdown: '/assets/aistudio/929768260_2063265047642958_8760420606170539640_n_93341631.jpg',
  diceblueEmblem: '/assets/aistudio/DICEBLUE_fa3c7675.png',
  diceredEmblem: '/assets/aistudio/DICERED_41e8cdc1.png',
  diceblueConcept: '/assets/aistudio/DICEBLUEIDEA_5629cd9e.png',
  diceredConcept: '/assets/aistudio/DICEREDIDEA_d54c30f5.png',
  diceNewLogo: '/assets/aistudio/DICE_26f69836.png',
  diceLogoConcept: '/assets/aistudio/DICENEW_3bd5ae27.png',
  prizeWhiteOnBlack: '/assets/aistudio/PRIZEBLACK_c433df6e.png',

  monaLisa: ytThumb('36UMNT8Zy1Q'),
  heyILikeYou: ytThumb('q023enfuad8'),
  trapU: ytThumb('FKDhzvUeeis'),
  yesMan: ytThumb('xpbZbCJbeQs'),
  comebackNoComeback: ytThumb('-1TqWY7MiLI'),
  bang: ytThumb('Pv2fahQyTxI'),
  why: ytThumb('KMph40w8Lo4'),
  yourSong: ytThumb('6VSxMOn-Pmk'),
  billionaire: ytThumb('1kFEkL7fiRM'),
  swipeUp: ytThumb('tyf_FoKSV9w'),
  swipeUpPerf: ytThumb('6W8mS9XApHo'),
  notThatBad: ytThumb('DQLVa83jYsw'),
  seasonMv: ytThumb('hmMXm0Wd548'),
  seasonAudio: ytThumb('GJ6X-55FqKY'),
  soDern: ytThumb('J07WNboI0Sk'),
  smoke: ytThumb('dRY8VQclRA4'),
  lockPao: ytThumb('r18mhrc0nUo'),
  ter: ytThumb('C0DXctGPWxw'),
  teachMe: ytThumb('WumsLvZhHhk'),
  concertDoc1: ytThumb('euq5-N7R-0k'),
  concertDoc2: ytThumb('qYdND2rM1AE'),
  concertDoc3: ytThumb('U5aq3LzeiGs'),
  entertainerHatyai: ytThumb('r7EYTztREmc'),
};

export const DEFAULT_BLOG_CATEGORIES: BlogCategory[] = [
  { id: 'cat-latest', name: 'THE LATEST', slug: 'the-latest', section: 'latest', description: 'ข่าวสาร ประกาศ โปสเตอร์ และตารางงานจริงล่าสุดของวง DICE ณ ธันวาคม 2026 – ปี 2027', order: 1 },
  { id: 'cat-lyrics', name: 'LYRICS', slug: 'lyrics', section: 'discography', description: 'คลังเพลงครบทั้ง 17 ซิงเกิล พร้อมท่อนฮุคไทย–อังกฤษ เรื่องราวของเพลง และลิงก์ฟังฉบับเต็มทางการ', order: 2 },
  { id: 'cat-story', name: 'THE STORY', slug: 'the-story', section: 'story', description: 'เส้นทางจริงจาก 789SURVIVAL สู่คอนเสิร์ตใหญ่ ทัวร์ทั่วไทย และยูนิต DICEBLUE / DICERED', order: 3 },
  { id: 'cat-critic', name: 'THE CRITIC', slug: 'the-critic', section: 'critic', description: 'บทวิเคราะห์งานดนตรี งานภาพ และแนวคิดโลโก้จริงของ DICE และทั้งสองยูนิต', order: 4 },
  { id: 'cat-interview', name: 'THE INTERVIEW', slug: 'the-interview', section: 'interview', description: 'รวมบทสัมภาษณ์จริงจากสื่อชั้นนำ อาทิ THE STANDARD POP, Mint Magazine และ THE STANDARD', order: 5 },
  { id: 'cat-anniversary', name: 'DICE ANNIVERSARY', slug: 'dice-anniversary', section: 'allthings', description: 'หมุดหมายวันครบรอบสำคัญตั้งแต่เดบิวต์ 19 มีนาคม 2024 จนถึงปี 2026', order: 6 },
  { id: 'cat-howto', name: 'HOW TO', slug: 'how-to', section: 'allthings', description: 'ลิงก์ทางการ ช่องทางสตรีมมิง และโซเชียลมีเดียจริงสำหรับแฟนคลับ PRIZE', order: 7 },
  { id: 'cat-tpop', name: 'IN T-POP SCENE', slug: 'in-t-pop-scene', section: 'allthings', description: 'บทบาทของ DICE, DICEBLUE และ DICERED บนเวทีเคานต์ดาวน์ปลายปี 2026 และทัวร์ต่างประเทศปี 2027', order: 8 },
  { id: 'cat-letter', name: 'THE LETTER', slug: 'the-letter', section: 'allthings', description: 'จดหมายแคปซูลกาลเวลา 20 ปีถึง PRIZE และช่องทางติดต่ออย่างเป็นทางการของค่าย SONRAY MUSIC', order: 9 },
  { id: 'cat-speech', name: 'สุนทรพจน์ DICE', slug: 'dice-speech', section: 'allthings', description: 'รวมประโยคจริงและแนวคิดจริงของ DICE จากบทเพลง รายการสัมภาษณ์ และเอกสารแบรนด์', order: 10 },
];

export const DEFAULT_BLOG_SETTINGS: BlogSiteSettings = {
  siteTitle: 'BLOG | PRIZE FOR DICE',
  siteTagline: 'คลังข้อมูล บทความ แปลความหมายเพลงไทย-อังกฤษ และไทม์ไลน์จริงของวง DICE (SONRAY MUSIC) โดยแฟนคลับ PRIZE',
  brandWordmark: BLOG_BRAND_ASSETS.wordmarkBlogDark,
  diceMarqueeLogo: BLOG_BRAND_ASSETS.diceWordmark,
  marqueeTopText: 'PRIZE FOR DICE',
  marqueeBottomText: 'ALWAYS FOR DICE',
  manifestoEyebrow: 'PRIZE FOR DICE · OFFICIAL ARCHIVE',
  manifestoQuote: '“เพราะเราไม่มีช้อยส์ไม่สำเร็จ\nเราต้องสำเร็จให้ได้สักทาง”',
  manifestoSubtext: 'คลังรวบรวมข้อมูลจริง ผลงานเพลงทั้ง 17 ซิงเกิล และเส้นทางของ DICE (SONRAY MUSIC) ทั้ง 10 คน',
  bannerKicker: 'www.blog.prizefordice.com',
  bannerHeadline: "7 8 9 LET'S ROLL",
  bannerSubline: 'สวัสดีครับพวกเรา',
  mainWebsiteUrl: 'https://www.prizefordice.com',
  socialX: 'https://x.com/DICE_SONRAY',
  socialFacebook: 'https://www.facebook.com/DICE.SONRAY',
  socialInstagram: 'https://www.instagram.com/dice.sonray/',
  footerCopyright: '© 2026 blog.prizefordice.com. All rights reserved.',
  updatedAt: '2026-12-23T08:30:00.000Z',
};

interface RealSongSeed {
  slug: string;
  title: string;
  artist: string;
  date: string;
  album: string;
  duration: string;
  mood: string;
  videoId: string;
  image: string;
  streamingUrl: string;
  orig: string;
  thai: string;
  note: string;
  storyGuide: string;
}

// All 17 official DICE / DICEBLUE / DICERED songs.
// Formatted cleanly with [Section] headers pairing brief accurate key lyric lines
// with English translations, plus bilingual story summaries covering the song arc.
// (We do not host full verbatim copyrighted lyrics; official streaming/MV links are provided.)
const REAL_SONGS: RealSongSeed[] = [
  {
    slug: 'lyrics-mona-lisa',
    title: 'Mona Lisa [Debut Single]',
    artist: 'DICE',
    date: 'March 19, 2024',
    album: 'POSSIBILITIES',
    duration: '3:49',
    mood: 'Pop Dance · Debut',
    videoId: '36UMNT8Zy1Q',
    image: IMG.monaLisa,
    streamingUrl: 'https://dicesonray.lnk.to/MonaLisa',
    orig: '[Hook / Key Chorus]\nOh ma ma Mona Lisa\nฉันเพียงต้องการได้ครอบครองเธอ เธอ เธอ แค่เพียงผู้เดียว\nแม้ความเป็นจริงฉันได้แค่มอง มอง มอง เธอเพียงครู่เดียว\nMy Mona Lisa\n[Theme & Storytelling]\nเพลงเปิดฉากการเดินทางของ DICE ด้วยการเปรียบคนรักเป็นภาพวาดโมนาลิซาอันล้ำค่า\nถ่ายทอดความรู้สึกหลงใหลและชื่นชมจากระยะไกล ทั้งน่าค้นหาและเอื้อมไม่ถึง\nโครงสร้างจังหวะป็อปแดนซ์หนักแน่นช่วยโชว์เสียงร้องและเพอร์ฟอร์แมนซ์ของสมาชิกทั้ง 10 คน',
    thai: '[Hook / Key Chorus]\nOh ma ma Mona Lisa\nI only want to have you, you, you all to myself\nThough in reality I can only look at you for a fleeting moment\nMy Mona Lisa\n[Theme & Storytelling]\nDICE opens their debut journey by comparing someone unforgettable to the Mona Lisa\nThe track captures admiration from afar — mysterious, timeless, and just out of reach\nPunchy pop-dance production highlights the vocal colors and synchronized power of all 10 members',
    note: 'ซิงเกิลเดบิวต์อย่างเป็นทางการของวง DICE ภายใต้ค่าย SONRAY MUSIC / TADA LABELS เมื่อวันที่ 19 มีนาคม 2024',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Intro / Verse):** เริ่มด้วยบรรยากาศชวนค้นหา เหมือนการยืนมองงานศิลปะชิ้นเอกในพิพิธภัณฑ์\n- **ท่อนฮุค (Chorus):** เรียกคนพิเศษว่า *“Mona Lisa”* สะท้อนความรู้สึกอยากครอบครองแต่ทำได้เพียงเฝ้ามอง\n- **บทส่งท้าย (Bridge / Outro):** ยกระดับพลังเสียงและไลน์เต้นเต็มรูปแบบ เพื่อตอกย้ำภาพลักษณ์เดบิวต์ของ DICE ทั้ง 10 คน',
  },
  {
    slug: 'lyrics-hey-i-like-u',
    title: 'โคตรชอบเลยอ่ะ (Hey! I Like You)',
    artist: 'DICE',
    date: 'June 26, 2024',
    album: 'POSSIBILITIES',
    duration: '3:54',
    mood: 'Bright Pop · Flirty',
    videoId: 'q023enfuad8',
    image: IMG.heyILikeYou,
    streamingUrl: 'https://dicesonray.lnk.to/HeyILikeYou',
    orig: '[Hook / Key Chorus]\nHey! ฉันชอบเธอว่ะ โอ้ยโคตรชอบเลยอ่ะ\nThinking about you all day and night\nเธอชอบฉันบ้างปะ ถ้าเธอก็ชอบช่วยบอกได้ไหม\n[Theme & Storytelling]\nถ่ายทอดมุมสดใสขี้เล่นของวัยรุ่นที่เก็บความชอบไว้ไม่ไหว จนต้องสารภาพแบบตรงไปตรงมา\nเต็มไปด้วยพลังงานบวก จังหวะโยกตามง่าย และความเขินอายที่น่ารักชวนยิ้ม\nเปิดภาพลักษณ์อีกด้านที่เข้าถึงง่ายกว่าความลึกลับในเพลงเดบิวต์',
    thai: '[Hook / Key Chorus]\nHey! I like you so much, oh I really like you\nThinking about you all day and night\nDo you like me too? If you do, please tell me\n[Theme & Storytelling]\nCaptures playful youthful honesty — unable to hide a crush and confessing straight out\nPacked with bright groove, upbeat energy, and charming shyness that makes listeners smile\nReveals a warmer, more approachable side of DICE after their dramatic debut',
    note: 'ซิงเกิลที่ 2 ของ DICE ปล่อยเมื่อวันที่ 26 มิถุนายน 2024 พร้อม Official MV ทางช่อง TADA LABELS',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Verse):** เล่าถึงอาการคิดถึงอีกฝ่ายทั้งวันทั้งคืนจนห้ามใจไม่อยู่\n- **ท่อนฮุค (Chorus):** พูดออกมาตรง ๆ ว่า *“โคตรชอบเลยอ่ะ”* พร้อมคำถามชวนลุ้นว่าอีกฝ่ายคิดเหมือนกันไหม\n- **อารมณ์เพลง:** สดใส กวน ๆ เป็นกันเอง เหมาะกับการเปิดฟังเพื่อเติมพลังบวก',
  },
  {
    slug: 'lyrics-trap-u',
    title: 'TRAP U',
    artist: 'DICE',
    date: 'August 28, 2024',
    album: 'POSSIBILITIES',
    duration: '4:24',
    mood: 'Electro Pop · Dark Groove',
    videoId: 'FKDhzvUeeis',
    image: IMG.trapU,
    streamingUrl: 'https://dicesonray.lnk.to/TRAPU',
    orig: "[Hook / Key Chorus]\nYou triggered my trap\nTrap, trap, trap you ระวังเอาไว้เลย I won't trick you\nThis trap's for you กับดักนี้ ให้แค่เธอ\n[Theme & Storytelling]\nเปรียบเทียบเกมความรักเป็นกับดักที่วางไว้เพื่อดึงดูดใจเพียงคนเดียวโดยไม่มีเล่ห์กลร้าย\nซาวด์ดีไซน์เข้มข้นและจังหวะที่พลิกผันชวนติดตามตลอดความยาวกว่า 4 นาที\nสื่อถึงเสน่ห์ที่โตขึ้นและมั่นใจในตัวเองของ DICE",
    thai: "[Hook / Key Chorus]\nYou triggered my trap\nTrap, trap, trap you, watch out, I won't trick you\nThis trap's for you — this trap is made just for you\n[Theme & Storytelling]\nFrames romance as a playful trap set for only one heart, without any deceit\nDense sound design and dynamic beat shifts sustain intrigue across over four minutes\nSignals a bolder, more mature and self-assured side of DICE",
    note: 'ซิงเกิลแดนซ์ป็อปลำดับที่ 3 ของ DICE จากอัลบั้ม POSSIBILITIES (28 สิงหาคม 2024)',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Intro / Verse):** วางบรรยากาศเกมจิตวิทยาที่ชวนระวังตัว\n- **ท่อนฮุค (Chorus):** ย้ำคำว่า *“Trap U”* แต่ยืนยันชัดเจนว่าไม่ได้หลอก แค่ไม่อยากให้เธอหนีไปไหน\n- **จุดเด่น:** เป็นแทร็กที่ยาวที่สุดในอัลบั้ม POSSIBILITIES (4:24 นาที) เปิดพื้นที่ให้ดนตรีและเพอร์ฟอร์แมนซ์อย่างเต็มที่',
  },
  {
    slug: 'lyrics-yes-man',
    title: 'YES MAN',
    artist: 'DICE',
    date: 'October 12, 2024',
    album: 'POSSIBILITIES',
    duration: '3:24',
    mood: 'Funk Pop · Upbeat',
    videoId: 'xpbZbCJbeQs',
    image: IMG.yesMan,
    streamingUrl: 'https://dicesonray.lnk.to/YESMAN',
    orig: "[Hook / Key Chorus]\nI'mma be your yes man\nOoh woo!! Say! Ooh woo!!\nยอมเธอคนเดียวเท่านั้น\n[Theme & Storytelling]\nเรื่องราวของคนที่พร้อมตอบว่า “ได้ครับ” กับทุกความต้องการของคนพิเศษแบบไม่ลังเล\nจังหวะสนุกสนานชวนขยับตัว พร้อมท่อนตะโกนร้องรับส่งกันอย่างมีชีวิตชีวาบนเวที\nสะท้อนความคลั่งรักในแบบอ่อนโยนและเป็นกันเอง",
    thai: "[Hook / Key Chorus]\nI'mma be your yes man\nOoh woo!! Say! Ooh woo!!\nGiving in to you, and only you\n[Theme & Storytelling]\nTells the story of happily saying 'yes' to every wish of the one you adore without hesitation\nInfectious groove with call-and-response chants built to energize live stages\nPortrays devotion in a lighthearted, affectionate tone",
    note: 'ซิงเกิลลำดับที่ 4 จากอัลบั้มเต็ม POSSIBILITIES ปล่อยเมื่อวันที่ 12 ตุลาคม 2024',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Verse):** แสดงความเต็มใจที่จะตามใจและอยู่เคียงข้างทุกสถานการณ์\n- **ท่อนฮุค (Chorus):** จังหวะติดหูอย่าง *“I’mma be your yes man”* และท่อนร้องรับ *Ooh woo!!* ที่แฟนคลับร้องตามได้ทันที\n- **จุดเด่น:** บรรยากาศความสนุกสนานที่ช่วยเชื่อมระยะห่างระหว่างวงกับผู้ฟัง',
  },
  {
    slug: 'lyrics-comeback-no-comeback',
    title: 'พูดไม่ฟัง (Comeback No Comeback)',
    artist: 'DICE',
    date: 'November 23, 2024',
    album: 'POSSIBILITIES',
    duration: '3:54',
    mood: 'Pop R&B · Heartbreak',
    videoId: '-1TqWY7MiLI',
    image: IMG.comebackNoComeback,
    streamingUrl: 'https://dicesonray.lnk.to/ComebackNoComeback',
    orig: "[Hook / Key Chorus]\nเธอไม่ต้องมาง้อฉันเลย ก็พูดไม่ฟัง\nก็บอกไปแล้วห้ามทำ 'Cause it's not fun\nYou made the choice yourself เธอไม่ต้องมาทำเสียใจ ร้องไห้ให้ฟัง\n[Theme & Storytelling]\nเล่ามุมเจ็บปวดของคนที่เตือนอีกฝ่ายแล้วแต่ไม่ยอมฟัง จนเมื่อความสัมพันธ์พังลงจึงเลือกเดินหน้าต่อ\nผสมความเด็ดขาดเข้ากับความน้อยใจที่ยังคงหลงเหลืออยู่ในน้ำเสียง\nแสดงพัฒนาการด้านอารมณ์และการสื่อสารความรู้สึกผ่านบทเพลงของ DICE",
    thai: "[Hook / Key Chorus]\nDon't bother trying to win me back — you never listened\nI already told you not to do it, 'cause it's not fun\nYou made the choice yourself — no need to act sad and cry to me now\n[Theme & Storytelling]\nExplores the sting of giving fair warnings that went ignored, choosing to walk away once trust breaks\nBlends firm resolve with lingering hurt carried through expressive vocal delivery\nHighlights DICE's growing emotional depth in storytelling",
    note: 'ซิงเกิลลำดับที่ 5 จากอัลบั้ม POSSIBILITIES ปล่อยเมื่อวันที่ 23 พฤศจิกายน 2024',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Verse):** ย้อนความทรงจำถึงการเตือนซ้ำแล้วซ้ำเล่าแต่กลับถูกปล่อยให้เหงา\n- **ท่อนฮุค (Chorus):** ตัดสินใจชัดเจนว่าไม่ต้องมาง้อ เพราะอีกฝ่ายเป็นคนเลือกทางนี้เอง\n- **อารมณ์เพลง:** ชัดเจน ตรงไปตรงมา แต่ซ่อนความเสียใจลึก ๆ อยู่เบื้องหลัง',
  },
  {
    slug: 'lyrics-bang-possibilities',
    title: 'BANG! [POSSIBILITIES]',
    artist: 'DICE',
    date: 'March 17, 2025',
    album: 'POSSIBILITIES',
    duration: '3:34',
    mood: 'Powerful Dance · Intense',
    videoId: 'Pv2fahQyTxI',
    image: IMG.bang,
    streamingUrl: 'https://dicesonray.lnk.to/BANG',
    orig: '[Hook / Key Chorus]\nBang, bang, bang, bang, bang, bang\nEvery shot right through my heart\nBaby ความเจ็บชั้นยอด เป็นอะไรที่ฉันชอบ\nOne more shot to my heart\n[Theme & Storytelling]\nเปรียบเทียบความรักที่รุนแรงดั่งกระสุนที่ยิงทะลุหัวใจซ้ำ ๆ แต่กลับยอมรับความเจ็บปวดนั้นอย่างเต็มใจ\nบีทหนักแน่นเร้าใจสะท้อนช่วงเปลี่ยนผ่านเข้าสู่ปีที่ 2 ของวงอย่างทรงพลัง\nเป็นหนึ่งในเพลงโชว์เพอร์ฟอร์แมนซ์ที่โดดเด่นที่สุดของอัลบั้มแรก',
    thai: '[Hook / Key Chorus]\nBang, bang, bang, bang, bang, bang\nEvery shot right through my heart\nBaby, that exquisite pain is something I crave\nOne more shot to my heart\n[Theme & Storytelling]\nCompares intense passion to repeated shots straight through the heart — embracing the ache willingly\nHard-hitting beats mark DICE’s forceful transition into their second year\nStands out as one of the sharpest performance centerpieces on their debut album',
    note: 'ซิงเกิลจังหวะหนักแน่นจากอัลบั้ม POSSIBILITIES ปล่อยเมื่อวันที่ 17 มีนาคม 2025',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Verse):** ดึงเข้าสู่ความตึงเครียดของความสัมพันธ์ที่อันตรายแต่น่าหลงใหล\n- **ท่อนฮุค (Chorus):** เสียง *“Bang!”* ย้ำความกระทบกระเทือนทางใจที่ทั้งเจ็บและยอมจำนน\n- **จุดเด่น:** พลังเสียงและการเต้นอันดุดันในฐานะแทร็กที่ 7 ของอัลบั้ม POSSIBILITIES',
  },
  {
    slug: 'lyrics-why',
    title: 'ยิ่งคบยิ่งไม่รัก (Why?)',
    artist: 'DICE',
    date: 'April 30, 2025',
    album: 'POSSIBILITIES',
    duration: '3:25',
    mood: 'Melancholic Pop · Emotional',
    videoId: 'KMph40w8Lo4',
    image: IMG.why,
    streamingUrl: 'https://dicesonray.lnk.to/Why',
    orig: '[Hook / Key Chorus]\nทำไมเรายิ่งคบแต่กลับยิ่งไม่รัก\nยิ่งอยู่กันไปแต่กลับเหมือนคนไม่รู้จัก\nบอกกันทีได้ไหมฉันควรทำอย่างไร\n[Theme & Storytelling]\nตั้งคำถามเรียบง่ายแต่สะเทือนใจ เมื่อความสัมพันธ์ที่เคยอบอุ่นกลับค่อย ๆ ห่างเหินลงทุกวัน\nโดดเด่นด้วยการร้องถ่ายทอดอารมณ์ที่ละเอียดอ่อนโดยไม่ต้องพึ่งความอลังการ\nชวนผู้ฟังย้อนมองช่วงเวลาที่สองคนเริ่มกลายเป็นคนแปลกหน้าต่อกัน',
    thai: '[Hook / Key Chorus]\nWhy is it the longer we are together, the less love remains?\nThe more time passes, the more we feel like strangers\nCould you tell me what I should do?\n[Theme & Storytelling]\nAsks a painfully simple question as a once-warm relationship gradually drifts apart\nShines through restrained, vulnerable vocal phrasing that lets the silence speak\nReflects the quiet ache of realizing two people are becoming strangers',
    note: 'ซิงเกิลอารมณ์ลึกซึ้งจากอัลบั้ม POSSIBILITIES ปล่อยเมื่อวันที่ 30 เมษายน 2025',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Verse):** เปรียบเทียบความหวานในวันแรกพบกับความเงียบงันในวันนี้\n- **ท่อนฮุค (Chorus):** ยิงคำถามตรงใจว่า *“ทำไมยิ่งคบยิ่งไม่รัก”* และควรทำอย่างไรต่อไป\n- **จุดเด่น:** ความละเมียดละไมทางอารมณ์ที่เป็นสีสันตัดกับเพลงจังหวะแรงอย่าง BANG!',
  },
  {
    slug: 'lyrics-your-song',
    title: 'y(our) song (อยากแชร์เพลงรักทุกเพลงให้เธอ)',
    artist: 'DICE',
    date: 'June 11, 2025',
    album: 'POSSIBILITIES',
    duration: '3:40',
    mood: 'Warm Pop · Dedicated',
    videoId: '6VSxMOn-Pmk',
    image: IMG.yourSong,
    streamingUrl: 'https://DICEsonray.lnk.to/yoursong',
    orig: '[Hook / Key Chorus]\nอยากแชร์เพลงรักทุกเพลงให้เธอ\nอยากแชร์เพลงรักให้เธอทุกวัน y(our) song\nอยากให้เธอได้รู้ นี่เพลงของเธอ\n[Theme & Storytelling]\nเพลงที่ตั้งใจเขียนเพื่อมอบความอบอุ่นและส่งต่อเพลงรักให้ใครสักคนในทุก ๆ วัน\nคำว่า “y(our) song” เล่นคำได้อย่างลงตัวระหว่าง “เพลงของเธอ” และ “เพลงของเรา”\nกลายเป็นอีกหนึ่งเพลงสื่อความหมายพิเศษระหว่าง DICE กับแฟนคลับ PRIZE',
    thai: "[Hook / Key Chorus]\nI want to share every love song with you\nI want to share love songs with you every day — y(our) song\nI want you to know this song is for you\n[Theme & Storytelling]\nWritten as a tender daily gift of music for someone cherished\nThe title “y(our) song” cleverly bridges 'your song' and 'our song' into one shared memory\nResonates deeply as a heartfelt bond between DICE and PRIZE",
    note: 'ซิงเกิลลำดับที่ 8 จากอัลบั้ม POSSIBILITIES ปล่อยเมื่อวันที่ 11 มิถุนายน 2025',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **แนวคิดชื่อเพลง:** การใส่ parentheses ใน *y(our) song* รวมความหมายทั้ง “ของเธอ” และ “ของเรา”\n- **ท่อนฮุค (Chorus):** ข้อความตรงไปตรงมาและอบอุ่นว่าอยากส่งเพลงรักให้ทุกวัน\n- **บรรยากาศ:** นุ่มนวล ฟังสบาย เหมาะแก่การแชร์ให้คนสำคัญ',
  },
  {
    slug: 'lyrics-billionaire',
    title: 'BILLIONAIRE [POSSIBILITIES]',
    artist: 'DICE',
    date: 'August 27, 2025',
    album: 'POSSIBILITIES',
    duration: '3:17',
    mood: 'Groovy Pop · Finale',
    videoId: '1kFEkL7fiRM',
    image: IMG.billionaire,
    streamingUrl: 'https://DICEsonray.lnk.to/BILLIONAIRE',
    orig: '[Hook / Key Chorus]\nBillion, billion, billion, oh Billionaire\nจะกี่พันล้านไม่เอา ฉันขอแค่มีเธอ\nแค่มีเธอ All day, All night ก็โคตรจะ Worth a Billion\n[Theme & Storytelling]\nนิยามความมั่งคั่งรูปแบบใหม่ที่ไม่ใช่ตัวเลขในบัญชี แต่คือการมีคนสำคัญอยู่เคียงข้างทุกวัน\nเป็นซิงเกิลปิดท้ายก่อนวันวางจำหน่ายอัลบั้มเต็มชุดแรก POSSIBILITIES เพียงไม่กี่วัน\nเติมเต็มความรู้สึกขอบคุณและความสุขในฐานะบทสรุปของยุคแรกของวง',
    thai: "[Hook / Key Chorus]\nBillion, billion, billion, oh Billionaire\nI don't need billions — I just want to have you\nHaving you all day, all night is already worth a billion\n[Theme & Storytelling]\nRedefines wealth not by material riches, but by having someone priceless by your side\nReleased as the closing single just days before their first full album POSSIBILITIES\nWraps up DICE’s first era with gratitude, groove, and celebration",
    note: 'ซิงเกิลปิดท้ายอัลบั้มเต็มชุดแรก POSSIBILITIES ก่อนวันปล่อยอัลบั้มจริง 1 กันยายน 2025',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Verse):** เปรียบเทียบสิ่งของหรูหราราคาแพงกับคุณค่าของคนตรงหน้า\n- **ท่อนฮุค (Chorus):** ย้ำว่าแค่มีเธอก็มีค่ามากกว่าเงินพันล้าน\n- **บทบาทในอัลบั้ม:** แทร็กที่ 9 ปิดท้าย POSSIBILITIES อย่างสมบูรณ์ก่อนคอนเสิร์ตใหญ่แรก',
  },
  {
    slug: 'lyrics-swipe-up',
    title: 'SWIPE UP',
    artist: 'DICE',
    date: 'January 14, 2026',
    album: 'DICE 1st Single Album 2',
    duration: 'Single',
    mood: 'Hip-Hop Pop · Confident',
    videoId: 'tyf_FoKSV9w',
    image: IMG.swipeUp,
    streamingUrl: 'https://dicesonray.lnk.to/SWIPEUP',
    orig: "[Hook / Key Chorus]\nIf you don't like just swipe (Swipe Up Up Up)\nIf you don't like just swipe away\nYou dislike ก็ปัดเดะ ไม่ยากมะ ลองปัดเดะ\n[Theme & Storytelling]\nซิงเกิลเปิดศักราชปี 2026 ที่ตอบโต้กระแสวิจารณ์บนโลกโซเชียลด้วยความมั่นใจและอารมณ์ขัน\nชูแนวคิด “ไม่ชอบก็ปัดผ่านไปได้เลย” พร้อมไลน์เต้นคมกริบทั้งใน Official MV และ Performance Video\nแสดงทัศนคติที่เติบโตและหนักแน่นกว่าเดิมหลังผ่านคอนเสิร์ตใหญ่ครั้งแรก",
    thai: "[Hook / Key Chorus]\nIf you don't like it, just swipe (Swipe Up Up Up)\nIf you don't like it, just swipe away\nIf you dislike it, just swipe past — it's not hard, go ahead and swipe\n[Theme & Storytelling]\nKicks off 2026 by brushing off online noise with poise, swagger, and a playful wink\nChannels a simple boundary: if it is not for you, simply scroll past\nSharp choreography shines across both the Official MV and Performance Video",
    note: 'ซิงเกิลเปิดศักราชปี 2026 จาก DICE 1st Single Album 2 ปล่อยเมื่อวันที่ 14 มกราคม 2026',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Verse):** หยิบพฤติกรรมการไถหน้าจอในยุคโซเชียลมาเล่าอย่างมีชั้นเชิง\n- **ท่อนฮุค (Chorus):** ปลดปล่อยความกดดันด้วยประโยคติดหู *“Swipe Up Up Up”*\n- **การรับชม:** มีทั้ง [Official MV](https://www.youtube.com/watch?v=tyf_FoKSV9w) และ [Performance Video](https://www.youtube.com/watch?v=6W8mS9XApHo)',
  },
  {
    slug: 'lyrics-not-that-bad',
    title: 'แค่อกยังไม่เท่าไหล่ (Not That Bad)',
    artist: 'DICE',
    date: 'February 25, 2026',
    album: 'DICE 1st Single Album 2',
    duration: 'Single',
    mood: 'Pop-Rock · Underdog Anthem',
    videoId: 'DQLVa83jYsw',
    image: IMG.notThatBad,
    streamingUrl: 'https://DICEsonray.lnk.to/NotThatBad',
    orig: '[Hook / Key Chorus]\nแค่อกยังไม่เท่าไหล่ เจ็บใจก็ร้องออกมา\nแค่ในบางทีมีน้ำตา คงไม่ทำให้ถึงตาย\nI will roll it no matter how many times\n[Theme & Storytelling]\nเพลงป๊อปร็อกเพลงแรกของ DICE ที่ถ่ายทอดจิตวิญญาณ Underdog ของคนที่ไม่ยอมแพ้แม้จะล้มกี่ครั้ง\nสำนวน “แค่อกยังไม่เท่าไหล่” ให้กำลังใจว่าอุปสรรคที่เจออาจหนักหนาแต่ยังไม่เกินกว่าจะรับไหว\nประโยค “I will roll it” เชื่อมโยงชื่อวง DICE เข้ากับคำสัญญาว่าจะเดินหน้าต่อไม่หยุด',
    thai: '[Hook / Key Chorus]\nUp to the chest, not even to the shoulder — if it hurts, just cry it out\nHaving tears sometimes won’t be the end of us\nI will roll it no matter how many times\n[Theme & Storytelling]\nDICE’s first pop-rock anthem embodying an underdog spirit that refuses to stay down\nThe Thai idiom reassures listeners that even painful setbacks are still survivable\n“I will roll it” ties the band’s very name to their promise to keep pushing forward',
    note: 'เพลงป๊อปร็อกเพลงแรกของ DICE ที่สะท้อนมุมมองแบบ Underdog สู้ไม่ถอย ปล่อยเมื่อ 25 กุมภาพันธ์ 2026',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Verse):** ยอมรับความเจ็บปวดและน้ำตาอย่างตรงไปตรงมาแทนการฝืนยิ้ม\n- **ท่อนฮุค (Chorus):** ปลุกพลังใจว่าเรื่องร้ายยังไม่หนักจนเกินต้าน *“แค่อกยังไม่เท่าไหล่”*\n- **หมัดเด็ด (Bridge):** *“I will roll it no matter how many times”* กลายเป็นประโยคประจำตัววงในปี 2026',
  },
  {
    slug: 'lyrics-season',
    title: 'SEASON',
    artist: 'DICE',
    date: 'March 24, 2026',
    album: 'Special Single',
    duration: 'Special Single',
    mood: 'Warm Pop · Anniversary',
    videoId: 'hmMXm0Wd548',
    image: IMG.seasonMv,
    streamingUrl: 'https://www.youtube.com/watch?v=hmMXm0Wd548',
    orig: '[Hook / Key Chorus]\nAh ah ah ah through every season\nลมหนาวที่ผ่านมา ท้องฟ้าคงมืดช้า ๆ\nThis melody คง bloom เพราะมีเธออยู่ข้างกาย\n[Theme & Storytelling]\nซิงเกิลพิเศษที่ปล่อยในช่วงครบรอบเดบิวต์ 2 ปีของ DICE เพื่อขอบคุณทุกฤดูกาลที่ผ่านมาร่วมกัน\nเปรียบเทียบความทรงจำกับฤดูที่เปลี่ยนผ่าน จากวันที่หนาวเหน็บกลับมาเบ่งบานมีสีสันอีกครั้ง\nเสียงดนตรีละมุนอบอุ่นสะท้อนสายสัมพันธ์ที่เติบโตขึ้นระหว่าง DICE และ PRIZE',
    thai: '[Hook / Key Chorus]\nAh ah ah ah through every season\nWhen cold winds pass by, the sky gently fades to dusk\nThis melody keeps blooming because you are by my side\n[Theme & Storytelling]\nA special single honoring DICE’s second debut anniversary and every season shared so far\nTraces changing weather as a metaphor for hard times blooming back into color\nWarm, nostalgic melodies celebrate the bond that keeps growing with PRIZE',
    note: 'Special Single ของ DICE ปล่อยเมื่อวันที่ 24 มีนาคม 2026 ในช่วงครบรอบเดบิวต์ 2 ปีของวง',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **เปิดเรื่อง (Verse):** พาย้อนมองท้องฟ้าและลมหนาวที่เคยผ่านมาด้วยกัน\n- **ท่อนฮุค (Chorus):** เมโลดี้นี้จะยังคงเบ่งบานต่อไปตราบใดที่มีเธออยู่เคียงข้าง\n- **การรับชม:** [Official MV](https://www.youtube.com/watch?v=hmMXm0Wd548) และ [Official Audio](https://www.youtube.com/watch?v=GJ6X-55FqKY)',
  },
  {
    slug: 'lyrics-so-dern',
    title: 'โซ๊ะ เดิ้น (SO DERN)',
    artist: 'DICE',
    date: 'April 1, 2026',
    album: 'DICE 1st Single Album 2',
    duration: 'Single',
    mood: 'Dance Party · Playful Thai',
    videoId: 'J07WNboI0Sk',
    image: IMG.soDern,
    streamingUrl: 'https://DICEsonray.lnk.to/SODERN',
    orig: '[Hook / Key Chorus]\nแค่เดินยังสับ สับ สับ สับ มันเฟี้ยวซะจนใครก็มองควับ ควับ ควับ ควับ\nแล้วผมก็ได้เจอ you อะ baddie! สวยและเดิ้น ดูดี ใจจะวาย\nโซ๊ะเดิ้น เด้งกันเด๊ะ คนเดิ้น เด้งกันเด๊ะ โมเดิ้น เด้งกันเด๊ะ\n[Theme & Storytelling]\nเติมความสนุกแบบไทย ๆ ด้วยคำสแลงจังหวะจัดจ้าน “โซ๊ะเดิ้น” และ “โมเดิ้น”\nชื่นชมความมั่นใจและเสน่ห์สุดปังของคนตรงหน้าที่แค่เดินผ่านก็สะกดทุกสายตา\nออกแบบมาให้เป็นเพลงแดนซ์ชวนขยับตัวสำหรับทุกเวทีเทศกาลและแฟนคอนทั่วไทย',
    thai: '[Hook / Key Chorus]\nEven just walking, you slay so hard everyone turns their head in awe\nAnd then I met you — a baddie, stunning and bold, making my heart race\nSo Dern, bounce together! Stylish and modern, move to the beat\n[Theme & Storytelling]\nInjects lively Thai flair through cheeky slang celebrating bold confidence and style\nPraises someone whose presence alone steals every glance in the room\nBuilt as a high-energy festival crowd-pleaser across Thailand stages',
    note: 'ซิงเกิลลำดับที่ 3 ใน DICE 1st Single Album 2 ปล่อยเมื่อวันที่ 1 เมษายน 2026',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **ภาษาและลูกเล่น:** เล่นคำคล้องจอง *“โซ๊ะเดิ้น – คนเดิ้น – โมเดิ้น”* สร้างความจำติดหูในทันที\n- **บรรยากาศ:** คึกคัก มีอารมณ์ขัน เหมาะกับโชว์กลางแจ้งและเทศกาลสงกรานต์–เคานต์ดาวน์',
  },
  {
    slug: 'lyrics-smoke',
    title: 'ลองกอด (smoke) [DICEBLUE]',
    artist: 'DICEBLUE',
    date: 'July 22, 2026',
    album: 'DICEBLUE Unit Debut',
    duration: 'Unit Debut',
    mood: 'R&B Trap · Blue Flame',
    videoId: 'dRY8VQclRA4',
    image: IMG.smoke,
    streamingUrl: 'https://dicesonray.lnk.to/smoke',
    orig: '[Hook / Key Chorus]\nเพราะเธอแค่เข้ามาลองกอด ไม่ได้เข้ามาลองรัก\nส่วนฉันนั้นก็แค่ต้องการ มีเธอไว้แก้เหงาเหมือนกัน\nแต่พอมารู้ตัวอีกที อยากเก็บเธอเอาไว้ให้นาน\n[Theme & Storytelling]\nซิงเกิลเปิดตัวยูนิต DICEBLUE (ALEX, JAY, JISANG, OBO, CHEESE) ในคอนเซปต์ “เปลวไฟสีน้ำเงิน”\nเล่าความสัมพันธ์ที่เริ่มต้นแบบไม่ผูกมัด แต่กลับค่อย ๆ ถลำลึกและอยากรั้งไว้นานขึ้น\nซาวด์ R&B Trap นุ่มลึกดึงเสน่ห์เสียงร้องที่มีเอกลักษณ์ของทั้ง 5 สมาชิกอย่างชัดเจน',
    thai: "[Hook / Key Chorus]\nBecause you only came to try a hug, not to try falling in love\nAnd I only wanted someone beside me to chase the loneliness away too\nYet before I realized it, I wanted to hold onto you a little longer\n[Theme & Storytelling]\nDebut single of unit DICEBLUE (ALEX, JAY, JISANG, OBO, CHEESE) under the 'Blue Flame' concept\nExplores a casual embrace meant to cure loneliness that quietly turns into real attachment\nMoody R&B trap textures highlight the distinctive calm allure of all five members",
    note: 'ซิงเกิลเปิดตัวยูนิต DICEBLUE (ALEX · JAY · JISANG · OBO · CHEESE) ปล่อยเมื่อ 22 กรกฎาคม 2026',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **คอนเซปต์ยูนิต:** *The Calm Shades of DICE* — เปลวไฟสีน้ำเงินที่ร้อนแรงแต่แฝงความนิ่ง\n- **พัฒนาการอารมณ์:** เริ่มจากการ “ลองกอดแก้เหงา” จนรู้ตัวอีกทีก็ไม่อยากปล่อยมือไป',
  },
  {
    slug: 'lyrics-lock-pao',
    title: 'ล็อกเป้า (LOCK PAO) [DICERED]',
    artist: 'DICERED',
    date: 'August 22, 2026',
    album: 'DICERED Unit Debut',
    duration: 'Unit Debut',
    mood: 'Electro Hip-Hop · Heartbeat',
    videoId: 'r18mhrc0nUo',
    image: IMG.lockPao,
    streamingUrl: 'https://dicesonray.lnk.to/LOCKPAO',
    orig: '[Hook / Key Chorus]\nไม่รู้ว่าคนอื่นจ้องใคร ผมไม่สนใจ เพราะผมจ้องเล่นคุณ\nล็อกเป้า เป้า ล็อกเป้า เห็นเธอเข้าตา ก็แค่แวะมาเย้าหยอก\nแค่มาทักทาย ผมไม่ได้จะมาอ่อย\n[Theme & Storytelling]\nซิงเกิลเปิดตัวยูนิต DICERED (MIN, APO, MADDOC, OTTO, FRAME) ในคอนเซปต์ “เส้นชีพจร (Heartbeat Pulse)”\nสะท้อนความขี้เล่นกวน ๆ และพลังงาน Adrenaline ที่พุ่งพล่านเมื่อเจอคนที่ถูกใจ\nจังหวะกระแทกกระทั้นชวนจำท่อน “ล็อกเป้า” ตั้งแต่วินาทีแรกที่ได้ฟัง',
    thai: "[Hook / Key Chorus]\nI don't know who everyone else is staring at, I only have eyes for you\nLocked on, locked on — you caught my eye so I dropped by to tease\nJust saying hello, totally not trying to flirt\n[Theme & Storytelling]\nDebut single of unit DICERED (MIN, APO, MADDOC, OTTO, FRAME) under the 'Heartbeat Pulse' concept\nCaptures cheeky adrenaline-fueled confidence the moment someone steals your attention\nPunchy hooks make “LOCK PAO” an instant live-stage earworm",
    note: 'ซิงเกิลเปิดตัวยูนิต DICERED (MIN · APO · MADDOC · OTTO · FRAME) ปล่อยเมื่อ 22 สิงหาคม 2026',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **คอนเซปต์ยูนิต:** *The Energetic Shades of DICE* — จังหวะชีพจรที่พุ่งขึ้นไม่หยุด\n- **เสน่ห์ของเพลง:** การหยอกล้อแบบมั่นใจแต่แอบเขิน บอกว่าไม่ได้มาอ่อยแต่สายตาไม่เคยละจากเธอ',
  },
  {
    slug: 'lyrics-ter',
    title: 'รอ SIS (TER) [DICEBLUE]',
    artist: 'DICEBLUE',
    date: 'October 21, 2026',
    album: 'DICEBLUE Unit Single',
    duration: 'Unit Single',
    mood: 'Sweet R&B · Patient Love',
    videoId: 'C0DXctGPWxw',
    image: IMG.ter,
    streamingUrl: 'https://dicesonray.lnk.to/TER',
    orig: '[Hook / Key Chorus]\nแล้วพี่จะไปที่ไหน ไปกับใคร ผมก็จะรอพี่\nพี่จะทำอะไร นานแค่ไหน ผมก็จะรอนี่\nจะไม่ทักไปถาม ไม่โทรตาม ผมจะไม่เซ้าซี้\n[Theme & Storytelling]\nซิงเกิลที่ 2 ของยูนิต DICEBLUE ที่มาพร้อมมู้ดละมุนอ้อน ๆ และเล่นคำได้อย่างน่ารักในชื่อ “รอ SIS (TER)”\nเล่าความรักที่อดทน เข้าใจ และให้พื้นที่อีกฝ่ายโดยไม่ตามกดดัน\nปล่อย Streaming 8 ตุลาคม 2026 และตามด้วย Official MV วันที่ 21 ตุลาคม 2026',
    thai: "[Hook / Key Chorus]\nWherever you go, whoever you're with, I'll still be waiting for you\nWhatever you do, however long it takes, I'll wait right here\nI won't text to ask, I won't call to check — I won't bother you\n[Theme & Storytelling]\nDICEBLUE’s second unit single delivers warm, tender wordplay in the title “รอ SIS (TER)”\nPortrays patient devotion — giving space and trust without ever crowding the other person\nReleased on streaming October 8, 2026, followed by the Official MV on October 21, 2026",
    note: 'ซิงเกิลที่ 2 ของยูนิต DICEBLUE (Streaming 8 ต.ค. 2026 · Official MV 21 ต.ค. 2026)',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **กิมมิกชื่อเพลง:** เล่นคำระหว่างคำว่า *“ซิสเตอร์ (sister)”* กับการ *“รอพี่ / รอเธอ”*\n- **บรรยากาศ:** นุ่มนวล อบอุ่น แตกต่างจากความลุ่มลึกของซิงเกิลแรก *ลองกอด (smoke)*',
  },
  {
    slug: 'lyrics-teach-me',
    title: 'สอนที (Teach Me) feat. GALCHANIE [DICERED]',
    artist: 'DICERED feat. GALCHANIE',
    date: 'November 20, 2026',
    album: 'DICERED Unit Single',
    duration: 'Unit Single',
    mood: 'Pop R&B · Collaboration',
    videoId: 'WumsLvZhHhk',
    image: IMG.teachMe,
    streamingUrl: 'https://dicesonray.lnk.to/TeachMe',
    orig: '[Hook / Key Chorus]\nช่วยมาสอนที ว่ารักดี ๆ มันเป็นยังไง\nCan you teach me ทำให้ฉันนั้นรู้สึกดีได้ไหม\nโปรดเธอช่วยสอนให้ฉันเข้าใจที\n[Theme & Storytelling]\nซิงเกิลล่าสุดของยูนิต DICERED ที่ชวนศิลปินสาวเสียงสวย GALCHANIE มาร่วมฟีเจอริง\nเล่าความอยากเรียนรู้ว่าความรักที่ดีและอบอุ่นแท้จริงเป็นอย่างไรอย่างจริงใจและชวนเขิน\nการผสานเคมีเสียงร้องชาย–หญิงทำให้เพลงนี้กลายเป็นอีกหนึ่งไฮไลต์ส่งท้ายปี 2026',
    thai: "[Hook / Key Chorus]\nPlease come and teach me what a good kind of love feels like\nCan you teach me — could you make me feel that way too?\nPlease teach me so I can truly understand\n[Theme & Storytelling]\nDICERED’s latest single teams up with vocalist GALCHANIE for a silky collaboration\nExplores a sincere, curious wish to learn what healthy, heartwarming love truly feels like\nDynamic vocal chemistry makes this a standout highlight closing out 2026",
    note: 'ซิงเกิลคอลแลบส์ของยูนิต DICERED ร่วมกับ GALCHANIE ปล่อยเมื่อวันที่ 20 พฤศจิกายน 2026',
    storyGuide: '### โครงสร้างและความหมายของเพลง\n- **การร่วมงานพิเศษ:** เสียงร้องมีเสน่ห์ของ **GALCHANIE** เติมมิติตอบโต้กับ 5 หนุ่ม DICERED ได้อย่างลงตัว\n- **จุดเด่น:** การขยับจากโทนกวนจัดจ้านใน *ล็อกเป้า* มาสู่อารมณ์อ้อนที่ละมุนขึ้นแต่ยังเต็มไปด้วยจังหวะ',
  },
];

export const DEFAULT_BLOG_ARTICLES: BlogArticle[] = [
  // =========================================================================
  // 5 LATEST POSTS (Current December 2026 + 4 NEW Official Posters!)
  // =========================================================================
  {
    id: 'latest-iconsiam-ctw-countdown-2027',
    slug: 'latest-iconsiam-ctw-countdown-2027',
    title: 'ตารางขึ้นโชว์ส่งท้ายปี 30–31 ธ.ค. 2026: DICERED ที่ centralwOrld & DICE เปิดเวที ICONSIAM Countdown 2027',
    excerpt: 'เช็กเวลาขึ้นแสดงจริงจากโปสเตอร์ทางการล่าสุดทั้ง 2 เวทีใหญ่กลางกรุงเทพฯ วันที่ 30 ธันวาคม และ 31 ธันวาคม 2026',
    body: `## 30 ธันวาคม 2026 — THE COUNTDOWN UNFOLDS (centralwOrld)

จากโปสเตอร์ทางการของ **CENTRALPATTANA** ในงาน **THE COUNTDOWN UNFOLDS : 10 days before centralwOrld Bangkok Countdown 2027 Concert**

- **ศิลปิน:** **DICERED** (MIN, APO, MADDOC, OTTO, FRAME)
- **เวลาแสดง:** **19:00 – 19:30 น.** (ต่อด้วย PSYCHIC FEVER เวลา 19:30 – 20:00 น.)
- **สถานที่:** **Stage Outdoor Square C, centralwOrld**
- **การเข้าชม:** งานเปิด แฟน ๆ ให้กำลังใจรอบเวทีได้

![THE COUNTDOWN UNFOLDS centralwOrld Official Poster](${IMG.ctwCountdown})

---

## 31 ธันวาคม 2026 — Amazing Thailand Countdown 2027 (ICONSIAM)

จากโปสเตอร์ทางการ **31 DEC'26 @RIVER PARK — THE ULTIMATE COUNTDOWN CELEBRATION**

- **ศิลปิน:** **DICE** (ครบทั้ง 10 สมาชิก)
- **ช่วงเวลาแสดง:** **17:00 – 19:15 น.** ในช่วง *The Opening of the Ultimate Countdown Celebration* (ร่วมกับ Joey Phuwasit, Lena x Miu, Opening Ceremony และการแสดงโดรนชุดพิเศษ *The Sky Live Performance*)
- **สถานที่:** **River Park, ICONSIAM**
- **การรับชมสด:** งานเปิด และรับชม Live ทาง YouTube / Facebook : ICONSIAM

![ICONSIAM 31 DEC 2026 Official Poster](${IMG.iconsiamCountdown})`,
    category: 'THE LATEST',
    section: 'latest',
    author: 'PRIZE FOR DICE',
    date: 'December 23, 2026',
    readTime: '3 นาที',
    imageUrl: IMG.iconsiamCountdown,
    featured: true,
    heroRank: 1,
    tags: ['COUNTDOWN 2027', 'ICONSIAM', 'CENTRALWORLD', 'DICERED'],
    status: 'published',
    updatedAt: '2026-12-23T08:30:00.000Z',
  },
  {
    id: 'latest-bus-dice-fancon-usa-2027',
    slug: 'latest-bus-dice-fancon-usa-2027',
    title: 'ประกาศทางการ! LEAYDODEE x SONRAY Present BUS & DICE FANCON IN USA — LA (24 มี.ค.) & NYC (27 มี.ค. 2027)',
    excerpt: 'โปสเตอร์ทางการยืนยันวันจัดแฟนคอนสหรัฐอเมริกา 2 เมืองใหญ่ Los Angeles และ New York City ในเดือนมีนาคม 2027',
    body: `## กำหนดการทางการจากโปสเตอร์ LEAYDODEE x SONRAY

โปรเจกต์ร่วมพิเศษระหว่าง **BUS (because of you i shine)** และ **DICE** เตรียมเดินทางไปพบแฟน ๆ ถึงสหรัฐอเมริกาในเดือนมีนาคม 2027

### ตารางเมืองและวันแสดงจริง
- **Los Angeles (LA):** **24 มีนาคม 2027**
- **New York City (NYC):** **27 มีนาคม 2027**

ติดตามรายละเอียดผังที่นั่งและวันเปิดจำหน่ายบัตรได้ทางช่องทางทางการของ **SONRAY MUSIC** และ **LEAYDODEE**

![LEAYDODEE x SONRAY Present BUS & DICE FANCON IN USA](${IMG.busDiceUsa})`,
    category: 'THE LATEST',
    section: 'latest',
    author: 'SONRAY MUSIC · Announcement',
    date: 'December 2026',
    readTime: '2 นาที',
    imageUrl: IMG.busDiceUsa,
    featured: true,
    heroRank: 2,
    tags: ['USA FANCON', 'BUS & DICE', '2027'],
    status: 'published',
    updatedAt: '2026-12-23T08:30:00.000Z',
  },
  {
    id: 'latest-dicered-latam-tour-2027',
    slug: 'latest-dicered-latam-tour-2027',
    title: 'DICERED LATAM-TOUR 2027: เม็กซิโกซิตี (17 ก.พ.) และเซาเปาลู บราซิล (20 ก.พ. 2027)',
    excerpt: 'โปสเตอร์ทางการจาก FARMUSIC ENTERTAINMENT ยืนยันสถานที่และวันจัดทัวร์ลาตินอเมริกาของยูนิต DICERED ทั้ง 5 คน',
    body: `## ยืนยันวันและสถานที่จริง: DICERED LATAM-TOUR

ยูนิต **DICERED** (MIN, APO, MADDOC, OTTO, FRAME) เตรียมบุกอเมริกาใต้เป็นครั้งแรกในเดือนกุมภาพันธ์ 2027 ร่วมกับผู้จัด **FARMUSIC ENTERTAINMENT**

### ตารางการแสดงทางการ
- **17 กุมภาพันธ์ 2027:** **Foro La Paz** — เมืองเม็กซิโกซิตี (Ciudad de México, Mexico)
- **20 กุมภาพันธ์ 2027:** **Studio Stage** — เมืองเซาเปาลู (São Paulo, Brazil)

![DICERED LATAM-TOUR 2027 Official Poster](${IMG.diceredLatam})`,
    category: 'THE LATEST',
    section: 'latest',
    author: 'DICERED.SONRAY · Official Poster',
    date: 'December 2026',
    readTime: '2 นาที',
    imageUrl: IMG.diceredLatam,
    featured: true,
    heroRank: 3,
    tags: ['DICERED', 'LATAM TOUR', 'MEXICO', 'BRAZIL'],
    status: 'published',
    updatedAt: '2026-12-23T08:30:00.000Z',
  },
  {
    id: 'latest-dice-2027-roadmap',
    slug: 'latest-dice-2027-roadmap',
    title: 'เปิดแผน DICE 2027 ฉบับเต็ม: อัลบั้มชุดที่ 2, คอนเสิร์ตใหญ่ Union Hall และอัลบั้มยูนิต DICEBLUE / DICERED',
    excerpt: 'สรุปครบทุกโปรเจกต์จริงจากโปสเตอร์ DICE 2027 ตั้งแต่ต้นปี 2027 ยาวถึงสิงหาคม 2027',
    body: `## สรุปไทม์ไลน์จากโปสเตอร์ DICE 2027 (SONRAY MUSIC)

### กุมภาพันธ์ 2027
- **DICE THE 2ND ALBUM**
- **DICERED LATAM-TOUR** (17 ก.พ. เม็กซิโกซิตี · 20 ก.พ. เซาเปาลู)

### มีนาคม 2027
- **DICE THE 2ND CONCERT** ณ Union Hall, Union Mall
- **LEAYDODEE x SONRAY Present BUS & DICE FANCON IN USA** (24 มี.ค. LA · 27 มี.ค. NYC)

### สิงหาคม 2027
- **MIRACLE x SONRAY LIVE IN VIENTIANE, LAOS** โดย L.I.T POP MUSIC FESTIVAL
- **SONRAY CONCERT** ณ Queen Sirikit National Convention Center (QSNCC)

### โปรเจกต์อัลบั้มยูนิตปี 2027
- **DICEBLUE THE 1ST ALBUM**
- **DICERED THE 1ST ALBUM**

![DICE 2027 Official Roadmap Poster](${IMG.dice2027Stage})`,
    category: 'THE LATEST',
    section: 'latest',
    author: 'SONRAY MUSIC · Archive',
    date: 'December 2026',
    readTime: '3 นาที',
    imageUrl: IMG.dice2027Stage,
    featured: true,
    heroRank: 4,
    tags: ['DICE 2027', 'ROADMAP', 'DICEBLUE', 'DICERED'],
    status: 'published',
    updatedAt: '2026-12-23T08:30:00.000Z',
  },
  {
    id: 'latest-dice-subunits-2026',
    slug: 'latest-dice-subunits-2026',
    title: 'สรุป 2 ยูนิตปี 2026: DICEBLUE & DICERED — ซิงเกิลล่าสุด ‘สอนที (Teach Me)’ และ ‘รอ SIS (TER)’',
    excerpt: 'รวมรายชื่อสมาชิก 5+5 คน วันปล่อยเพลงจริง และลิงก์รับชม MV ทางการครบทั้ง 4 ซิงเกิลยูนิต',
    body: `## DICERED — The Energetic Shades of DICE (Heartbeat Pulse)
สมาชิก: **MIN · APO · MADDOC · OTTO · FRAME**
- **สอนที (Teach Me) feat. GALCHANIE** — 20 พ.ย. 2026 ([Official MV](https://www.youtube.com/watch?v=WumsLvZhHhk))
- **ล็อกเป้า (LOCK PAO)** — 22 ส.ค. 2026 ([Official MV](https://www.youtube.com/watch?v=r18mhrc0nUo))

## DICEBLUE — The Calm Shades of DICE (Blue Flame)
สมาชิก: **ALEX · JAY · JISANG · OBO · CHEESE**
- **รอ SIS (TER)** — Streaming 8 ต.ค. / MV 21 ต.ค. 2026 ([Official MV](https://www.youtube.com/watch?v=C0DXctGPWxw))
- **ลองกอด (smoke)** — 22 ก.ค. 2026 ([Official MV](https://www.youtube.com/watch?v=dRY8VQclRA4))

![DICERED feat. GALCHANIE Teach Me Official MV](${IMG.teachMe})`,
    category: 'THE LATEST',
    section: 'latest',
    author: 'PRIZE FOR DICE',
    date: 'November 20, 2026',
    readTime: '3 นาที',
    imageUrl: IMG.teachMe,
    heroRank: 5,
    tags: ['DICEBLUE', 'DICERED', 'TEACH ME', 'TER'],
    status: 'published',
    updatedAt: '2026-11-20T09:00:00.000Z',
  },

  // =========================================================================
  // 17 REAL DISCOGRAPHY & ORGANIZED BILINGUAL GUIDES
  // =========================================================================
  ...REAL_SONGS.map((song, idx) => ({
    id: song.slug,
    slug: song.slug,
    title: song.title,
    excerpt: song.note,
    body: `## ข้อมูลเพลงอย่างเป็นทางการ

- **ศิลปิน:** ${song.artist}
- **อัลบั้ม / โปรเจกต์:** ${song.album}
- **วันปล่อย:** ${song.date}
- **แนวเพลง / อารมณ์:** ${song.mood}
- **ความยาว / ประเภท:** ${song.duration}
- **สังกัด:** SONRAY MUSIC / TADA LABELS

## ช่องทางรับชมและฟังเนื้อเพลงฉบับเต็ม (Official)
- **Official MV:** [รับชมบน YouTube (TADA LABELS)](https://www.youtube.com/watch?v=${song.videoId})
- **Streaming & Lyrics:** [ฟังและอ่านเนื้อเพลงเต็มทุกแพลตฟอร์ม](${song.streamingUrl})

${song.storyGuide}

![${song.title}](${song.image})`,
    category: 'LYRICS',
    section: 'discography' as const,
    author: 'TADA LABELS · Official Data',
    date: song.date,
    readTime: '4 นาที',
    imageUrl: song.image,
    tags: ['LYRICS', song.artist, song.album.toUpperCase()],
    originalLyrics: song.orig,
    thaiLyrics: song.thai,
    songMeta: {
      album: song.album,
      releaseDate: song.date,
      label: 'SONRAY MUSIC / TADA LABELS',
      streamingUrl: song.streamingUrl,
    },
    status: 'published' as const,
    updatedAt: `2026-12-${String(1 + (idx % 22)).padStart(2, '0')}T08:30:00.000Z`,
  })),

  // =========================================================================
  // 4 STORY CARDS + 5 STORY ARCHIVE (100% Real Verified DICE History)
  // =========================================================================
  {
    id: 'story-mystic-roll-concert',
    slug: 'story-mystic-roll-concert',
    title: 'DICE THE FIRST CONCERT : THE MYSTIC ROLL (6 กันยายน 2025) และสารคดีเบื้องหลังครบ 3 EP',
    excerpt: 'คอนเสิร์ตใหญ่ครั้งแรกของ DICE ณ ธันเดอร์โดม เมืองทองธานี พร้อมลิงก์สารคดีทางการ EP.1–EP.3 ทางช่อง DICE.SONRAY',
    body: `## คอนเสิร์ตใหญ่ครั้งแรกที่ธันเดอร์โดม เมืองทองธานี

**DICE THE FIRST CONCERT : THE MYSTIC ROLL** จัดขึ้นอย่างเป็นทางการเมื่อวันที่ **6 กันยายน 2025** ณ **Thunder Dome, Muang Thong Thani**

### ลิงก์สารคดีเบื้องหลังอย่างเป็นทางการ (DICE.SONRAY)
- [EP.1 — DICE THE FIRST CONCERT DOCUMENTARY](https://www.youtube.com/watch?v=euq5-N7R-0k)
- [EP.2 — DICE THE FIRST CONCERT DOCUMENTARY](https://www.youtube.com/watch?v=qYdND2rM1AE)
- [EP.3 — DICE THE FIRST CONCERT DOCUMENTARY](https://www.youtube.com/watch?v=U5aq3LzeiGs)

![DICE THE FIRST CONCERT DOCUMENTARY EP.1](${IMG.concertDoc1})`,
    category: 'THE STORY',
    section: 'story',
    author: 'DICE.SONRAY · Archive',
    date: 'September 6, 2025',
    readTime: '4 นาที',
    imageUrl: IMG.concertDoc1,
    featured: true,
    tags: ['THE MYSTIC ROLL', 'CONCERT', 'DOCUMENTARY'],
    status: 'published',
    updatedAt: '2025-09-06T08:00:00.000Z',
  },
  {
    id: 'story-busking-tour-15-provinces',
    slug: 'story-busking-tour-15-provinces',
    title: '“ไดซ์บัสกิ้งทัวร์ทั่วไทย 15 จังหวัด” & แฟนคอนทัวร์ 4 จังหวัดทั่วประเทศ (ปี 2026)',
    excerpt: 'บันทึกการเดินทางพบแฟนคลับทั่วไทยทั้งสารคดี 4 EP และ DICE THE ENTERTAINER : THE 1st THAILAND FANCON TOUR',
    body: `## สารคดี “ไดซ์บัสกิ้งทัวร์ทั่วไทย 15 จังหวัด” (สิงหาคม 2026)
- **EP.1:** 10 สิงหาคม 2026
- **EP.2:** 17 สิงหาคม 2026
- **EP.3:** 24 สิงหาคม 2026
- **EP.4 (Final EP):** 31 สิงหาคม 2026

## DICE THE ENTERTAINER : THE 1st THAILAND FANCON TOUR
- **หาดใหญ่:** 22 ส.ค. 2026 (Central Hatyai) — [เบื้องหลังตอนหาดใหญ่](https://www.youtube.com/watch?v=r7EYTztREmc)
- **พิษณุโลก:** 5 ก.ย. 2026 (KNECC)
- **โคราช:** 12 ก.ย. 2026 (Central Korat)
- **เชียงใหม่:** 26 ก.ย. 2026 (หอประชุมมหาวิทยาลัยเชียงใหม่)

![DICE THE FIRST CONCERT DOCUMENTARY EP.2](${IMG.concertDoc2})`,
    category: 'THE STORY',
    section: 'story',
    author: 'DICE.SONRAY · Archive',
    date: 'September 26, 2026',
    readTime: '4 นาที',
    imageUrl: IMG.entertainerHatyai,
    tags: ['BUSKING TOUR', 'THE ENTERTAINER'],
    status: 'published',
    updatedAt: '2026-09-26T08:00:00.000Z',
  },
  {
    id: 'story-diceblue-official-identity',
    slug: 'story-diceblue-official-identity',
    title: 'DICEBLUE — แนวคิดโลโก้อย่างเป็นทางการ: “เปลวไฟสีน้ำเงิน (Blue Flame)” ของ 5 สมาชิก',
    excerpt: 'ข้อมูลจากเอกสารดีไซน์โลโก้อย่างเป็นทางการของ DICEBLUE (ALEX, JAY, JISANG, OBO, CHEESE)',
    body: `## DICEBLUE: The Calm Shades of DICE

ตัวตนของสมาชิกทั้ง 5 คน (**ALEX, JAY, JISANG, OBO, CHEESE**) เปรียบเสมือน **‘เปลวไฟสีน้ำเงิน’ (BLUE FLAME)** ซึ่งเป็นส่วนของเปลวไฟที่อุณหภูมิสูงร้อนแรง แต่กลับแฝงด้วยความนิ่งน่าค้นหา

การออกแบบนำรูปทรงเปลวไฟมาผ่านกระบวนการ **Distortion** เปลี่ยนเส้นสายอ่อนไหวให้เป็นโครงสร้าง **Grid System** สำหรับขึ้น Typo จนเกิดเป็นโลโก้ **DICEBLUE** ที่คมชัดทรงพลัง

![DICEBLUE Official Emblem](${IMG.diceblueEmblem})`,
    category: 'THE STORY',
    section: 'story',
    author: 'SONRAY MUSIC · Design Note',
    date: 'July 22, 2026',
    readTime: '3 นาที',
    imageUrl: IMG.diceblueEmblem,
    tags: ['DICEBLUE', 'BRAND IDENTITY'],
    status: 'published',
    updatedAt: '2026-07-22T08:00:00.000Z',
  },
  {
    id: 'story-dicered-official-identity',
    slug: 'story-dicered-official-identity',
    title: 'DICERED — แนวคิดโลโก้อย่างเป็นทางการ: “เส้นชีพจร (Heartbeat Pulse)” ของ 5 สมาชิก',
    excerpt: 'ข้อมูลจากเอกสารดีไซน์โลโก้อย่างเป็นทางการของ DICERED (MIN, APO, MADDOC, OTTO, FRAME)',
    body: `## DICERED: The Energetic Shades of DICE

ตัวตนของสมาชิกทั้ง 5 คน (**MIN, APO, MADDOC, OTTO, FRAME**) เปรียบเสมือน **‘HEARTBEAT PULSE’** หรือ **‘เส้นชีพจร’** ที่สะท้อนจังหวะหัวใจที่พุ่งพล่านจากพลังงาน **Adrenaline**

การออกแบบหยิบตารางมอนิเตอร์วัดชีพจรมาผ่านกระบวนการ **Distortion** ปรับองศาเส้นสายให้คล้ายไดนามิกการเคลื่อนไหวของชีพจรจนเป็นโครงสร้าง **Grid System** ของโลโก้ **DICERED**

![DICERED Official Emblem](${IMG.diceredEmblem})`,
    category: 'THE STORY',
    section: 'story',
    author: 'SONRAY MUSIC · Design Note',
    date: 'August 22, 2026',
    readTime: '3 นาที',
    imageUrl: IMG.diceredEmblem,
    tags: ['DICERED', 'BRAND IDENTITY'],
    status: 'published',
    updatedAt: '2026-08-22T08:00:00.000Z',
  },
  {
    id: 'story-archive-mona-lisa',
    slug: 'story-archive-mona-lisa',
    title: '19 มีนาคม 2024: วันเดบิวต์อย่างเป็นทางการของ DICE กับซิงเกิล ‘Mona Lisa’',
    excerpt: 'จุดเริ่มต้นของบอยกรุ๊ป 10 สมาชิกจาก 789SURVIVAL ภายใต้ SONRAY MUSIC',
    body: `## ก้าวแรกของ DICE\n\nDICE เดบิวต์อย่างเป็นทางการเมื่อวันที่ **19 มีนาคม 2024** ด้วยซิงเกิล **‘Mona Lisa’** ทางช่อง YouTube **TADA LABELS**`,
    category: 'THE STORY',
    section: 'story',
    author: 'PRIZE FOR DICE',
    date: 'March 19, 2024',
    readTime: '2 นาที',
    imageUrl: IMG.monaLisa,
    tags: ['MONA LISA', 'DEBUT'],
    status: 'published',
    updatedAt: '2024-03-19T08:00:00.000Z',
  },
  {
    id: 'story-archive-ten-members',
    slug: 'story-archive-ten-members',
    title: 'รู้จักสมาชิกทั้ง 10 คนของ DICE — ชื่อจริง วันเกิด การศึกษา และ Instagram จริง',
    excerpt: 'รวมประวัติจริงของ MIN, ALEX, JAY, APO, JISANG, OBO, CHEESE, MADDOC, OTTO และ FRAME',
    body: `## รายชื่อสมาชิกอย่างเป็นทางการ (10 คน)

- **MIN (มิน)** — ธนกฤต ยิ่งวัฒนกุล (9 พ.ค. 2001) · ม.เชียงใหม่ · IG: @min.diceofficial
- **ALEX (อเล็กซ์)** — อเล็กซานเดอร์ บัคแลนด์ (24 ส.ค. 2003) · มศว · IG: @alex.diceofficial
- **JAY (เจย์)** — กาญจน์โสภณ วิรุณนิติพนธ์ (23 ก.ค. 2004) · มศว · IG: @jay.diceofficial
- **APO (อาโป)** — วชิรากร รักษาสุวรรณ (18 ม.ค. 2005) · ม.กรุงเทพ · IG: @apo.diceofficial
- **JISANG (จีซัง)** — อคิรา คิม (3 ต.ค. 2005) · ม.กรุงเทพ · IG: @jisang.diceofficial
- **OBO (โอโบ)** — อภิณัฏฐ์ เปี่ยมกุลวนิช (17 พ.ย. 2005) · ม.กรุงเทพ · IG: @obo.diceofficial
- **CHEESE (ชีส)** — ชยพล เขียวเอี่ยม (15 พ.ค. 2006) · มศว · IG: @cheese.diceofficial
- **MADDOC (แมดดอค)** — แมดดอค เดวีส์ (28 พ.ย. 2006) · จุฬาลงกรณ์มหาวิทยาลัย · IG: @maddoc.diceofficial
- **OTTO (อ๊อตโต้)** — สิปปวิชญ์ พงษ์วชิรินทร์ (21 มิ.ย. 2007) · ม.ธรรมศาสตร์ · IG: @otto.diceofficial
- **FRAME (เฟรม)** — ธนันณัฐ สิทธิพันธุ์กุล (21 ธ.ค. 2008) · สาธิต มศว ประสานมิตร · IG: @frame.diceofficial`,
    category: 'THE STORY',
    section: 'story',
    author: 'PRIZE FOR DICE',
    date: 'March 17, 2024',
    readTime: '4 นาที',
    imageUrl: IMG.concertDoc3,
    tags: ['MEMBERS', 'PROFILE'],
    status: 'published',
    updatedAt: '2024-03-17T08:00:00.000Z',
  },
  {
    id: 'story-archive-possibilities',
    slug: 'story-archive-possibilities',
    title: '‘POSSIBILITIES’ สตูดิโออัลบั้มชุดแรก (1 ก.ย. 2025) — รวมครบ 9 เพลง 33:25 นาที',
    excerpt: 'รายชื่อแทร็กจริงเรียงตามลำดับในอัลบั้มเต็มชุดแรกภายใต้ SONRAY MUSIC / Universal Music Thailand',
    body: `## รายชื่อเพลงครบทั้ง 9 แทร็ก
1. **Mona Lisa** (3:49) — 19 มี.ค. 2024
2. **โคตรชอบเลยอ่ะ (Hey! I Like You)** (3:54) — 26 มิ.ย. 2024
3. **Trap U** (4:24) — 28 ส.ค. 2024
4. **Yes Man** (3:24) — 12 ต.ค. 2024
5. **พูดไม่ฟัง (Comeback No Comeback)** (3:54) — 23 พ.ย. 2024
6. **ยิ่งคบยิ่งไม่รัก (Why?)** (3:25) — 30 เม.ย. 2025
7. **Bang!** (3:34) — 17 มี.ค. 2025
8. **y(our) song** (3:40) — 11 มิ.ย. 2025
9. **Billionaire** (3:17) — 27 ส.ค. 2025`,
    category: 'THE STORY',
    section: 'story',
    author: 'PRIZE FOR DICE',
    date: 'September 1, 2025',
    readTime: '3 นาที',
    imageUrl: IMG.billionaire,
    tags: ['POSSIBILITIES', 'ALBUM'],
    status: 'published',
    updatedAt: '2025-09-01T08:00:00.000Z',
  },
  {
    id: 'story-archive-why-single',
    slug: 'story-archive-why-single',
    title: '‘ยิ่งคบยิ่งไม่รัก (Why?)’ (30 เมษายน 2025) — แทร็กที่ 6 ในอัลบั้ม POSSIBILITIES',
    excerpt: 'ซิงเกิลความยาว 3:25 นาที พร้อม Official MV ทางช่อง TADA LABELS',
    body: `ปล่อยเมื่อวันที่ 30 เมษายน 2025 [รับชม Official MV](https://www.youtube.com/watch?v=KMph40w8Lo4)`,
    category: 'THE STORY',
    section: 'story',
    author: 'PRIZE FOR DICE',
    date: 'April 30, 2025',
    readTime: '2 นาที',
    imageUrl: IMG.why,
    tags: ['WHY', 'POSSIBILITIES'],
    status: 'published',
    updatedAt: '2025-04-30T08:00:00.000Z',
  },
  {
    id: 'story-archive-prize-fandom',
    slug: 'story-archive-prize-fandom',
    title: 'PRIZE (ไพรซ์) — ชื่อแฟนด้อมอย่างเป็นทางการของวง DICE',
    excerpt: 'ข้อมูลอัตลักษณ์ชื่อแฟนคลับและโลโก้ PRIZE อย่างเป็นทางการ',
    body: `**PRIZE (ไพรซ์)** คือชื่อแฟนคลับอย่างเป็นทางการของวง **DICE** (SONRAY MUSIC) เพื่อสื่อถึงของขวัญและกำลังใจล้ำค่าที่อยู่เคียงข้างวงตั้งแต่วันแรก`,
    category: 'THE STORY',
    section: 'story',
    author: 'PRIZE FOR DICE',
    date: 'March 19, 2024',
    readTime: '2 นาที',
    imageUrl: IMG.prizeWhiteOnBlack,
    tags: ['PRIZE', 'FANDOM'],
    status: 'published',
    updatedAt: '2024-03-19T08:00:00.000Z',
  },

  // =========================================================================
  // 4 CRITIC + 3 INTERVIEW (Strictly aligned to real analyses & media interviews)
  // =========================================================================
  {
    id: 'critic-new-logo-design',
    slug: 'critic-new-logo-design',
    title: 'อ่านแนวคิด ‘DICE NEW LOGO’ — จากรูปทรงลูกเต๋า 3D สู่ Grid System ที่ซ่อนกิมมิกไว้ในตัวอักษร C',
    excerpt: 'ถอดความจริงจากเอกสารดีไซน์โลโก้ทางการของ DICE ทั้งรูปทรงสมมาตรและเส้นเฉียงของตัว I และ E',
    body: `## ข้อมูลจากเอกสารแนวคิดโลโก้อย่างเป็นทางการ

- เริ่มต้นจาก **‘ลูกเต๋า’** ที่นำรูปทรง **3D** มาคลี่ Pattern เพื่อสร้างเป็น **Grid System** สำหรับขึ้นคำว่า **‘DICE’** แบบสมมาตร
- แอบซ่อนกิมมิกรูปทรง **ลูกเต๋า** ไว้ใน Space ของตัวอักษร **‘C’** เพื่อเป็น Iconic Signature ของวง
- เส้นเฉียงบริเวณตัว **‘I’** และ **‘E’** ได้แรงบันดาลใจจากทิศทางการทอยลูกเต๋าไปข้างหน้า สื่อถึง Energy ที่พร้อมเติบโตไม่หยุดยั้ง

![DICE New Logo Concept Sheet](${IMG.diceLogoConcept})`,
    category: 'THE CRITIC',
    section: 'critic',
    author: 'SONRAY MUSIC · Design Archive',
    date: 'July 15, 2026',
    readTime: '3 นาที',
    imageUrl: IMG.diceNewLogo,
    featured: true,
    tags: ['CRITIC', 'DESIGN', 'LOGO'],
    status: 'published',
    updatedAt: '2026-07-15T08:00:00.000Z',
  },
  {
    id: 'critic-not-that-bad-poprock',
    slug: 'critic-not-that-bad-poprock',
    title: '‘แค่อกยังไม่เท่าไหล่ (Not That Bad)’ — การขยับสู่ดนตรีป๊อปร็อกเพลงแรกและคอนเซปต์ Underdog',
    excerpt: 'วิเคราะห์ทิศทางเสียงเพลงใหม่ของ DICE จากป็อปแดนซ์สู่ป๊อปร็อกใน DICE 1st Single Album 2',
    body: `## ก้าวใหม่ทางดนตรีใน DICE 1st Single Album 2

ในซิงเกิล **‘แค่อกยังไม่เท่าไหล่ (Not That Bad)’** (25 กุมภาพันธ์ 2026) วง DICE นำเสนองานแนว **ป๊อปร็อก (Pop-Rock)** เป็นครั้งแรก พร้อมคอนเซปต์ **Underdog** ที่เล่าถึงการล้มและลุกขึ้นสู้ต่อแม้มีน้ำตา

[รับชม Official MV](https://www.youtube.com/watch?v=DQLVa83jYsw)

![DICE แค่อกยังไม่เท่าไหล่ Official MV](${IMG.notThatBad})`,
    category: 'THE CRITIC',
    section: 'critic',
    author: 'PRIZE FOR DICE · Music Note',
    date: 'February 25, 2026',
    readTime: '3 นาที',
    imageUrl: IMG.notThatBad,
    tags: ['CRITIC', 'NOT THAT BAD', 'POP ROCK'],
    status: 'published',
    updatedAt: '2026-02-25T08:00:00.000Z',
  },
  {
    id: 'critic-swipe-up-mv-perf',
    slug: 'critic-swipe-up-mv-perf',
    title: 'เปรียบเทียบงานภาพและเพอร์ฟอร์แมนซ์: DICE ‘SWIPE UP’ Official MV vs Performance Video',
    excerpt: 'ดูทั้งสองเวอร์ชันทางการจากช่อง TADA LABELS สำหรับซิงเกิลเปิดศักราชปี 2026',
    body: `## สองมุมมองของซิงเกิล SWIPE UP
- [DICE 'SWIPE UP' OFFICIAL MV](https://www.youtube.com/watch?v=tyf_FoKSV9w)
- [DICE 'SWIPE UP' Performance Video](https://www.youtube.com/watch?v=6W8mS9XApHo)

![DICE SWIPE UP Performance Video](${IMG.swipeUpPerf})`,
    category: 'THE CRITIC',
    section: 'critic',
    author: 'PRIZE FOR DICE',
    date: 'January 14, 2026',
    readTime: '2 นาที',
    imageUrl: IMG.swipeUpPerf,
    tags: ['CRITIC', 'SWIPE UP'],
    status: 'published',
    updatedAt: '2026-01-14T08:00:00.000Z',
  },
  {
    id: 'critic-diceblue-vs-dicered',
    slug: 'critic-diceblue-vs-dicered',
    title: 'เทียบ 2 คอนเซปต์ยูนิต: Blue Flame (DICEBLUE) vs Heartbeat Pulse (DICERED)',
    excerpt: 'วิเคราะห์การแบ่งสีสัน 5+5 สมาชิก แนวดนตรี และโครงสร้างกราฟิกที่มาจากเอกสารทางการ',
    body: `## ตารางเปรียบเทียบอย่างเป็นทางการ
- **DICEBLUE:** Alex, Jay, Jisang, Obo, Cheese · คอนเซปต์ **Blue Flame** · *ลองกอด (smoke)*, *รอ SIS (TER)*
- **DICERED:** Min, Apo, Maddoc, Otto, Frame · คอนเซปต์ **Heartbeat Pulse** · *ล็อกเป้า (LOCK PAO)*, *สอนที (Teach Me)*

![DICEBLUE Official Concept](${IMG.diceblueConcept})`,
    category: 'THE CRITIC',
    section: 'critic',
    author: 'PRIZE FOR DICE',
    date: 'November 20, 2026',
    readTime: '3 นาที',
    imageUrl: IMG.diceblueConcept,
    tags: ['CRITIC', 'DICEBLUE', 'DICERED'],
    status: 'published',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'interview-chairs-to-share-ep61',
    slug: 'interview-chairs-to-share-ep61',
    title: 'THE STANDARD POP — Chairs to Share EP.61: “DICE จากวันที่ผิดหวัง สู่โอกาสครั้งใหม่ที่จะพยุงกันให้ถึงปลายทาง”',
    excerpt: 'บทสัมภาษณ์จริงเมื่อวันที่ 7 พฤศจิกายน 2024 กับคำว่า “พยุง” และแคปซูลกาลเวลา 20 ปีข้างหน้า',
    body: `## รายการ Chairs to Share EP.61 (THE STANDARD POP)
- **วันเผยแพร่:** 7 พฤศจิกายน 2024
- **ช่องทาง:** YouTube **THE STANDARD POP**

### ประเด็นสำคัญในบทสัมภาษณ์
- ย้อนเล่าความผิดหวังก่อนฟอร์มวง และการตัดสินใจลงเรือลำเดียวกัน
- คำว่า **“พยุง”** ที่สมาชิกใช้แทนความหมายของการประคับประคองกันในวง
- กิจกรรม **แคปซูลกาลเวลา** เขียนจดหมายถึงกันและถึงแฟนคลับ **PRIZE** ในอีก 20 ปีข้างหน้า

![DICE BANG! Official MV](${IMG.bang})`,
    category: 'THE INTERVIEW',
    section: 'interview',
    author: 'THE STANDARD POP · Archive',
    date: 'November 7, 2024',
    readTime: '4 นาที',
    imageUrl: IMG.bang,
    featured: true,
    tags: ['INTERVIEW', 'THE STANDARD POP'],
    status: 'published',
    updatedAt: '2024-11-07T08:00:00.000Z',
  },
  {
    id: 'interview-mint-vol21-debut',
    slug: 'interview-mint-vol21-debut',
    title: 'Mint Magazine Thailand — Mint Vol.21 & Mint Debut: ทำความรู้จัก 10 หนุ่ม DICE หลังจบ 789SURVIVAL',
    excerpt: 'บันทึกคอลัมน์แฟชั่นและบทสัมภาษณ์เปิดตัวจริงของทั้ง 10 สมาชิกจาก 789SURVIVAL',
    body: `## Mint Debut · Mint Vol.21

**Mint Magazine Thailand** เล่มที่ 21 พาทั้ง 10 สมาชิกวง **DICE** จากรายการ **789SURVIVAL** (ภายใต้ค่าย **SONRAY MUSIC**) มาถ่ายแบบแฟชั่นเซ็ตแรกพร้อมบทสัมภาษณ์แนะนำตัวตน

![DICE โคตรชอบเลยอ่ะ Official MV](${IMG.heyILikeYou})`,
    category: 'THE INTERVIEW',
    section: 'interview',
    author: 'Mint Magazine · Archive',
    date: 'April 2024',
    readTime: '3 นาที',
    imageUrl: IMG.heyILikeYou,
    tags: ['INTERVIEW', 'MINT MAGAZINE'],
    status: 'published',
    updatedAt: '2024-04-15T08:00:00.000Z',
  },
  {
    id: 'interview-the-standard-not-that-bad',
    slug: 'interview-the-standard-not-that-bad',
    title: 'THE STANDARD — เบื้องหลังซิงเกิลป๊อปร็อก ‘แค่อกยังไม่เท่าไหล่ (Not That Bad)’ และตัวตน Underdog',
    excerpt: 'สรุปประเด็นสื่อจริงเกี่ยวกับการเติบโตสู่แนวป๊อปร็อกครั้งแรกของวงในเดือนกุมภาพันธ์ 2026',
    body: `## รายงานและบทสัมภาษณ์โดย THE STANDARD (กุมภาพันธ์ 2026)

- ซิงเกิลป๊อปร็อกเพลงแรกในเส้นทางศิลปินของวง **DICE**
- เปรียบเทียบอุปสรรคด้วยสำนวน *“แค่อกยังไม่เท่าไหล่”*
- ตอกย้ำภาพลักษณ์วงที่ไม่ยอมแพ้แม้ผ่านการแข่งขันและบททดสอบหลายครั้ง

![DICE แค่อกยังไม่เท่าไหล่ Official MV](${IMG.notThatBad})`,
    category: 'THE INTERVIEW',
    section: 'interview',
    author: 'THE STANDARD · Archive',
    date: 'February 2026',
    readTime: '3 นาที',
    imageUrl: IMG.notThatBad,
    tags: ['INTERVIEW', 'THE STANDARD'],
    status: 'published',
    updatedAt: '2026-02-26T08:00:00.000Z',
  },

  // =========================================================================
  // ALL THINGS DICE (5 categories cleanly mapped 1:1)
  // =========================================================================
  {
    id: 'at-anniversary-2026',
    slug: 'at-anniversary-2026',
    title: 'DICE ANNIVERSARY: ครบรอบ 2 ปีเดบิวต์ (19 มี.ค. 2024 – 19 มี.ค. 2026) และเส้นทางสู่ปีที่ 3',
    excerpt: 'สรุปหมุดหมายจริงตั้งแต่ซิงเกิลแรก Mona Lisa จนถึงเคานต์ดาวน์ 2027 และแผนทัวร์โลกปี 2027',
    body: `## ไทม์ไลน์หมุดหมายจริง 2024–2027
- **19 มี.ค. 2024:** เดบิวต์ซิงเกิล *Mona Lisa*
- **1 ก.ย. 2025:** สตูดิโออัลบั้มชุดแรก *POSSIBILITIES* (9 เพลง)
- **6 ก.ย. 2025:** คอนเสิร์ตใหญ่ *THE MYSTIC ROLL* ณ ธันเดอร์โดม
- **ม.ค.–เม.ย. 2026:** *SWIPE UP*, *แค่อกยังไม่เท่าไหล่*, *SEASON*, *โซ๊ะ เดิ้น*
- **ก.ค.–พ.ย. 2026:** ยูนิต *DICEBLUE* & *DICERED*, *THE 1st THAILAND FANCON TOUR*, *The DICEcovery in Taipei*
- **30–31 ธ.ค. 2026:** *centralwOrld* (DICERED) & *ICONSIAM Countdown 2027* (DICE)
- **ก.พ.–มี.ค. 2027:** *DICERED LATAM-TOUR*, *DICE THE 2ND ALBUM*, *DICE THE 2ND CONCERT*, *BUS & DICE FANCON IN USA*

![DICE SEASON Official Audio](${IMG.seasonAudio})`,
    category: 'DICE ANNIVERSARY',
    section: 'allthings',
    author: 'PRIZE FOR DICE',
    date: 'December 2026',
    readTime: '3 นาที',
    imageUrl: IMG.seasonAudio,
    featured: true,
    tags: ['ANNIVERSARY', 'TIMELINE'],
    status: 'published',
    updatedAt: '2026-12-23T08:30:00.000Z',
  },
  {
    id: 'at-howto-official-links',
    slug: 'at-howto-official-links',
    title: 'HOW TO: รวมช่องทางสตรีมมิงและโซเชียลมีเดียอย่างเป็นทางการของ DICE (SONRAY MUSIC)',
    excerpt: 'ลิงก์แท้ 100% สำหรับ Spotify, Apple Music, YouTube, JOOX, Instagram, X, Facebook และ TikTok',
    body: `## ช่องทางสตรีมมิงทางการ
- [Spotify — DICE](https://open.spotify.com/artist/4TowSWXul9J5jxTyntRJEv?si=xH0sY0chSISGHZcQTrGCoA)
- [Apple Music — DICE](https://music.apple.com/th/artist/dice/1735958668)
- [YouTube Music — @DICE.SONRAY](https://music.youtube.com/@DICE.SONRAY)
- [JOOX — DICE](https://www.joox.com/th/artist/IDHRq1lQ+7rDUPVk7dUaRA==)

## โซเชียลมีเดียทางการ
- [YouTube — TADA Labels](https://www.youtube.com/@TADALabels)
- [YouTube — DICE.SONRAY](https://www.youtube.com/@DICE.SONRAY)
- [Instagram — @dice.sonray](https://www.instagram.com/dice.sonray/)
- [X (Twitter) — @DICE_SONRAY](https://x.com/DICE_SONRAY)
- [Facebook — DICE.SONRAY](https://www.facebook.com/DICE.SONRAY)
- [TikTok — @dice.sonray](https://www.tiktok.com/@dice.sonray)

![DICE y(our) song Official MV](${IMG.yourSong})`,
    category: 'HOW TO',
    section: 'allthings',
    author: 'PRIZE FOR DICE',
    date: 'December 2026',
    readTime: '2 นาที',
    imageUrl: IMG.yourSong,
    tags: ['HOW TO', 'OFFICIAL LINKS'],
    status: 'published',
    updatedAt: '2026-12-18T08:00:00.000Z',
  },
  {
    id: 'at-tpop-global-2027',
    slug: 'at-tpop-global-2027',
    title: 'IN T-POP SCENE: DICE บนเวทีเคานต์ดาวน์ 2027 และทัวร์โลก เม็กซิโก–บราซิล–สหรัฐฯ',
    excerpt: 'จาก River Park ICONSIAM สู่ Foro La Paz, Studio Stage, LA และ New York City ในต้นปี 2027',
    body: `## เวทีใหญ่ส่งท้ายปี 2026
- **30 ธ.ค. 2026:** *THE COUNTDOWN UNFOLDS* ณ Stage Outdoor Square C, centralwOrld (DICERED 19:00–19:30 น.)
- **31 ธ.ค. 2026:** *Amazing Thailand Countdown 2027* ณ River Park, ICONSIAM (DICE ช่วง 17:00–19:15 น.)

## ทัวร์นานาชาติต้นปี 2027
- **17 ก.พ. 2027:** DICERED LATAM-TOUR — Ciudad de México (Foro La Paz)
- **20 ก.พ. 2027:** DICERED LATAM-TOUR — São Paulo (Studio Stage)
- **24 มี.ค. 2027:** BUS & DICE FANCON IN USA — Los Angeles
- **27 มี.ค. 2027:** BUS & DICE FANCON IN USA — New York City

![BUS & DICE FANCON IN USA Official Poster](${IMG.busDiceUsa})`,
    category: 'IN T-POP SCENE',
    section: 'allthings',
    author: 'PRIZE FOR DICE',
    date: 'December 2026',
    readTime: '3 นาที',
    imageUrl: IMG.busDiceUsa,
    tags: ['T-POP', 'GLOBAL', 'COUNTDOWN 2027'],
    status: 'published',
    updatedAt: '2026-12-23T08:30:00.000Z',
  },
  {
    id: 'at-the-letter-time-capsule',
    slug: 'at-the-letter-time-capsule',
    title: 'THE LETTER: จดหมายแคปซูลกาลเวลา 20 ปีถึง PRIZE และช่องทางติดต่อค่าย SONRAY MUSIC',
    excerpt: 'บันทึกกิจกรรมเขียนจดหมายจาก Chairs to Share EP.61 และอีเมลทางการทั้ง 3 แผนกของ SONRAY MUSIC',
    body: `## จดหมายถึง PRIZE ในอีก 20 ปีข้างหน้า
ในรายการ **Chairs to Share EP.61** (THE STANDARD POP, 7 พฤศจิกายน 2024) สมาชิกทั้ง 10 คนได้ร่วมกิจกรรม **แคปซูลกาลเวลา** เขียนจดหมายส่งต่อความรู้สึกถึงกันและถึงแฟนคลับ **PRIZE** ในอีก 20 ปีข้างหน้า

## ช่องทางติดต่ออย่างเป็นทางการของ SONRAY MUSIC
- **Fan Project & Support:** fan.project@sonraymusic.co
- **Artist Information:** artist.information@sonraymusic.co
- **Marketing & Business:** marketing@sonraymusic.co

![DICE ลองกอด (smoke) Official MV](${IMG.smoke})`,
    category: 'THE LETTER',
    section: 'allthings',
    author: 'SONRAY MUSIC · Archive',
    date: 'December 2026',
    readTime: '2 นาที',
    imageUrl: IMG.smoke,
    tags: ['THE LETTER', 'SONRAY MUSIC'],
    status: 'published',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'at-dice-speech-real-quotes',
    slug: 'at-dice-speech-real-quotes',
    title: 'สุนทรพจน์ DICE: รวมประโยคและแนวคิดจริงจากบทเพลง รายการสัมภาษณ์ และนิยามแบรนด์',
    excerpt: 'รวบรวมถ้อยคำที่มีอยู่จริงเท่านั้นจาก Not That Bad, Chairs to Share EP.61 และแนวคิดโลโก้ DICE / DICEBLUE / DICERED',
    body: `## ถ้อยคำจริงที่สะท้อนตัวตนของ DICE

### 1. จากบทเพลง ‘แค่อกยังไม่เท่าไหล่ (Not That Bad)’ (25 ก.พ. 2026)
“**I will roll it no matter how many times**” — ไม่ว่าจะล้มลงกี่ครั้ง พวกเขาก็ยังคงเลือกที่จะทอยลูกเต๋าเดินหน้าต่อไป

### 2. จากรายการ Chairs to Share EP.61 (THE STANDARD POP, 7 พ.ย. 2024)
คำว่า **“พยุง”** — นิยามที่สมาชิกใช้แทนการประคับประคองกันและกัน ตั้งแต่วันที่ผิดหวังจนถึงวันที่ได้เดินหน้าต่อในฐานะวงเดียวกัน

### 3. จากแนวคิดโลโก้ทางการ (2026)
- **DICE:** เส้นเฉียงของตัว I และ E สื่อถึงทิศทางการทอยลูกเต๋าไปข้างหน้า
- **DICEBLUE:** เปลวไฟสีน้ำเงิน (Blue Flame) — ร้อนแรงแต่แฝงไว้ด้วยความนิ่งน่าค้นหา
- **DICERED:** เส้นชีพจร (Heartbeat Pulse) — จังหวะหัวใจที่พุ่งพล่านจากพลังงาน Adrenaline

![DICE New Logo Concept](${IMG.diceLogoConcept})`,
    category: 'สุนทรพจน์ DICE',
    section: 'allthings',
    author: 'PRIZE FOR DICE · Archive',
    date: 'December 2026',
    readTime: '3 นาที',
    imageUrl: IMG.diceLogoConcept,
    tags: ['QUOTES', 'IDENTITY'],
    status: 'published',
    updatedAt: '2026-12-23T08:30:00.000Z',
  },
];

export const DEFAULT_BLOG_ADMINS: BlogAdminUser[] = [
  {
    id: 'adm-1',
    email: 'privatekaweesak@gmail.com',
    name: 'Chief Editor',
    role: 'editor_in_chief',
    active: true,
  },
  {
    id: 'adm-2',
    email: 'prizeofdice@gmail.com',
    name: 'PRIZE Editorial Admin',
    role: 'editor_in_chief',
    active: true,
  },
];

export const DEFAULT_BLOG_LOGS: BlogActivityLog[] = [
  {
    id: 'log-1',
    action: 'create',
    targetType: 'system',
    targetId: 'seed-real-v5',
    targetTitle: 'อัปเดตโปสเตอร์ทางการ 4 งานใหม่ บทความจัดระเบียบอ่านง่าย ไกด์ความหมายเพลงไทย-อังกฤษ 17 เพลง และ Marquee ALWAYS FOR DICE ทรงลูกเต๋า',
    actor: 'Editorial Desk',
    timestamp: '2026-12-23T08:30:00.000Z',
  },
];
