import { AnimatePresence, motion } from 'motion/react';
import {
  ArchiveRestore,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  History,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  PencilLine,
  Plus,
  Save,
  Settings,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  BlogStoreSnapshot,
  StoredMediaAsset,
  buildCmsBackupPayload,
  clearDraftAutosave,
  optimizeAndStoreImage,
  parseCmsBackupPayload,
  readDraftAutosave,
  saveDraftAutosave,
} from '../blogStore';
import {
  BlogActivityLog,
  BlogAdminUser,
  BlogArticle,
  BlogBackupPayload,
  BlogCategory,
  BlogSectionSlot,
  BlogSiteSettings,
  CURATED_EDITORIAL_IMAGES,
} from '../types';
import { MarkdownRichBody, SafeEditorialImage } from './BlogPrimitives';

type AdminTab = 'live' | 'articles' | 'categories' | 'logs' | 'settings';
type EditorMode = 'split' | 'write' | 'preview';

export function QuickAdminAuthModal({
  open,
  admins,
  onClose,
  onAuthenticated,
}: {
  open: boolean;
  admins: BlogAdminUser[];
  onClose: () => void;
  onAuthenticated: (user: BlogAdminUser) => void;
}) {
  const [email, setEmail] = useState('prizeofdice@gmail.com');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      setError('กรุณากรอกอีเมลผู้ดูแลระบบที่ถูกต้อง');
      return;
    }
    const found = admins.find((a) => a.email.toLowerCase() === clean && a.active);
    if (!found) {
      setError('ไม่พบสิทธิ์ผู้ดูแลระบบสำหรับอีเมลนี้');
      return;
    }
    setError('');
    onAuthenticated(found);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-black/55 backdrop-blur-sm p-4 flex items-center justify-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] bg-white p-7 md:p-8 shadow-2xl border border-black/10"
          >
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <p className="text-[10px] font-bold tracking-[0.22em] text-[#A52B35] uppercase bt-font-en">
                  PRIVATE CMS ACCESS
                </p>
                <h2 className="text-2xl font-bold text-[#241C18] mt-1">เข้าสู่ระบบบรรณาธิการ</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full hover:bg-[#F4F4F5] flex items-center justify-center cursor-pointer"
                aria-label="ปิด"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#52525B] mb-1.5">
                  อีเมลทีมบรรณาธิการ
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError('');
                  }}
                  placeholder="name@prizefordice.com"
                  className="w-full h-11 px-4 rounded-[14px] border border-black/15 focus:border-[#A52B35] outline-none text-sm"
                />
              </div>

              {error && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-[12px]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-full bg-[#241C18] text-white text-sm font-semibold hover:bg-[#A52B35] transition-colors cursor-pointer"
              >
                เข้าสู่หลังบ้าน CMS
              </button>

              <p className="text-[11px] text-[#71717A] leading-relaxed text-center">
                เปิดได้ตลอดเวลาผ่าน <span className="font-mono">/blog/admin</span> หรือ{' '}
                <span className="font-mono">Ctrl+Shift+A</span>
              </p>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function AdminFloatingBar({
  user,
  onOpenDashboard,
  onNewArticle,
  onLogout,
}: {
  user: BlogAdminUser;
  onOpenDashboard: () => void;
  onNewArticle: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[75] max-w-[95vw]">
      <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#241C18]/92 text-white backdrop-blur-xl shadow-2xl border border-white/15">
        <span className="hidden sm:inline-block text-[11px] font-semibold text-[#DEC084] pl-2 pr-1">
          {user.name}
        </span>
        <button
          type="button"
          onClick={onOpenDashboard}
          className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          CMS
        </button>
        <button
          type="button"
          onClick={onNewArticle}
          className="px-3.5 py-1.5 rounded-full bg-[#A52B35] hover:bg-[#6D28D9] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          เขียนบทความ
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="ออกจากโหมดแอดมิน"
          title="ออกจากโหมดแอดมิน"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function BlogAdminDashboard({
  snapshot,
  user,
  onSaveArticle,
  onToggleHideArticle,
  onDeleteArticle,
  onRestoreArticle,
  onSaveSettings,
  onSaveCategory,
  onAddMedia,
  onImportBackup,
  onLogout,
  onExitToSite,
  onNotify,
  initialEditingArticle,
  onClearInitialEdit,
}: {
  snapshot: BlogStoreSnapshot;
  user: BlogAdminUser;
  onSaveArticle: (article: BlogArticle) => void;
  onToggleHideArticle: (id: string) => void;
  onDeleteArticle: (id: string) => void;
  onRestoreArticle: (id: string) => void;
  onSaveSettings: (settings: BlogSiteSettings) => void;
  onSaveCategory: (category: BlogCategory) => void;
  onAddMedia: (asset: StoredMediaAsset) => void;
  onImportBackup: (payload: BlogBackupPayload) => void;
  onLogout: () => void;
  onExitToSite: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'error') => void;
  initialEditingArticle: BlogArticle | 'new' | null;
  onClearInitialEdit: () => void;
}) {
  const [tab, setTab] = useState<AdminTab>('articles');
  const [editing, setEditing] = useState<BlogArticle | 'new' | null>(initialEditingArticle);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<BlogSiteSettings>(snapshot.settings);
  const [newCatName, setNewCatName] = useState('');
  const [newCatSection, setNewCatSection] = useState<BlogSectionSlot>('allthings');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setEditing(initialEditingArticle);
  }, [initialEditingArticle]);

  useEffect(() => {
    setSettingsDraft(snapshot.settings);
  }, [snapshot.settings]);

  const hiddenSet = useMemo(
    () => new Set(snapshot.visibility.hiddenIds),
    [snapshot.visibility.hiddenIds]
  );
  const deletedSet = useMemo(
    () => new Set(snapshot.visibility.deletedIds),
    [snapshot.visibility.deletedIds]
  );

  const visibleCount = snapshot.articles.filter((a) => !deletedSet.has(a.id)).length;
  const hiddenCount = snapshot.articles.filter(
    (a) => !deletedSet.has(a.id) && hiddenSet.has(a.id)
  ).length;
  const deletedCount = snapshot.articles.filter((a) => deletedSet.has(a.id)).length;

  const handleExportJson = () => {
    const payload = buildCmsBackupPayload(snapshot);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prize-for-dice-blog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('ส่งออกไฟล์สำรอง JSON เรียบร้อยแล้ว');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const payload = parseCmsBackupPayload(text);
      onImportBackup(payload);
      onNotify(`นำเข้าข้อมูลสำเร็จ (${payload.articles.length} บทความ)`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'นำเข้าไฟล์สำรองไม่สำเร็จ', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateCategory = (e: FormEvent) => {
    e.preventDefault();
    const clean = newCatName.trim();
    if (!clean) return;
    onSaveCategory({
      id: `cat-${Date.now()}`,
      name: clean,
      slug: clean.toLowerCase().replace(/[^a-z0-9ก-๙]+/g, '-'),
      section: newCatSection,
      description: `หมวดหมู่ ${clean}`,
      order: snapshot.categories.length + 1,
    });
    setNewCatName('');
    onNotify(`เพิ่มหมวดหมู่ "${clean}" แล้ว`);
  };

  if (editing) {
    return (
      <FullScreenArticleStudio
        article={editing === 'new' ? null : editing}
        categories={snapshot.categories}
        media={snapshot.media}
        onAddMedia={onAddMedia}
        onSave={(saved) => {
          onSaveArticle(saved);
          setEditing(null);
          onClearInitialEdit();
          onNotify(editing === 'new' ? 'สร้างบทความใหม่เรียบร้อยแล้ว' : 'บันทึกการแก้ไขเรียบร้อยแล้ว');
        }}
        onClose={() => {
          setEditing(null);
          onClearInitialEdit();
        }}
        onNotify={onNotify}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#241C18] pt-24 pb-16 px-5 md:px-10">
      <div className="max-w-[1440px] mx-auto space-y-8">
        {/* Top bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-black/10">
          <div>
            <p className="text-[10px] font-bold tracking-[0.22em] text-[#A52B35] uppercase bt-font-en">
              PRIZE FOR DICE · EDITORIAL STUDIO ({snapshot.backendMode === 'pocketbase' ? 'POCKETBASE' : 'LOCAL PREVIEW'})
            </p>
            <h1 className="text-3xl font-extrabold tracking-[-0.02em] mt-1">
              ระบบจัดการเนื้อหา (CMS)
            </h1>
            <p className="text-xs text-[#71717A] mt-1">
              ผู้ใช้งาน: {user.name} ({user.email})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setEditing('new')}
              className="h-10 px-5 rounded-full bg-[#A52B35] text-white text-xs font-bold tracking-wide inline-flex items-center gap-1.5 hover:bg-[#6D28D9] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              สร้างบทความใหม่
            </button>
            <button
              type="button"
              onClick={onExitToSite}
              className="h-10 px-4 rounded-full bg-white border border-black/12 text-xs font-semibold hover:border-[#A52B35] transition-colors cursor-pointer"
            >
              กลับหน้าเว็บ
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="h-10 px-4 rounded-full bg-white border border-black/12 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              ออกจากระบบ
            </button>
          </div>
        </div>

        {/* 5 Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'live', label: 'ภาพรวมสด', icon: LayoutDashboard },
            { id: 'articles', label: 'บทความทั้งหมด', icon: FileText },
            { id: 'categories', label: 'หมวดหมู่', icon: FolderKanban },
            { id: 'logs', label: 'ประวัติการแก้ไข', icon: History },
            { id: 'settings', label: 'ตั้งค่า & สำรองข้อมูล', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={`shrink-0 h-10 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#241C18] text-white'
                    : 'bg-white border border-black/10 text-[#52525B] hover:border-[#A52B35] hover:text-[#A52B35]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        {tab === 'live' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="rounded-[24px] bg-white border border-black/[0.08] p-6">
              <p className="text-xs text-[#71717A]">บทความที่เผยแพร่อยู่</p>
              <p className="text-4xl font-extrabold mt-2 text-[#241C18]">{visibleCount}</p>
            </div>
            <div className="rounded-[24px] bg-white border border-black/[0.08] p-6">
              <p className="text-xs text-[#71717A]">ซ่อนชั่วคราว</p>
              <p className="text-4xl font-extrabold mt-2 text-amber-600">{hiddenCount}</p>
            </div>
            <div className="rounded-[24px] bg-white border border-black/[0.08] p-6">
              <p className="text-xs text-[#71717A]">ถังขยะ (กู้คืนได้)</p>
              <p className="text-4xl font-extrabold mt-2 text-red-500">{deletedCount}</p>
            </div>
            <div className="rounded-[24px] bg-white border border-black/[0.08] p-6">
              <p className="text-xs text-[#71717A]">หมวดหมู่ทั้งหมด</p>
              <p className="text-4xl font-extrabold mt-2 text-[#A52B35]">
                {snapshot.categories.length}
              </p>
            </div>
            <div className="sm:col-span-2 lg:col-span-4 rounded-[24px] bg-white border border-black/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-lg">โหมดแก้ไขแบบสดบนหน้าเว็บ</h2>
                <p className="text-sm text-[#52525B]">
                  เมื่อเข้าสู่ระบบอยู่ คุณจะเห็นปุ่ม “แก้ไข” บนการ์ดทุกใบบนหน้า /blog เพื่อเปิด Full-Screen Article Studio ได้ทันที
                </p>
              </div>
              <button
                type="button"
                onClick={onExitToSite}
                className="px-5 py-2.5 rounded-full bg-[#241C18] text-white text-xs font-semibold hover:bg-[#A52B35] transition-colors cursor-pointer shrink-0"
              >
                ไปยังหน้าเว็บเพื่อแก้ไขสด
              </button>
            </div>
          </div>
        )}

        {tab === 'articles' && (
          <div className="rounded-[24px] bg-white border border-black/[0.08] overflow-hidden divide-y divide-black/[0.06]">
            {snapshot.articles.map((art) => {
              const isHidden = hiddenSet.has(art.id);
              const isDeleted = deletedSet.has(art.id);
              const confirmingDelete = pendingDeleteId === art.id;
              return (
                <div
                  key={art.id}
                  className={`p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4 ${
                    isDeleted ? 'bg-red-50/40 opacity-75' : isHidden ? 'bg-amber-50/30' : ''
                  }`}
                >
                  <div className="w-20 h-14 rounded-[12px] overflow-hidden shrink-0 bg-[#F4F4F5]">
                    <SafeEditorialImage src={art.imageUrl} alt={art.title} />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold tracking-[0.12em] uppercase bt-font-en">
                      <span className="text-[#A52B35]">{art.category}</span>
                      <span className="text-black/25">·</span>
                      <span className="text-[#71717A]">{art.date}</span>
                      {isDeleted && (
                        <span className="text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                          ถูกลบ
                        </span>
                      )}
                      {!isDeleted && isHidden && (
                        <span className="text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                          ซ่อนอยู่
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#241C18] truncate">{art.title}</p>
                    <p className="text-xs text-[#71717A] truncate">{art.excerpt}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isDeleted ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditing(art)}
                          className="h-9 px-3.5 rounded-full border border-black/12 text-xs font-semibold hover:border-[#A52B35] hover:text-[#A52B35] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <PencilLine className="w-3.5 h-3.5" />
                          แก้ไข
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleHideArticle(art.id)}
                          className="h-9 px-3 rounded-full border border-black/12 text-xs font-semibold hover:bg-[#F4F4F5] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          {isHidden ? 'แสดง' : 'ซ่อน'}
                        </button>
                        {confirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteArticle(art.id);
                                setPendingDeleteId(null);
                              }}
                              className="h-9 px-3 rounded-full bg-red-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              ยืนยันลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="h-9 px-3 rounded-full border border-black/12 text-xs font-semibold cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(art.id)}
                            className="h-9 px-3 rounded-full border border-black/12 text-xs font-semibold text-red-600 hover:bg-red-50 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            ลบ
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRestoreArticle(art.id)}
                        className="h-9 px-3.5 rounded-full bg-[#A52B35] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        กู้คืน
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'categories' && (
          <div className="space-y-6">
            <form
              noValidate
              onSubmit={handleCreateCategory}
              className="rounded-[24px] bg-white border border-black/[0.08] p-5 flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="ชื่อหมวดหมู่ใหม่..."
                className="flex-1 h-10 px-4 rounded-[12px] border border-black/15 text-sm outline-none focus:border-[#A52B35]"
              />
              <select
                value={newCatSection}
                onChange={(e) => setNewCatSection(e.target.value as BlogSectionSlot)}
                className="h-10 px-3 rounded-[12px] border border-black/15 text-sm bg-white"
              >
                <option value="allthings">ALL THINGS DICE</option>
                <option value="latest">THE LATEST</option>
                <option value="discography">DISCOGRAPHY</option>
                <option value="story">THE STORY</option>
                <option value="critic">THE CRITIC</option>
                <option value="interview">THE INTERVIEW</option>
              </select>
              <button
                type="submit"
                className="h-10 px-5 rounded-full bg-[#241C18] text-white text-xs font-semibold hover:bg-[#A52B35] transition-colors cursor-pointer"
              >
                เพิ่มหมวดหมู่
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {snapshot.categories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-[20px] bg-white border border-black/[0.08] p-5 space-y-1.5"
                >
                  <p className="text-[10px] font-bold tracking-[0.16em] text-[#A52B35] uppercase bt-font-en">
                    {cat.section}
                  </p>
                  <h3 className="text-base font-bold text-[#241C18]">{cat.name}</h3>
                  <p className="text-xs text-[#71717A]">{cat.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'logs' && (
          <div className="rounded-[24px] bg-white border border-black/[0.08] divide-y divide-black/[0.06]">
            {snapshot.logs.map((log: BlogActivityLog) => (
              <div key={log.id} className="p-4 md:p-5 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#241C18]">{log.targetTitle}</p>
                  <p className="text-xs text-[#71717A]">
                    {log.action.toUpperCase()} · {log.actor} ·{' '}
                    {new Date(log.timestamp).toLocaleString('th-TH')}
                  </p>
                </div>
                {log.targetType === 'article' && deletedSet.has(log.targetId) && (
                  <button
                    type="button"
                    onClick={() => onRestoreArticle(log.targetId)}
                    className="px-3 py-1.5 rounded-full bg-[#A52B35]/10 text-[#A52B35] text-xs font-semibold cursor-pointer"
                  >
                    กู้คืน
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                onSaveSettings({ ...settingsDraft, updatedAt: new Date().toISOString() });
                onNotify('บันทึกการตั้งค่าเว็บไซต์เรียบร้อยแล้ว');
              }}
              className="lg:col-span-8 rounded-[24px] bg-white border border-black/[0.08] p-6 space-y-4"
            >
              <h2 className="text-lg font-bold">ตั้งค่าข้อความหลักและแบนเนอร์</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#52525B]">Marquee บรรทัดบน</span>
                  <input
                    value={settingsDraft.marqueeTopText}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, marqueeTopText: e.target.value }))
                    }
                    className="w-full h-10 px-3.5 rounded-[12px] border border-black/15 text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#52525B]">Marquee บรรทัดล่าง</span>
                  <input
                    value={settingsDraft.marqueeBottomText}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, marqueeBottomText: e.target.value }))
                    }
                    className="w-full h-10 px-3.5 rounded-[12px] border border-black/15 text-sm"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#52525B]">คำโปรย Manifesto</span>
                <textarea
                  rows={3}
                  value={settingsDraft.manifestoQuote}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, manifestoQuote: e.target.value }))
                  }
                  className="w-full p-3.5 rounded-[12px] border border-black/15 text-sm"
                />
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#52525B]">หัวข้อแบนเนอร์ท้ายเว็บ</span>
                  <input
                    value={settingsDraft.bannerHeadline}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, bannerHeadline: e.target.value }))
                    }
                    className="w-full h-10 px-3.5 rounded-[12px] border border-black/15 text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#52525B]">คำบรรยายแบนเนอร์ท้ายเว็บ</span>
                  <input
                    value={settingsDraft.bannerSubline}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, bannerSubline: e.target.value }))
                    }
                    className="w-full h-10 px-3.5 rounded-[12px] border border-black/15 text-sm"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="h-10 px-6 rounded-full bg-[#241C18] text-white text-xs font-semibold hover:bg-[#A52B35] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                บันทึกการตั้งค่า
              </button>
            </form>

            <div className="lg:col-span-4 space-y-5">
              <div className="rounded-[24px] bg-white border border-black/[0.08] p-6 space-y-4">
                <h2 className="text-lg font-bold">สำรอง &amp; นำเข้าข้อมูล (JSON)</h2>
                <p className="text-xs text-[#71717A] leading-relaxed">
                  ส่งออกคลังบทความ หมวดหมู่ และการตั้งค่าทั้งหมดเป็นไฟล์ JSON เพื่อสำรองหรือย้ายไปยัง PocketBase
                </p>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="w-full h-10 rounded-full border border-black/15 hover:border-[#A52B35] hover:text-[#A52B35] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export JSON Backup
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-10 rounded-full bg-[#FBF5EE] border border-[#A52B35]/25 text-[#A52B35] hover:bg-[#A52B35] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Import JSON Backup
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>

              <div className="rounded-[24px] bg-white border border-black/[0.08] p-6 space-y-3">
                <h2 className="text-sm font-bold">ทีมบรรณาธิการ</h2>
                {snapshot.admins.map((adm) => (
                  <div key={adm.id} className="text-xs flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-[#241C18]">{adm.name}</p>
                      <p className="text-[#71717A]">{adm.email}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#FBF5EE] text-[#A52B35] font-semibold">
                      {adm.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FullScreenArticleStudio({
  article,
  categories,
  media,
  onAddMedia,
  onSave,
  onClose,
  onNotify,
}: {
  article: BlogArticle | null;
  categories: BlogCategory[];
  media: StoredMediaAsset[];
  onAddMedia: (asset: StoredMediaAsset) => void;
  onSave: (article: BlogArticle) => void;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'error') => void;
}) {
  const draftKey = article?.id || 'new';
  const [mode, setMode] = useState<EditorMode>('split');
  const [errorBanner, setErrorBanner] = useState('');
  const [confirmExit, setConfirmExit] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const initial: BlogArticle = useMemo(() => {
    const saved = readDraftAutosave(draftKey);
    const base: BlogArticle = article || {
      id: `art-${Date.now()}`,
      slug: '',
      title: '',
      excerpt: '',
      body: '',
      category: categories[0]?.name || 'THE LATEST',
      section: categories[0]?.section || 'latest',
      author: 'Editorial Desk',
      date: new Date().toISOString().slice(0, 10),
      readTime: '4 นาที',
      imageUrl: CURATED_EDITORIAL_IMAGES[0].url,
      tags: ['DICE'],
      status: 'published',
      updatedAt: new Date().toISOString(),
    };
    return saved && saved.title ? { ...base, ...saved } : base;
  }, [article, categories, draftKey]);

  const [draft, setDraft] = useState<BlogArticle>(initial);
  const [tagsText, setTagsText] = useState(initial.tags.join(', '));

  const patch = <K extends keyof BlogArticle>(key: K, value: BlogArticle[K]) => {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      saveDraftAutosave(draftKey, next);
      return next;
    });
    setIsDirty(true);
    setErrorBanner('');
  };

  const handleUploadImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { asset, deduplicated } = await optimizeAndStoreImage(file, media);
      if (!deduplicated) onAddMedia(asset);
      patch('imageUrl', asset.dataUrl);
      onNotify(
        deduplicated
          ? 'พบไฟล์รูปซ้ำในคลัง จึงนำกลับมาใช้ทันที (SHA-256 Deduplicated)'
          : 'บีบอัดเป็น WebP และตั้งเป็นภาพปกเรียบร้อยแล้ว'
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'อัปโหลดรูปภาพไม่สำเร็จ');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      setErrorBanner('กรุณากรอกหัวข้อบทความก่อนบันทึก');
      return;
    }
    if (!draft.excerpt.trim()) {
      setErrorBanner('กรุณากรอกคำโปรยสั้น (Excerpt) ก่อนบันทึก');
      return;
    }
    const cleanSlug =
      draft.slug.trim() ||
      draft.title
        .toLowerCase()
        .replace(/[^a-z0-9ก-๙]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 64) ||
      `article-${Date.now()}`;

    const matchedCat = categories.find((c) => c.name === draft.category);
    const finalArticle: BlogArticle = {
      ...draft,
      slug: cleanSlug,
      section: matchedCat?.section || draft.section,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      updatedAt: new Date().toISOString(),
    };
    clearDraftAutosave(draftKey);
    setIsDirty(false);
    onSave(finalArticle);
  };

  const requestClose = () => {
    if (isDirty) {
      setConfirmExit(true);
      return;
    }
    onClose();
  };

  return (
    <form
      noValidate
      onSubmit={handleSave}
      className="fixed inset-0 z-[95] bg-white flex flex-col"
    >
      {/* Top Studio Bar */}
      <div className="h-16 px-4 md:px-6 border-b border-black/10 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={requestClose}
            className="w-9 h-9 rounded-full hover:bg-[#F4F4F5] flex items-center justify-center cursor-pointer"
            aria-label="ปิด"
          >
            <X className="w-5 h-5" />
          </button>
          <p className="text-sm font-bold truncate">
            {article ? 'แก้ไขบทความ' : 'เขียนบทความใหม่'}
          </p>
          {isDirty && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
              บันทึกฉบับร่างอัตโนมัติแล้ว
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden md:inline-flex items-center p-1 rounded-full bg-[#F4F4F5]">
            {(['split', 'write', 'preview'] as EditorMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase cursor-pointer bt-font-en ${
                  mode === m ? 'bg-white text-[#241C18] shadow-sm' : 'text-[#71717A]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            type="submit"
            className="h-9 px-5 rounded-full bg-[#A52B35] text-white text-xs font-bold hover:bg-[#6D28D9] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            บันทึก
          </button>
        </div>
      </div>

      {/* Inline unsaved exit confirmation (no window.confirm) */}
      {confirmExit && (
        <div className="px-6 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-amber-900 font-medium">
            มีการแก้ไขที่ยังไม่ได้บันทึก ต้องการออกจากหน้านี้หรือไม่?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmExit(false)}
              className="px-3 py-1.5 rounded-full bg-white border border-amber-300 font-semibold cursor-pointer"
            >
              แก้ไขต่อ
            </button>
            <button
              type="button"
              onClick={() => {
                clearDraftAutosave(draftKey);
                onClose();
              }}
              className="px-3 py-1.5 rounded-full bg-red-600 text-white font-semibold cursor-pointer"
            >
              ทิ้งฉบับร่างและออก
            </button>
          </div>
        </div>
      )}

      {errorBanner && (
        <div className="px-6 py-2.5 bg-red-50 border-b border-red-200 text-xs text-red-700 font-medium">
          {errorBanner}
        </div>
      )}

      {/* Main Split Body */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2">
        {(mode === 'split' || mode === 'write') && (
          <div
            className={`${
              mode === 'write' ? 'lg:col-span-2 max-w-4xl mx-auto w-full' : ''
            } overflow-y-auto p-6 space-y-5 border-r border-black/10`}
          >
            <input
              value={draft.title}
              onChange={(e) => patch('title', e.target.value)}
              placeholder="หัวข้อบทความ..."
              className="w-full text-2xl font-bold outline-none placeholder:text-[#A1A1AA]"
            />

            <textarea
              rows={2}
              value={draft.excerpt}
              onChange={(e) => patch('excerpt', e.target.value)}
              placeholder="คำโปรยสั้น (Excerpt)..."
              className="w-full p-3.5 rounded-[14px] border border-black/12 text-sm outline-none focus:border-[#A52B35]"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={draft.category}
                onChange={(e) => patch('category', e.target.value)}
                className="h-10 px-3 rounded-[12px] border border-black/12 text-xs font-semibold bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={draft.date}
                onChange={(e) => patch('date', e.target.value)}
                className="h-10 px-3 rounded-[12px] border border-black/12 text-xs"
              />
              <input
                value={draft.readTime}
                onChange={(e) => patch('readTime', e.target.value)}
                placeholder="เวลาอ่าน เช่น 5 นาที"
                className="h-10 px-3 rounded-[12px] border border-black/12 text-xs"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#52525B]">ภาพปกบทความ</span>
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  disabled={uploading}
                  className="text-xs font-semibold text-[#A52B35] inline-flex items-center gap-1 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  {uploading ? 'กำลังแปลงเป็น WebP...' : 'อัปโหลดรูป'}
                </button>
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadImage}
                  className="hidden"
                />
              </div>
              <div className="grid grid-cols-6 gap-2">
                {CURATED_EDITORIAL_IMAGES.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => patch('imageUrl', img.url)}
                    className={`aspect-[4/3] rounded-[10px] overflow-hidden border-2 cursor-pointer ${
                      draft.imageUrl === img.url ? 'border-[#A52B35]' : 'border-transparent'
                    }`}
                    title={img.label}
                  >
                    <SafeEditorialImage src={img.url} alt={img.label} />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={14}
              value={draft.body}
              onChange={(e) => patch('body', e.target.value)}
              placeholder="เขียนเนื้อหาบทความด้วย Markdown (รองรับ ##, ###, >, -, 1., **bold**, ![alt](url), ---)..."
              className="w-full p-4 rounded-[16px] border border-black/12 text-sm leading-relaxed font-mono outline-none focus:border-[#A52B35]"
            />

            <input
              value={tagsText}
              onChange={(e) => {
                setTagsText(e.target.value);
                setIsDirty(true);
              }}
              placeholder="แท็ก คั่นด้วยจุลภาค เช่น LIVE, CONCERT, DICE"
              className="w-full h-10 px-4 rounded-[12px] border border-black/12 text-xs"
            />
          </div>
        )}

        {(mode === 'split' || mode === 'preview') && (
          <div
            className={`${
              mode === 'preview' ? 'lg:col-span-2 max-w-4xl mx-auto w-full' : ''
            } overflow-y-auto p-6 md:p-10 bg-[#FAFAFA]`}
          >
            <p className="text-[10px] font-bold tracking-[0.2em] text-[#A52B35] uppercase bt-font-en mb-2">
              LIVE PREVIEW · {draft.category}
            </p>
            <h1 className="text-3xl font-extrabold mb-3 leading-tight">
              {draft.title || 'หัวข้อบทความตัวอย่าง'}
            </h1>
            <p className="text-base text-[#52525B] mb-6">
              {draft.excerpt || 'คำโปรยบทความจะแสดงที่นี่'}
            </p>
            <div className="aspect-[16/10] w-full overflow-hidden rounded-[22px] mb-8 bg-white border border-black/[0.06]">
              <SafeEditorialImage src={draft.imageUrl} alt={draft.title || 'Preview'} />
            </div>
            <MarkdownRichBody content={draft.body} />
          </div>
        )}
      </div>
    </form>
  );
}
