import type { DiceTubeCategoryKey, DiceTubeLang } from './types';

export const DICETUBE_LANG_OPTIONS: { code: DiceTubeLang; label: string; short: string }[] = [
  { code: 'th', label: 'ภาษาไทย', short: 'TH' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'zh', label: '中文', short: 'ZH' },
  { code: 'ja', label: '日本語', short: 'JA' },
  { code: 'ko', label: '한국어', short: 'KO' },
  { code: 'id', label: 'Bahasa Indonesia', short: 'ID' },
  { code: 'vi', label: 'Tiếng Việt', short: 'VI' },
  { code: 'ms', label: 'Bahasa Melayu', short: 'MS' },
];

export interface DiceTubeCopy {
  home: string;
  videos: string;
  shorts: string;
  live: string;
  library: string;
  history: string;
  watchLater: string;
  liked: string;
  clearHistory: string;
  clearHistoryConfirm: string;
  terms: string;
  subscribe: string;
  installApp: string;
  searchPlaceholder: string;
  quickSearch: string;
  refresh: string;
  syncing: string;
  totalLabel: string;
  sortNewest: string;
  sortOldest: string;
  sortPopular: string;
  noVideos: string;
  emptyHistory: string;
  emptyWatchLater: string;
  emptyLiked: string;
  backToFeed: string;
  theaterMode: string;
  defaultMode: string;
  like: string;
  dislike: string;
  save: string;
  saved: string;
  share: string;
  copied: string;
  openYouTube: string;
  showMore: string;
  showLess: string;
  upNext: string;
  views: string;
  newVideosToast: string;
  watchNow: string;
  offlineBanner: string;
  installTitle: string;
  installClose: string;
  inAppWarning: string;
  iosStep1: string;
  iosStep2: string;
  androidStep1: string;
  androidStep2: string;
  backToMainSite: string;
  localNote: string;
  categories: Record<DiceTubeCategoryKey, string>;
}

const TH: DiceTubeCopy = {
  home: 'หน้าแรก',
  videos: 'วิดีโอ',
  shorts: 'Shorts',
  live: 'ไลฟ์สดที่ผ่านมา',
  library: 'คลังส่วนตัว',
  history: 'ประวัติการรับชม',
  watchLater: 'ดูภายหลัง',
  liked: 'วิดีโอที่ถูกใจ',
  clearHistory: 'ล้างประวัติ',
  clearHistoryConfirm: 'ล้างประวัติการรับชมที่บันทึกบนเครื่องนี้ใช่ไหม?',
  terms: 'ข้อกำหนดการใช้งาน',
  subscribe: 'ติดตามบน YouTube',
  installApp: 'ติดตั้งแอป DICETUBE',
  searchPlaceholder: 'ค้นหา MV, VLOG, Documentary, เบื้องหลัง...',
  quickSearch: 'ค้นหาด่วน',
  refresh: 'ซิงค์ข้อมูลล่าสุด',
  syncing: 'กำลังซิงค์...',
  totalLabel: 'ทั้งหมด',
  sortNewest: 'ใหม่ล่าสุด',
  sortOldest: 'เก่าสุด',
  sortPopular: 'ยอดนิยม',
  noVideos: 'ไม่พบวิดีโอที่ตรงกับเงื่อนไขการค้นหา',
  emptyHistory: 'ยังไม่มีประวัติการรับชมบนเบราว์เซอร์นี้',
  emptyWatchLater: 'ยังไม่มีวิดีโอในรายการดูภายหลัง',
  emptyLiked: 'ยังไม่มีวิดีโอที่คุณกดถูกใจ',
  backToFeed: 'กลับหน้าคลังวิดีโอ',
  theaterMode: 'โหมดโรงภาพยนตร์',
  defaultMode: 'ขนาดปกติ',
  like: 'ถูกใจ',
  dislike: 'ไม่ถูกใจ',
  save: 'ดูภายหลัง',
  saved: 'บันทึกแล้ว',
  share: 'แชร์ลิงก์',
  copied: 'คัดลอกลิงก์แล้ว',
  openYouTube: 'เปิดบน YouTube',
  showMore: 'แสดงเพิ่มเติม',
  showLess: 'ย่อข้อความ',
  upNext: 'วิดีโอแนะนำถัดไป',
  views: 'ครั้ง',
  newVideosToast: 'มีคลิปใหม่จากช่อง DICE',
  watchNow: 'ดูเลย',
  offlineBanner: 'ออฟไลน์อยู่ — กำลังแสดงข้อมูลที่บันทึกไว้ในเครื่อง',
  installTitle: 'วิธีติดตั้งแอป DICETUBE',
  installClose: 'ปิดหน้าต่าง',
  inAppWarning: 'คุณกำลังเปิดผ่านแอปโซเชียล (LINE / IG / FB / TikTok) กรุณากดเปิดใน Safari หรือ Chrome เพื่อติดตั้งแอปได้สมบูรณ์',
  iosStep1: 'กดปุ่ม แชร์ (Share) ด้านล่างของ Safari',
  iosStep2: 'เลื่อนลงแล้วเลือก "เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)',
  androidStep1: 'กดเมนู 3 จุด (⋮) มุมขวาบนของ Chrome',
  androidStep2: 'เลือก "ติดตั้งแอป" หรือ "เพิ่มลงในหน้าจอหลัก"',
  backToMainSite: 'กลับเว็บไซต์หลัก',
  localNote: 'ข้อมูลคลังส่วนตัวถูกเก็บไว้ในเบราว์เซอร์ของคุณเท่านั้น',
  categories: {
    all: 'ทั้งหมด',
    mv_reaction: 'MV & Reaction',
    studio: 'Studio Recording',
    album_diceary: 'Album DICEary',
    year_one: 'DICE YEAR ONE',
    stage: 'Stage & Concert',
    dance: 'Dance & Practice',
    vlog: 'VLOG',
    documentary: 'Documentary',
    behind: 'เบื้องหลัง (Behind)',
    playlist: 'DICE PLAYLIST',
    variety: 'วาไรตี้ & พิเศษ',
    live: 'ไลฟ์สด',
    shorts: 'Challenge & Shorts',
  },
};

const EN: DiceTubeCopy = {
  home: 'Home',
  videos: 'Videos',
  shorts: 'Shorts',
  live: 'Past Live',
  library: 'Your Library',
  history: 'History',
  watchLater: 'Watch Later',
  liked: 'Liked Videos',
  clearHistory: 'Clear History',
  clearHistoryConfirm: 'Clear watch history stored on this device?',
  terms: 'Terms of Service',
  subscribe: 'Subscribe on YouTube',
  installApp: 'Install DICETUBE App',
  searchPlaceholder: 'Search MV, VLOG, Documentary, BTS...',
  quickSearch: 'Quick Search',
  refresh: 'Sync latest videos',
  syncing: 'Syncing...',
  totalLabel: 'Total',
  sortNewest: 'Newest',
  sortOldest: 'Oldest',
  sortPopular: 'Popular',
  noVideos: 'No videos match your search.',
  emptyHistory: 'No watch history saved in this browser yet.',
  emptyWatchLater: 'No videos saved to Watch Later yet.',
  emptyLiked: 'No liked videos yet.',
  backToFeed: 'Back to Feed',
  theaterMode: 'Theater Mode',
  defaultMode: 'Default View',
  like: 'Like',
  dislike: 'Dislike',
  save: 'Watch Later',
  saved: 'Saved',
  share: 'Share',
  copied: 'Link copied',
  openYouTube: 'Open on YouTube',
  showMore: 'Show more',
  showLess: 'Show less',
  upNext: 'Recommended Next',
  views: 'views',
  newVideosToast: 'New videos from DICE',
  watchNow: 'Watch now',
  offlineBanner: 'Offline — showing locally cached data.',
  installTitle: 'Install DICETUBE App',
  installClose: 'Close',
  inAppWarning: 'You are viewing inside an in-app browser (LINE / IG / FB / TikTok). Open in Safari or Chrome to install properly.',
  iosStep1: 'Tap the Share button in Safari.',
  iosStep2: 'Scroll down and tap "Add to Home Screen".',
  androidStep1: 'Tap the menu icon (⋮) in Chrome.',
  androidStep2: 'Tap "Install app" or "Add to Home screen".',
  backToMainSite: 'Back to Main Site',
  localNote: 'Your personal library is stored only in this browser.',
  categories: {
    all: 'All',
    mv_reaction: 'MV & Reaction',
    studio: 'Studio Recording',
    album_diceary: 'Album DICEary',
    year_one: 'DICE YEAR ONE',
    stage: 'Stage & Concert',
    dance: 'Dance & Practice',
    vlog: 'VLOG',
    documentary: 'Documentary',
    behind: 'Behind the Scenes',
    playlist: 'DICE PLAYLIST',
    variety: 'Variety & Special',
    live: 'Live',
    shorts: 'Challenge & Shorts',
  },
};

export const DICETUBE_I18N: Record<DiceTubeLang, DiceTubeCopy> = {
  th: TH,
  en: EN,
  zh: {
    ...EN,
    home: '首页',
    videos: '视频',
    shorts: 'Shorts',
    live: '往期直播',
    library: '我的资料库',
    history: '观看历史',
    watchLater: '稍后观看',
    liked: '赞过的视频',
    clearHistory: '清除历史',
    terms: '服务条款',
    subscribe: '订阅 YouTube',
    installApp: '安装 DICETUBE 应用',
    searchPlaceholder: '搜索 MV、VLOG、纪录片、幕后...',
    quickSearch: '快捷搜索',
    refresh: '同步最新视频',
    sortNewest: '最新',
    sortOldest: '最早',
    sortPopular: '最热',
    totalLabel: '全部',
    save: '稍后观看',
    saved: '已保存',
    share: '分享',
    copied: '已复制链接',
    upNext: '接下来播放',
    newVideosToast: 'DICE 有新视频更新',
    watchNow: '立即观看',
  },
  ja: {
    ...EN,
    home: 'ホーム',
    videos: '動画',
    shorts: 'ショート',
    live: 'ライブアーカイブ',
    library: 'ライブラリ',
    history: '履歴',
    watchLater: '後で見る',
    liked: '高評価した動画',
    clearHistory: '履歴を削除',
    terms: '利用規約',
    subscribe: 'YouTubeで登録',
    installApp: 'DICETUBEアプリをインストール',
    searchPlaceholder: 'MV、VLOG、ドキュメンタリー、裏側を検索...',
    quickSearch: 'クイック検索',
    refresh: '最新情報を同期',
    sortNewest: '新しい順',
    sortOldest: '古い順',
    sortPopular: '人気順',
    totalLabel: '合計',
    save: '後で見る',
    saved: '保存済み',
    share: '共有',
    copied: 'リンクをコピー',
    upNext: '次のおすすめ',
    newVideosToast: 'DICEの新着動画',
    watchNow: '今すぐ見る',
  },
  ko: {
    ...EN,
    home: '홈',
    videos: '동영상',
    shorts: 'Shorts',
    live: '지난 라이브',
    library: '보관함',
    history: '시청 기록',
    watchLater: '나중에 볼 동영상',
    liked: '좋아요 표시한 동영상',
    clearHistory: '기록 삭제',
    terms: '이용약관',
    subscribe: 'YouTube 구독',
    installApp: 'DICETUBE 앱 설치',
    searchPlaceholder: 'MV, VLOG, 다큐멘터리, 비하인드 검색...',
    quickSearch: '빠른 검색',
    refresh: '최신 동기화',
    sortNewest: '최신순',
    sortOldest: '오래된순',
    sortPopular: '인기순',
    totalLabel: '전체',
    save: '저장',
    saved: '저장됨',
    share: '공유',
    copied: '링크 복사됨',
    upNext: '다음 추천 동영상',
    newVideosToast: 'DICE 새 영상 업로드',
    watchNow: '지금 보기',
  },
  id: {
    ...EN,
    home: 'Beranda',
    videos: 'Video',
    shorts: 'Shorts',
    live: 'Live Sebelumnya',
    library: 'Koleksi Saya',
    history: 'Riwayat',
    watchLater: 'Tonton Nanti',
    liked: 'Video Disukai',
    clearHistory: 'Hapus Riwayat',
    terms: 'Ketentuan Layanan',
    subscribe: 'Subscribe di YouTube',
    installApp: 'Pasang Aplikasi DICETUBE',
    searchPlaceholder: 'Cari MV, VLOG, Dokumenter, BTS...',
    quickSearch: 'Pencarian Cepat',
    refresh: 'Sinkronkan terbaru',
    sortNewest: 'Terbaru',
    sortOldest: 'Terlama',
    sortPopular: 'Terpopuler',
    totalLabel: 'Total',
    watchNow: 'Tonton sekarang',
    newVideosToast: 'Video baru dari DICE',
  },
  vi: {
    ...EN,
    home: 'Trang chủ',
    videos: 'Video',
    shorts: 'Shorts',
    live: 'Live đã phát',
    library: 'Thư viện',
    history: 'Lịch sử',
    watchLater: 'Xem sau',
    liked: 'Video đã thích',
    clearHistory: 'Xóa lịch sử',
    terms: 'Điều khoản',
    subscribe: 'Đăng ký YouTube',
    installApp: 'Cài đặt DICETUBE',
    searchPlaceholder: 'Tìm MV, VLOG, Documentary, hậu trường...',
    quickSearch: 'Tìm nhanh',
    refresh: 'Đồng bộ mới nhất',
    sortNewest: 'Mới nhất',
    sortOldest: 'Cũ nhất',
    sortPopular: 'Phổ biến',
    totalLabel: 'Tổng cộng',
    watchNow: 'Xem ngay',
    newVideosToast: 'Video mới từ DICE',
  },
  ms: {
    ...EN,
    home: 'Laman Utama',
    videos: 'Video',
    shorts: 'Shorts',
    live: 'Siaran Langsung Lalu',
    library: 'Pustaka Saya',
    history: 'Sejarah',
    watchLater: 'Tonton Kemudian',
    liked: 'Video Disukai',
    clearHistory: 'Padam Sejarah',
    terms: 'Syarat Perkhidmatan',
    subscribe: 'Langgan di YouTube',
    installApp: 'Pasang Aplikasi DICETUBE',
    searchPlaceholder: 'Cari MV, VLOG, Dokumentari, BTS...',
    quickSearch: 'Carian Pantas',
    refresh: 'Segerakkan terkini',
    sortNewest: 'Terbaru',
    sortOldest: 'Terlama',
    sortPopular: 'Popular',
    totalLabel: 'Jumlah',
    watchNow: 'Tonton sekarang',
    newVideosToast: 'Video baharu dari DICE',
  },
};
