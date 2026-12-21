import {
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Dices,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  LayoutList,
  Loader2,
  LogOut,
  Menu,
  RotateCcw,
  Save,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  Component,
  ErrorInfo,
  lazy,
  ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { isPocketBaseAdminAuthenticated } from '../../lib/pocketbaseClient';
import { logPocketBaseAudit } from '../../lib/pocketbaseCms';
import { cmsStore } from '../../services/cmsStore';
import type { EditablePageKey } from '../../types/cms';
import {
  AdminArtistsManager,
  AdminDiceChartManager,
  AdminDiceLiveCountManager,
  AdminDiceStageManager,
  AdminFaqsManager,
  AdminHeroBannersManager,
  AdminHomepageSectionsManager,
  AdminMenusManager,
  AdminPageBlocksManager,
  AdminScheduleManager,
  AdminSiteSettingsManager,
  AdminSpotlightsManager,
  AdminTodayUpdateManager,
  AdminWorksManager,
} from './AdminBlockManagers';
import { AdminDirtyProvider } from './AdminSaveControls';

const AdminNotificationManager = lazy(() =>
  import('./AdminNotificationManager').then((m) => ({
    default: m.AdminNotificationManager,
  }))
);

export type LiveInspectorTarget =
  | 'menus'
  | 'hero'
  | 'today-update'
  | 'dice-roll'
  | 'schedule'
  | 'works'
  | 'artists'
  | 'sections'
  | 'page-blocks'
  | 'faqs'
  | 'notifications'
  | 'spotlights'
  | 'settings'
  | 'ext-chart'
  | 'ext-live';

interface LiveTargetMeta {
  id: LiveInspectorTarget;
  label: string;
  hint: string;
  icon: typeof Layers;
}

const LIVE_TARGETS: LiveTargetMeta[] = [
  {
    id: 'hero',
    label: 'แบนเนอร์หลัก (Hero)',
    hint: 'เพิ่ม ลบ สลับรูป และแก้ลิงก์แบนเนอร์บนสุดของหน้าแรก',
    icon: Layers,
  },
  {
    id: 'menus',
    label: 'แถบเมนูนำทาง (Navbar)',
    hint: 'แก้ไขลำดับ ชื่อ และลิงก์ของเมนูด้านบน',
    icon: Menu,
  },
  {
    id: 'today-update',
    label: 'Today Update',
    hint: 'เพิ่มหรือแก้ไขรายการอัปเดตด่วนหน้าแรก',
    icon: Sparkles,
  },
  {
    id: 'dice-roll',
    label: 'ลูกเต๋าหน้าแรก (Dice Stage)',
    hint: 'ปรับข้อความสุ่มและภาพแนะนำลูกเต๋า 3D',
    icon: Dices,
  },
  {
    id: 'schedule',
    label: 'ตารางงาน (#DICESCHEDULE)',
    hint: 'เพิ่ม แก้ไข หรือลบรายการงานและรายละเอียดปฏิทิน',
    icon: Calendar,
  },
  {
    id: 'works',
    label: 'ผลงาน & อัลบั้ม (Works)',
    hint: 'เพิ่ม แก้ไข ลบเพลง อัลบั้ม MV และหมวดผลงาน',
    icon: Video,
  },
  {
    id: 'artists',
    label: 'ข้อมูลศิลปิน & เมมเบอร์',
    hint: 'แก้ไขโปรไฟล์สมาชิก DICE ทั้ง 10 คนและบล็อกข้อมูลวง',
    icon: Users,
  },
  {
    id: 'sections',
    label: 'ลำดับ & เปิด/ปิดบล็อกหน้าแรก',
    hint: 'ลากสลับลำดับและเลือกแสดงหรือซ่อนส่วนต่าง ๆ ของหน้าแรก',
    icon: LayoutList,
  },
  {
    id: 'page-blocks',
    label: 'หัวข้อ & บล็อกเสริมของหน้าเว็บ',
    hint: 'แก้ไขหัวข้อ คำโปรย และเพิ่ม/ลบบล็อกเสริมในหน้าปัจจุบัน',
    icon: SlidersHorizontal,
  },
  {
    id: 'notifications',
    label: 'การแจ้งเตือน & อัปเดตล่าสุด',
    hint: 'ปรับรายการแจ้งเตือนกระดิ่งและข้อความอัปเดตล่าสุดท้ายเว็บ',
    icon: Bell,
  },
  {
    id: 'spotlights',
    label: 'การ์ดไฮไลท์ Mega Menu',
    hint: 'จัดการการ์ดแนะนำด้านขวาของเมนูขยาย',
    icon: Sparkles,
  },
  {
    id: 'faqs',
    label: 'คำถามที่พบบ่อย (FAQ)',
    hint: 'เพิ่ม แก้ไข ลบคำถามช่วยเหลือแฟนคลับ',
    icon: HelpCircle,
  },
  {
    id: 'ext-chart',
    label: 'DICE CHART',
    hint: 'จัดการข้อมูลอันดับเพลงและกระดานสถิติ',
    icon: Layers,
  },
  {
    id: 'ext-live',
    label: 'DICE LIVE COUNT',
    hint: 'จัดการรายการนับยอดวิวลิงก์สตรีมมิ่งและ MV',
    icon: Video,
  },
  {
    id: 'settings',
    label: 'โลโก้, Footer & ตั้งค่าเว็บไซต์',
    hint: 'แก้โลโก้หลัก ลิงก์โซเชียล ข้อความ Footer และโหมดปรับปรุง',
    icon: Settings,
  },
];

function resolveTargetForSectionAttr(attr: string, pathname: string): LiveInspectorTarget {
  switch (attr) {
    case 'header':
      return 'menus';
    case 'hero':
      return 'hero';
    case 'today-update':
      return 'today-update';
    case 'dice-roll':
      return 'dice-roll';
    case 'schedule':
      return 'schedule';
    case 'works':
      return 'works';
    case 'information':
      return 'artists';
    case 'footer':
      return 'settings';
    case 'page-content':
    default: {
      if (pathname.startsWith('/schedule')) return 'schedule';
      if (pathname.startsWith('/works')) return 'works';
      if (pathname.startsWith('/dice') || pathname === '/information') return 'artists';
      if (pathname === '/help') return 'faqs';
      if (pathname.startsWith('/extension/dice-chart')) return 'ext-chart';
      if (
        pathname === '/extension/dice-live-count' ||
        pathname === '/dice-live-count' ||
        pathname === '/dice-mv-counter' ||
        pathname === '/extension/dice-mv-counter' ||
        pathname === '/mv-counter'
      ) {
        return 'ext-live';
      }
      if (pathname === '/about' || pathname === '/contact') return 'settings';
      return 'page-blocks';
    }
  }
}

function resolveEditablePageKeyForRoute(pathname: string): EditablePageKey {
  if (pathname.startsWith('/schedule')) return 'schedule';
  if (pathname.startsWith('/works')) return 'works';
  if (pathname.startsWith('/dice/')) return pathname === '/dice/information' ? 'information' : 'dice';
  if (pathname === '/dice') return 'dice';
  if (pathname === '/information') return 'information';
  if (pathname.startsWith('/extension')) return 'extension';
  if (pathname === '/about') return 'about';
  if (pathname === '/contact') return 'contact';
  if (pathname === '/help') return 'help';
  if (pathname === '/roadmap') return 'roadmap';
  if (pathname === '/status') return 'status';
  if (pathname === '/disclaimer') return 'disclaimer';
  return 'today-update';
}

interface OverlayBox {
  sectionKey: string;
  target: LiveInspectorTarget;
  label: string;
  top: number;
  left: number;
  width: number;
  height: number;
}

function areOverlaysEqual(a: OverlayBox[], b: OverlayBox[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i];
    const y = b[i];
    if (
      x.sectionKey !== y.sectionKey ||
      x.target !== y.target ||
      x.label !== y.label ||
      x.top !== y.top ||
      x.left !== y.left ||
      x.width !== y.width ||
      x.height !== y.height
    ) {
      return false;
    }
  }
  return true;
}

interface AdminInspectorErrorBoundaryProps {
  resetKey: string;
  children: ReactNode;
}

interface AdminInspectorErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AdminInspectorErrorBoundary extends Component<
  AdminInspectorErrorBoundaryProps,
  AdminInspectorErrorBoundaryState
> {
  state: AdminInspectorErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): AdminInspectorErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'เกิดข้อผิดพลาดในการโหลดแผงแก้ไขนี้',
    };
  }

  componentDidUpdate(prevProps: AdminInspectorErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled gracefully inside inspector UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/35 p-5 text-center space-y-3">
          <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
            แผงแก้ไขนี้โหลดไม่สำเร็จชั่วคราว
          </p>
          <p className="text-xs text-rose-600/90 dark:text-rose-200/80 break-words">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
          >
            ลองโหลดใหม่
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface LiveSiteEditorProps {
  pathname: string;
  onOpenAdminDashboard: () => void;
}

export function LiveSiteEditor({ pathname, onOpenAdminDashboard }: LiveSiteEditorProps) {
  const { adminUser, signOut } = useAdminAuth();
  const isEditorOnly = adminUser?.role === 'Editor';
  const availableTargets = useMemo(
    () =>
      isEditorOnly
        ? LIVE_TARGETS.filter(
            (item) =>
              item.id === 'today-update' ||
              item.id === 'schedule' ||
              item.id === 'works'
          )
        : LIVE_TARGETS,
    [isEditorOnly]
  );
  const [editMode, setEditMode] = useState<boolean>(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('liveEdit') === '1') return true;
      return window.sessionStorage.getItem('pfd_live_edit_mode') === '1';
    } catch {
      return false;
    }
  });
  const [activeTarget, setActiveTarget] = useState<LiveInspectorTarget | null>(null);
  const [drawerMinimized, setDrawerMinimized] = useState(false);
  const [sectionPickerOpen, setSectionPickerOpen] = useState(false);
  const [overlays, setOverlays] = useState<OverlayBox[]>([]);
  const [draftCount, setDraftCount] = useState(() => cmsStore.getLiveDraftStatus().count);
  const [isCommitting, setIsCommitting] = useState(false);
  const [commitNotice, setCommitNotice] = useState<string>('');
  const [commitError, setCommitError] = useState<string>('');
  const noticeTimerRef = useRef<number | null>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  const showTransientNotice = useCallback((message: string, durationMs = 3800) => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    setCommitNotice(message);
    noticeTimerRef.current = window.setTimeout(() => {
      setCommitNotice('');
      noticeTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!sectionPickerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSectionPickerOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setSectionPickerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [sectionPickerOpen]);

  const toggleEditMode = useCallback(() => {
    setEditMode((prev) => {
      const next = !prev;
      try {
        window.sessionStorage.setItem('pfd_live_edit_mode', next ? '1' : '0');
      } catch {
        // Ignore
      }
      if (!next) {
        setActiveTarget(null);
        setDrawerMinimized(false);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const syncDraftState = () => {
      setDraftCount(cmsStore.getLiveDraftStatus().count);
    };
    const onSyncError = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      setCommitNotice('');
      setCommitError(
        detail?.message ||
          cmsStore.getLastSyncError()?.message ||
          'ไม่สามารถบันทึกลงเซิร์ฟเวอร์ได้ กรุณาเข้าสู่ระบบแอดมินใหม่แล้วลองอีกครั้ง'
      );
    };
    const onSyncOk = () => {
      setCommitError('');
    };
    syncDraftState();
    window.addEventListener('pfd-cms-updated', syncDraftState);
    window.addEventListener('pfd-cms-sync-error', onSyncError);
    window.addEventListener('pfd-cms-sync-ok', onSyncOk);
    return () => {
      window.removeEventListener('pfd-cms-updated', syncDraftState);
      window.removeEventListener('pfd-cms-sync-error', onSyncError);
      window.removeEventListener('pfd-cms-sync-ok', onSyncOk);
    };
  }, []);

  useEffect(() => {
    const onOpenLiveAdmin = (event: Event) => {
      const detail = (event as CustomEvent<{ target?: LiveInspectorTarget }>).detail;
      setEditMode(true);
      try {
        window.sessionStorage.setItem('pfd_live_edit_mode', '1');
      } catch {
        // Ignore
      }
      setDrawerMinimized(false);
      setSectionPickerOpen(false);
      const requested =
        detail?.target ||
        (pathname === '/' ? 'hero' : resolveTargetForSectionAttr('page-content', pathname));
      const allowed =
        !isEditorOnly ||
        requested === 'today-update' ||
        requested === 'schedule' ||
        requested === 'works';
      setActiveTarget(allowed ? requested : 'today-update');
    };
    window.addEventListener('pfd-open-live-admin', onOpenLiveAdmin);
    return () => window.removeEventListener('pfd-open-live-admin', onOpenLiveAdmin);
  }, [pathname, isEditorOnly]);

  const measureSections = useCallback(() => {
    if (!editMode || drawerMinimized) {
      setOverlays((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-live-section]'));
    const nextBoxes: OverlayBox[] = [];
    for (const el of nodes) {
      const key = el.getAttribute('data-live-section') || '';
      if (!key) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 24) continue;
      if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
      const target = resolveTargetForSectionAttr(key, pathname);
      if (isEditorOnly && !availableTargets.some((t) => t.id === target)) continue;
      const meta = availableTargets.find((t) => t.id === target);
      const top = Math.round(Math.max(8, rect.top));
      const left = Math.round(Math.max(8, rect.left));
      nextBoxes.push({
        sectionKey: key,
        target,
        label: el.getAttribute('data-live-label') || meta?.label || key,
        top,
        left,
        width: Math.round(Math.min(rect.width, window.innerWidth - 16)),
        height: Math.round(Math.min(rect.height, window.innerHeight - top)),
      });
    }
    setOverlays((prev) => (areOverlaysEqual(prev, nextBoxes) ? prev : nextBoxes));
  }, [editMode, drawerMinimized, pathname, isEditorOnly, availableTargets]);

  useEffect(() => {
    if (!editMode || drawerMinimized) {
      setOverlays((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    let raf = 0;
    const schedule = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        measureSections();
      });
    };
    schedule();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (resizeObserver && document.body) {
      resizeObserver.observe(document.body);
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [editMode, drawerMinimized, measureSections]);

  const handleCommitAll = async () => {
    setIsCommitting(true);
    setCommitNotice('');
    setCommitError('');
    try {
      const countToSave = draftCount;
      const ok = await cmsStore.commitAllLiveDrafts();
      if (ok && isPocketBaseAdminAuthenticated()) {
        void logPocketBaseAudit({
          actorEmail: adminUser?.email || adminUser?.displayName || 'admin',
          actorRole: adminUser?.role || 'Admin',
          action: 'cms.live_publish',
          target: 'live_site_editor',
          summary: `เผยแพร่แก้ไขหน้าเว็บสด (${countToSave} รายการ)`,
        });
      }
      if (ok) {
        setCommitError('');
        showTransientNotice('บันทึกการเปลี่ยนแปลงทั้งหมดลงเว็บไซต์จริงเรียบร้อยแล้ว', 4200);
      } else {
        setCommitError(
          cmsStore.getLastSyncError()?.message ||
            'บันทึกลงเซิร์ฟเวอร์ไม่สำเร็จ (ข้อมูลยังอยู่ในเครื่องชั่วคราว) — กรุณาเข้าสู่ระบบแอดมินใหม่แล้วกดบันทึกอีกครั้ง'
        );
      }
    } finally {
      setIsCommitting(false);
    }
  };

  const handleDiscardAll = () => {
    cmsStore.discardAllLiveDrafts();
    setCommitError('');
    showTransientNotice('ยกเลิกฉบับร่างและคืนค่าหน้าเว็บปัจจุบันแล้ว', 3200);
  };

  const currentEditablePageKey = useMemo(
    () => resolveEditablePageKeyForRoute(pathname),
    [pathname]
  );

  const activeMeta = useMemo(
    () => LIVE_TARGETS.find((t) => t.id === activeTarget) || null,
    [activeTarget]
  );

  const openTargetInspector = (target: LiveInspectorTarget) => {
    setEditMode(true);
    setActiveTarget(target);
    setDrawerMinimized(false);
    setSectionPickerOpen(false);
  };

  return (
    <div data-no-translate>
      {/* Interactive Section Highlights & Frosted Quick Edit Triggers */}
      {editMode &&
        !drawerMinimized &&
        overlays.map((box) => {
          const isCurrentOpen = activeTarget === box.target;
          return (
            <div
              key={`${box.sectionKey}-${box.label}`}
              className={`fixed pointer-events-none z-[72] rounded-2xl transition-colors duration-150 ${
                isCurrentOpen
                  ? 'border-2 border-[#6D4AFF] bg-[#6D4AFF]/[0.04]'
                  : 'border border-dashed border-[#6D4AFF]/50 dark:border-[#9E88FF]/45 hover:border-[#6D4AFF]'
              }`}
              style={{
                top: `${box.top}px`,
                left: `${box.left}px`,
                width: `${box.width}px`,
                height: `${Math.max(44, Math.min(box.height, window.innerHeight - 16))}px`,
              }}
            >
              <div className="pointer-events-auto absolute top-2 right-2 flex items-center gap-1.5">
                {!isEditorOnly && pathname === '/' && box.sectionKey !== 'header' && box.sectionKey !== 'footer' && (
                  <button
                    type="button"
                    onClick={() => openTargetInspector('sections')}
                    className="h-8 px-2.5 rounded-lg bg-white/90 dark:bg-[#161322]/90 backdrop-blur-xl border border-[#E2DCEF] dark:border-[#322B48] text-[11px] font-medium text-[#4930A8] dark:text-[#D5C9FF] shadow-md hover:border-[#6D4AFF] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <LayoutList className="w-3 h-3" />
                    <span className="hidden sm:inline">ลำดับบล็อก</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openTargetInspector(box.target)}
                  className="h-8 px-3 rounded-lg bg-[#6D4AFF]/95 hover:bg-[#5734E6] text-white text-[11px] font-semibold shadow-lg shadow-[#6D4AFF]/25 backdrop-blur-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>แก้ไข: {box.label}</span>
                </button>
              </div>
            </div>
          );
        })}

      {/* Slide-Over Glass Inspector Drawer (renders real CMS managers updating DOM in real time) */}
      {activeTarget && (
        <aside
          className={`fixed z-[95] transition-[opacity,transform] duration-200 ease-out ${
            drawerMinimized
              ? 'bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+4.5rem))] right-3 sm:right-4 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl'
              : 'top-[max(0.75rem,env(safe-area-inset-top))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-3 w-[calc(100vw-1.5rem)] sm:w-[540px] lg:w-[580px] max-h-[calc(100dvh-1.5rem)] rounded-2xl flex flex-col'
          } pfd-glass-modal overflow-hidden shadow-2xl`}
          aria-label="Live Site Visual Inspector"
        >
          <div className="px-4 py-3 border-b border-white/60 dark:border-white/12 bg-white/45 dark:bg-white/[0.04] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5 text-[#6D4AFF] dark:text-[#C5B6FF] shrink-0" />
                <p className="text-[11px] font-semibold text-[#6D4AFF] dark:text-[#C5B6FF] truncate">
                  Live Real-Time Editor
                </p>
              </div>
              <h2 className="text-sm font-bold text-[#22212A] dark:text-[#F4F3F8] truncate mt-0.5">
                {activeMeta?.label}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerMinimized((prev) => !prev)}
                title={drawerMinimized ? 'ขยายแถบแก้ไข' : 'ย่อเพื่อดูหน้าเว็บ'}
                className="h-8 px-2.5 rounded-lg pfd-glass-btn text-[11px] font-medium text-[#4E4863] dark:text-[#CEC9DE] hover:border-[#6D4AFF] inline-flex items-center gap-1 cursor-pointer"
              >
                {drawerMinimized ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{drawerMinimized ? 'ขยาย' : 'ดูหน้าเว็บ'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTarget(null);
                  setDrawerMinimized(false);
                }}
                aria-label="ปิดหน้าต่างแก้ไข"
                className="w-8 h-8 rounded-lg pfd-glass-btn inline-flex items-center justify-center text-[#5D5870] hover:text-[#22212A] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className={drawerMinimized ? 'hidden' : 'flex flex-col flex-1 min-h-0'}>
            <div className="px-4 py-2 border-b border-white/55 dark:border-white/10 bg-white/35 dark:bg-white/[0.03] flex items-center justify-between gap-2 shrink-0">
              <select
                value={activeTarget}
                onChange={(e) => setActiveTarget(e.target.value as LiveInspectorTarget)}
                className="h-8 flex-1 min-w-0 rounded-lg pfd-glass-input px-2.5 text-xs font-medium text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
              >
                {availableTargets.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              {draftCount > 0 && (
                <button
                  type="button"
                  disabled={isCommitting}
                  onClick={() => void handleCommitAll()}
                  className="h-8 px-3 rounded-lg bg-[#6D4AFF] hover:bg-[#5734E6] text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-65"
                >
                  {isCommitting ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Save className="w-3 h-3" />
                  )}
                  <span>บันทึกทั้งหมด ({draftCount})</span>
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
              <AdminInspectorErrorBoundary resetKey={`${activeTarget}-${currentEditablePageKey}`}>
                <AdminDirtyProvider>
                  {activeTarget === 'menus' && <AdminMenusManager />}
                  {activeTarget === 'hero' && <AdminHeroBannersManager />}
                  {activeTarget === 'today-update' && <AdminTodayUpdateManager />}
                  {activeTarget === 'dice-roll' && <AdminDiceStageManager />}
                  {activeTarget === 'schedule' && <AdminScheduleManager />}
                  {activeTarget === 'works' && <AdminWorksManager />}
                  {activeTarget === 'artists' && <AdminArtistsManager />}
                  {activeTarget === 'sections' && <AdminHomepageSectionsManager />}
                  {activeTarget === 'page-blocks' && (
                    <AdminPageBlocksManager
                      key={currentEditablePageKey}
                      initialPageKey={currentEditablePageKey}
                    />
                  )}
                  {activeTarget === 'faqs' && <AdminFaqsManager />}
                  {activeTarget === 'spotlights' && <AdminSpotlightsManager />}
                  {activeTarget === 'settings' && <AdminSiteSettingsManager />}
                  {activeTarget === 'ext-chart' && <AdminDiceChartManager />}
                  {activeTarget === 'ext-live' && <AdminDiceLiveCountManager />}
                  {activeTarget === 'notifications' && (
                    <Suspense
                      fallback={
                        <div className="py-12 text-center text-xs text-[#777584]">
                          กำลังโหลดตัวจัดการการแจ้งเตือน...
                        </div>
                      }
                    >
                      <AdminNotificationManager
                        onJumpSection={(sec) => {
                          if (sec === 'today-update') setActiveTarget('today-update');
                          else if (sec === 'schedule') setActiveTarget('schedule');
                        }}
                      />
                    </Suspense>
                  )}
                </AdminDirtyProvider>
              </AdminInspectorErrorBoundary>
            </div>
          </div>
        </aside>
      )}

      {/* Floating Frosted Bottom Admin Dock */}
      <div
        ref={pickerRef}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 sm:right-4 z-[88] flex flex-col items-end gap-2 max-w-[calc(100vw-1.5rem)]"
      >
        {commitError && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-600/95 text-white text-xs font-medium shadow-xl backdrop-blur-xl flex items-center gap-2 max-w-sm">
            <span className="leading-snug">{commitError}</span>
            <button
              type="button"
              onClick={() => setCommitError('')}
              aria-label="ปิดข้อความแจ้งเตือน"
              className="p-0.5 opacity-80 hover:opacity-100 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {commitNotice && !commitError && (
          <div className="px-3.5 py-2 rounded-xl bg-emerald-600/95 text-white text-xs font-medium shadow-xl backdrop-blur-xl inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{commitNotice}</span>
          </div>
        )}

        {sectionPickerOpen && (
          <div className="w-72 sm:w-80 max-h-[60dvh] overflow-y-auto overscroll-contain rounded-2xl pfd-glass-modal p-2 space-y-1 shadow-2xl">
            <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-white/60 dark:border-white/10">
              <span className="text-[11px] font-bold text-[#6D4AFF] dark:text-[#C5B6FF]">
                {isEditorOnly
                  ? 'เลือกส่วนที่แก้ไขได้ (สิทธิ์ Editor)'
                  : 'เลือกส่วนที่ต้องการแก้ไข (พรีวิวสด)'}
              </span>
              <button
                type="button"
                onClick={() => setSectionPickerOpen(false)}
                className="p-1 text-[#777584] hover:text-[#22212A] dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {availableTargets.map((item) => {
              const Icon = item.icon;
              const selected = activeTarget === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openTargetInspector(item.id)}
                  className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/25 text-[#4930A8] dark:text-[#DFD5FF] font-semibold'
                      : 'text-[#2C283A] dark:text-[#E5E2EE] hover:bg-white/60 dark:hover:bg-white/[0.08]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#6D4AFF] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs truncate">{item.label}</p>
                    <p className="text-[10px] text-[#78728E] dark:text-[#9892AE] truncate">
                      {item.hint}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="rounded-2xl pfd-glass-surface p-1.5 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleEditMode}
            className={`h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              editMode
                ? 'bg-[#6D4AFF] text-white shadow-md shadow-[#6D4AFF]/25'
                : 'pfd-glass-btn text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF]/60'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{editMode ? 'โหมดแก้ไขสด: เปิดอยู่' : 'แก้ไขหน้าเว็บจริง'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSectionPickerOpen((prev) => !prev)}
            className="h-9 px-2.5 rounded-xl pfd-glass-btn text-xs font-medium text-[#2A2636] dark:text-[#EAE7F4] hover:border-[#6D4AFF] inline-flex items-center gap-1 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#6D4AFF]" />
            <span className="hidden sm:inline">เลือกส่วน</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          {draftCount > 0 && (
            <>
              <button
                type="button"
                disabled={isCommitting}
                onClick={() => void handleCommitAll()}
                className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-65"
              >
                {isCommitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>เผยแพร่ฉบับร่าง ({draftCount})</span>
              </button>
              <button
                type="button"
                disabled={isCommitting}
                onClick={handleDiscardAll}
                title="ยกเลิกฉบับร่างที่ยังไม่บันทึก"
                className="h-9 px-2.5 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenAdminDashboard}
            title="เปิดหน้าต่างแอดมินเต็มรูปแบบ (/admin)"
            className="h-9 px-2.5 rounded-xl pfd-glass-btn text-xs font-medium text-[#5A5470] dark:text-[#BDB7D2] hover:border-[#6D4AFF] hover:text-[#6D4AFF] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>DevMODE</span>
            <ExternalLink className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTarget(null);
              setEditMode(false);
              try {
                window.sessionStorage.setItem('pfd_live_edit_mode', '0');
              } catch {
                // Ignore
              }
              void signOut();
            }}
            title="ออกจากระบบแอดมิน"
            aria-label="ออกจากระบบแอดมิน"
            className="h-9 px-2.5 rounded-xl pfd-glass-btn text-xs font-medium text-rose-600 dark:text-rose-400 hover:border-rose-400 inline-flex items-center justify-center cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
