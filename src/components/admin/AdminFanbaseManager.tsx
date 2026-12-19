import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { defaultFanbases } from '../../data/fanbases';
import { cmsStore } from '../../services/cmsStore';
import {
  FanbaseChannelKind,
  FanbaseEntry,
  FanbaseGroupKey,
  FanbaseLink,
} from '../../types/cms';
import { resolveAppAssetUrl } from '../../utils/assetUrl';
import { AdminMediaUploader } from './AdminMediaUploader';
import {
  AdminConfirmDialog,
  AdminSaveBar,
  PendingConfirmAction,
  useAdminDirtySync,
  useAdminDraft,
} from './AdminSaveControls';

const GROUP_OPTIONS: { key: FanbaseGroupKey; label: string }[] = [
  { key: 'member', label: 'สมาชิกทั้ง 10 คน' },
  { key: 'support_th', label: 'ทีมซัพพอร์ตไทย' },
  { key: 'international', label: 'แฟนเบสต่างประเทศ' },
];

const CHANNEL_KINDS: { value: FanbaseChannelKind; label: string }[] = [
  { value: 'x', label: 'X (Twitter)' },
  { value: 'line', label: 'LINE OpenChat' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'hub', label: 'Link Hub / Carrd / อื่น ๆ' },
];

const DEFAULT_FANBASE_IMAGE = '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png';

export function AdminFanbaseManager() {
  const { draft, setDraft, markSaved, discard, isDirty } = useAdminDraft<FanbaseEntry[]>(
    () => cmsStore.getFanbases(),
    'fanbases'
  );
  useAdminDirtySync(isDirty);

  const [activeGroup, setActiveGroup] = useState<'all' | FanbaseGroupKey>('all');
  const [selectedId, setSelectedId] = useState<string | null>(() => draft[0]?.id ?? null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);

  const filteredList = useMemo(() => {
    const sorted = [...draft].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    if (activeGroup === 'all') return sorted;
    return sorted.filter((item) => item.group === activeGroup);
  }, [draft, activeGroup]);

  const activeEntry = useMemo(
    () => draft.find((item) => item.id === selectedId) ?? filteredList[0] ?? null,
    [draft, selectedId, filteredList]
  );

  const persistFanbases = async (nextList: FanbaseEntry[]): Promise<boolean> => {
    setIsSaving(true);
    try {
      const normalized = nextList.map((item, idx) => ({
        ...item,
        order: typeof item.order === 'number' ? item.order : idx + 1,
        isVisible: item.isVisible !== false,
      }));
      cmsStore.saveFanbases(normalized);
      const ok = await cmsStore.flushServerSync();
      if (ok) {
        markSaved(normalized);
        setLastSavedAt(Date.now());
      }
      return ok;
    } finally {
      setIsSaving(false);
    }
  };

  const updateEntry = (id: string, patch: Partial<FanbaseEntry>) => {
    setDraft((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleAddEntry = () => {
    const targetGroup: FanbaseGroupKey = activeGroup === 'all' ? 'member' : activeGroup;
    const sameGroupCount = draft.filter((d) => d.group === targetGroup).length;
    const newItem: FanbaseEntry = {
      id: `fb-${Date.now()}`,
      group: targetGroup,
      subtitleTh: 'บ้านแฟนเบสใหม่',
      subtitleEn: 'New Fanbase',
      fanbaseImage: DEFAULT_FANBASE_IMAGE,
      imageScale: 100,
      fanbaseName: 'ชื่อบ้านแฟนเบสใหม่',
      xLink: {
        kind: 'x',
        label: 'X',
        handle: '@handle',
        url: 'https://x.com/',
      },
      extraLinks: [],
      order: sameGroupCount + 1,
      isVisible: true,
    };
    const nextList = [...draft, newItem];
    setDraft(nextList);
    setSelectedId(newItem.id);
  };

  const handleMove = (id: string, direction: -1 | 1) => {
    const entry = draft.find((item) => item.id === id);
    if (!entry) return;
    const groupItems = [...draft]
      .filter((item) => item.group === entry.group)
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    const idx = groupItems.findIndex((item) => item.id === id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= groupItems.length) return;
    const copy = [...groupItems];
    const tmp = copy[idx];
    copy[idx] = copy[swapIdx];
    copy[swapIdx] = tmp;
    const orderMap = new Map(copy.map((item, i) => [item.id, i + 1]));
    setDraft((prev) =>
      prev.map((item) => (orderMap.has(item.id) ? { ...item, order: orderMap.get(item.id) } : item))
    );
  };

  const requestDelete = (entry: FanbaseEntry) => {
    const nextList = draft.filter((item) => item.id !== entry.id);
    setPendingConfirm({
      mode: 'delete',
      itemLabel: entry.fanbaseName,
      applyDraft: () => {
        setDraft(nextList);
        if (selectedId === entry.id) {
          setSelectedId(nextList[0]?.id ?? null);
        }
        setPendingConfirm(null);
      },
      saveNow: async () => {
        const ok = await persistFanbases(nextList);
        if (ok && selectedId === entry.id) {
          setSelectedId(nextList[0]?.id ?? null);
        }
        setPendingConfirm(null);
      },
    });
  };

  const updateExtraLink = (entry: FanbaseEntry, index: number, patch: Partial<FanbaseLink>) => {
    const nextLinks = [...(entry.extraLinks || [])];
    nextLinks[index] = { ...nextLinks[index], ...patch };
    updateEntry(entry.id, { extraLinks: nextLinks });
  };

  const addExtraLink = (entry: FanbaseEntry) => {
    updateEntry(entry.id, {
      extraLinks: [
        ...(entry.extraLinks || []),
        { kind: 'instagram', label: 'Instagram', handle: '', url: 'https://' },
      ],
    });
  };

  const removeExtraLink = (entry: FanbaseEntry, index: number) => {
    updateEntry(entry.id, {
      extraLinks: (entry.extraLinks || []).filter((_, i) => i !== index),
    });
  };

  const handleResetDefaults = () => {
    setPendingConfirm({
      mode: 'delete',
      itemLabel: 'รีเซ็ตรายชื่อทำเนียบบ้านแฟนเบสทั้งหมดกลับเป็นค่าเริ่มต้น',
      applyDraft: () => {
        setDraft(defaultFanbases);
        setSelectedId(defaultFanbases[0]?.id ?? null);
        setPendingConfirm(null);
      },
      saveNow: async () => {
        cmsStore.resetFanbases();
        const ok = await cmsStore.flushServerSync();
        if (ok) {
          markSaved(defaultFanbases);
          setSelectedId(defaultFanbases[0]?.id ?? null);
          setLastSavedAt(Date.now());
        }
        setPendingConfirm(null);
      },
    });
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#6D4AFF]" />
            <span>ทำเนียบบ้านแฟนเบส DICE (/fanbase)</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#6B6680] dark:text-[#A9A3BF] mt-1">
            เพิ่ม แก้ไข จัดลำดับ ซ่อน/แสดง และปรับขนาดโลโก้บ้านแฟนเบสสมาชิก ทีมซัพพอร์ตไทย และแฟนเบสต่างประเทศ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="h-9 px-3 rounded-lg border border-[#E6E3EF] dark:border-[#2E2942] bg-white dark:bg-[#14121C] text-xs font-medium text-[#6A6778] dark:text-[#B8B3CA] hover:border-amber-400 hover:text-amber-600 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>คืนค่าเริ่มต้น</span>
          </button>
          <button
            type="button"
            onClick={handleAddEntry}
            className="h-9 px-3.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5734E6] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มบ้านแฟนเบส</span>
          </button>
        </div>
      </div>

      {/* Group Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveGroup('all')}
          className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeGroup === 'all'
              ? 'bg-[#6D4AFF] text-white'
              : 'bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#2A253D] text-[#5D5870] dark:text-[#B8B3CA] hover:border-[#6D4AFF]/50'
          }`}
        >
          ทั้งหมด ({draft.length})
        </button>
        {GROUP_OPTIONS.map((grp) => {
          const count = draft.filter((item) => item.group === grp.key).length;
          return (
            <button
              key={grp.key}
              type="button"
              onClick={() => setActiveGroup(grp.key)}
              className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeGroup === grp.key
                  ? 'bg-[#6D4AFF] text-white'
                  : 'bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#2A253D] text-[#5D5870] dark:text-[#B8B3CA] hover:border-[#6D4AFF]/50'
              }`}
            >
              {grp.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Main Split Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E6E3EF] dark:border-[#2A253D] bg-white dark:bg-[#14121C] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#ECE8F4] dark:border-[#242034] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#55506A] dark:text-[#B8B3CA]">
              รายชื่อทั้งหมด ({filteredList.length})
            </span>
          </div>
          <div className="divide-y divide-[#F0EDF6] dark:divide-[#211D30] max-h-[680px] overflow-y-auto">
            {filteredList.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#7E7894] dark:text-[#9690AC]">
                ยังไม่มีบ้านแฟนเบสในหมวดนี้ กด “เพิ่มบ้านแฟนเบส” เพื่อเริ่มต้น
              </div>
            ) : (
              filteredList.map((entry, idx) => {
                const isSelected = activeEntry?.id === entry.id;
                const hidden = entry.isVisible === false;
                return (
                  <div
                    key={entry.id}
                    onClick={() => setSelectedId(entry.id)}
                    className={`p-3 flex items-center gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#F3EEFF] dark:bg-[#221A3B]'
                        : 'hover:bg-[#FAF9FC] dark:hover:bg-[#191624]'
                    } ${hidden ? 'opacity-60' : ''}`}
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#F5F3FA] dark:bg-[#1E1A2E] border border-[#E7E3F0] dark:border-[#2F2947] overflow-hidden shrink-0 flex items-center justify-center p-1">
                      <img
                        src={resolveAppAssetUrl(entry.fanbaseImage || DEFAULT_FANBASE_IMAGE)}
                        alt={entry.fanbaseName}
                        className="w-full h-full object-contain dark:invert"
                        style={{
                          transform: `scale(${Math.max(0.6, Math.min(1.8, (entry.imageScale ?? 100) / 100))})`,
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate">
                        {entry.fanbaseName}
                      </p>
                      <p className="text-[11px] text-[#6B6680] dark:text-[#A9A3BF] truncate">
                        {entry.subtitleTh}
                        {entry.unit ? ` · ${entry.unit}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        aria-label="เลื่อนขึ้น"
                        disabled={idx === 0}
                        onClick={() => handleMove(entry.id, -1)}
                        className="p-1.5 rounded-md text-[#77728A] hover:text-[#6D4AFF] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="เลื่อนลง"
                        disabled={idx === filteredList.length - 1}
                        onClick={() => handleMove(entry.id, 1)}
                        className="p-1.5 rounded-md text-[#77728A] hover:text-[#6D4AFF] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={hidden ? 'แสดงรายการ' : 'ซ่อนรายการ'}
                        onClick={() => updateEntry(entry.id, { isVisible: hidden })}
                        className="p-1.5 rounded-md text-[#77728A] hover:text-[#6D4AFF] cursor-pointer"
                      >
                        {hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Detail Editor */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E6E3EF] dark:border-[#2A253D] bg-white dark:bg-[#14121C] p-5 space-y-5">
          {!activeEntry ? (
            <p className="text-sm text-[#7E7894] dark:text-[#9690AC] text-center py-12">
              เลือกรายการทางซ้ายเพื่อแก้ไขข้อมูลบ้านแฟนเบส
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ECE8F4] dark:border-[#242034]">
                <div>
                  <h3 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                    {activeEntry.fanbaseName}
                  </h3>
                  <p className="text-[11px] text-[#7E7894] dark:text-[#9690AC]">ID: {activeEntry.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => requestDelete(activeEntry)}
                  className="h-8 px-3 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ลบรายการนี้</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#4D485E] dark:text-[#CEC9DE]">
                    หมวดหมู่
                  </span>
                  <select
                    value={activeEntry.group}
                    onChange={(e) =>
                      updateEntry(activeEntry.id, { group: e.target.value as FanbaseGroupKey })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#0F0D16] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                  >
                    {GROUP_OPTIONS.map((grp) => (
                      <option key={grp.key} value={grp.key}>
                        {grp.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#4D485E] dark:text-[#CEC9DE]">
                    ยูนิต (ถ้ามี)
                  </span>
                  <select
                    value={activeEntry.unit || ''}
                    onChange={(e) =>
                      updateEntry(activeEntry.id, {
                        unit:
                          e.target.value === 'DICERED' || e.target.value === 'DICEBLUE'
                            ? e.target.value
                            : undefined,
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#0F0D16] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                  >
                    <option value="">ไม่ระบุยูนิต</option>
                    <option value="DICERED">DICERED</option>
                    <option value="DICEBLUE">DICEBLUE</option>
                  </select>
                </label>

                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-[#4D485E] dark:text-[#CEC9DE]">
                    ชื่อบ้านแฟนเบส
                  </span>
                  <input
                    type="text"
                    value={activeEntry.fanbaseName}
                    onChange={(e) => updateEntry(activeEntry.id, { fanbaseName: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#0F0D16] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#4D485E] dark:text-[#CEC9DE]">
                    คำอธิบายย่อย (ภาษาไทย)
                  </span>
                  <input
                    type="text"
                    value={activeEntry.subtitleTh}
                    onChange={(e) => updateEntry(activeEntry.id, { subtitleTh: e.target.value })}
                    placeholder="เช่น MIN (มิน)"
                    className="w-full h-9 px-3 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#0F0D16] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#4D485E] dark:text-[#CEC9DE]">
                    คำอธิบายย่อย (ภาษาอังกฤษ)
                  </span>
                  <input
                    type="text"
                    value={activeEntry.subtitleEn}
                    onChange={(e) => updateEntry(activeEntry.id, { subtitleEn: e.target.value })}
                    placeholder="เช่น MIN"
                    className="w-full h-9 px-3 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#0F0D16] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                  />
                </label>
              </div>

              {/* Image & Scale */}
              <div className="space-y-3 pt-3 border-t border-[#ECE8F4] dark:border-[#242034]">
                <AdminMediaUploader
                  label="โลโก้ / รูปบ้านแฟนเบส"
                  value={activeEntry.fanbaseImage}
                  onChange={(url) => updateEntry(activeEntry.id, { fanbaseImage: url })}
                  category="site"
                  preserveOriginal
                  helperText="แนะนำรูปพื้นหลังใส PNG/WebP หรือสัดส่วน 1:1 (ไม่ลดขนาดต้นฉบับ)"
                />
                <div className="flex items-center gap-4">
                  <label className="flex-1 space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#4D485E] dark:text-[#CEC9DE]">
                      <span>ขนาดรูปโลโก้บ้านแฟนเบส</span>
                      <span className="font-semibold tabular-nums">{activeEntry.imageScale ?? 100}%</span>
                    </div>
                    <input
                      type="range"
                      min={60}
                      max={180}
                      step={5}
                      value={activeEntry.imageScale ?? 100}
                      onChange={(e) =>
                        updateEntry(activeEntry.id, { imageScale: Number(e.target.value) })
                      }
                      className="w-full accent-[#6D4AFF]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => updateEntry(activeEntry.id, { imageScale: 100 })}
                    className="h-8 px-2.5 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] text-[11px] text-[#6A6778] dark:text-[#B8B3CA] hover:border-[#6D4AFF] cursor-pointer"
                  >
                    100%
                  </button>
                </div>
              </div>

              {/* Primary X Link */}
              <div className="space-y-2.5 pt-3 border-t border-[#ECE8F4] dark:border-[#242034]">
                <p className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8]">ลิงก์หลัก (X / Twitter)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={activeEntry.xLink.handle}
                    onChange={(e) =>
                      updateEntry(activeEntry.id, {
                        xLink: { ...activeEntry.xLink, handle: e.target.value },
                      })
                    }
                    placeholder="@handle"
                    className="h-9 px-3 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#0F0D16] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                  />
                  <input
                    type="url"
                    value={activeEntry.xLink.url}
                    onChange={(e) =>
                      updateEntry(activeEntry.id, {
                        xLink: { ...activeEntry.xLink, url: e.target.value },
                      })
                    }
                    placeholder="https://x.com/..."
                    className="h-9 px-3 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#0F0D16] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                  />
                </div>
              </div>

              {/* Optional LINE OpenChat */}
              <div className="space-y-2.5 pt-3 border-t border-[#ECE8F4] dark:border-[#242034]">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                    ลิงก์ LINE OpenChat (ไม่บังคับ)
                  </p>
                  {activeEntry.lineLink ? (
                    <button
                      type="button"
                      onClick={() => updateEntry(activeEntry.id, { lineLink: undefined })}
                      className="text-[11px] text-red-500 hover:underline cursor-pointer"
                    >
                      ลบลิงก์ LINE
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        updateEntry(activeEntry.id, {
                          lineLink: {
                            kind: 'line',
                            label: 'LINE OpenChat',
                            handle: 'OpenChat',
                            url: 'https://line.me/ti/g2/',
                          },
                        })
                      }
                      className="text-[11px] text-[#6D4AFF] hover:underline cursor-pointer"
                    >
                      + เพิ่ม LINE OpenChat
                    </button>
                  )}
                </div>
                {activeEntry.lineLink && (
                  <input
                    type="url"
                    value={activeEntry.lineLink.url}
                    onChange={(e) =>
                      updateEntry(activeEntry.id, {
                        lineLink: { ...activeEntry.lineLink!, url: e.target.value },
                      })
                    }
                    placeholder="https://line.me/ti/g2/..."
                    className="w-full h-9 px-3 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#0F0D16] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                  />
                )}
              </div>

              {/* Extra Links */}
              <div className="space-y-2.5 pt-3 border-t border-[#ECE8F4] dark:border-[#242034]">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                    ช่องทางอื่นเพิ่มเติม ({activeEntry.extraLinks?.length || 0})
                  </p>
                  <button
                    type="button"
                    onClick={() => addExtraLink(activeEntry)}
                    className="text-xs text-[#6D4AFF] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มช่องทาง</span>
                  </button>
                </div>

                {(activeEntry.extraLinks || []).map((link, idx) => (
                  <div
                    key={`${activeEntry.id}-ext-${idx}`}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#FAF9FC] dark:bg-[#100E18] border border-[#ECE8F4] dark:border-[#242034]"
                  >
                    <select
                      value={link.kind}
                      onChange={(e) =>
                        updateExtraLink(activeEntry, idx, {
                          kind: e.target.value as FanbaseChannelKind,
                        })
                      }
                      className="sm:col-span-3 h-8 px-2 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#14121C] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                    >
                      {CHANNEL_KINDS.map((k) => (
                        <option key={k.value} value={k.value}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={link.label}
                      onChange={(e) => updateExtraLink(activeEntry, idx, { label: e.target.value })}
                      placeholder="ป้ายชื่อ"
                      className="sm:col-span-3 h-8 px-2.5 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#14121C] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                    />
                    <input
                      type="url"
                      value={link.url}
                      onChange={(e) => updateExtraLink(activeEntry, idx, { url: e.target.value })}
                      placeholder="https://..."
                      className="sm:col-span-5 h-8 px-2.5 rounded-lg border border-[#DCD7EA] dark:border-[#312B48] bg-white dark:bg-[#14121C] text-xs text-[#22212A] dark:text-[#F4F3F8]"
                    />
                    <button
                      type="button"
                      aria-label="ลบช่องทาง"
                      onClick={() => removeExtraLink(activeEntry, idx)}
                      className="sm:col-span-1 h-8 flex items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <AdminSaveBar
        isDirty={isDirty}
        isSaving={isSaving}
        lastSavedAt={lastSavedAt}
        onSave={async () => {
          await persistFanbases(draft);
        }}
        onDiscard={discard}
        summaryText={`รายการบ้านแฟนเบสทั้งหมด ${draft.length} บ้าน`}
      />

      <AdminConfirmDialog
        pending={pendingConfirm}
        isSaving={isSaving}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}
