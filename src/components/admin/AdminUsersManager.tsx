import {
  CheckCircle2,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { ManagedStaffAccount } from '../../types/cms';
import { resolveAppAssetUrl, resolveOptimizedImageUrl } from '../../utils/assetUrl';
import { AdminConfirmDialog, PendingConfirmAction } from './AdminSaveControls';

type ManagedUserRole = 'Member' | 'Editor' | 'Admin' | 'Super Admin';
type StaffRole = 'Editor' | 'Admin' | 'Super Admin';

interface ManagedUserRow {
  id: string;
  email: string;
  displayName: string;
  username: string;
  role: string;
  avatarUrl: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

const ROLE_OPTIONS: ManagedUserRole[] = ['Member', 'Editor', 'Admin', 'Super Admin'];
const STAFF_ROLE_OPTIONS: StaffRole[] = ['Editor', 'Admin', 'Super Admin'];

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  });
}

function getRoleBadgeClass(role: string): string {
  if (role === 'Super Admin') {
    return 'bg-[#6D4AFF]/15 text-[#4930A8] dark:bg-[#6D4AFF]/30 dark:text-[#DFD5FF] border-[#6D4AFF]/35';
  }
  if (role === 'Admin') {
    return 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30';
  }
  if (role === 'Editor') {
    return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  }
  return 'bg-[#F4F2FA] dark:bg-[#211C33] text-[#66617A] dark:text-[#B4AFC8] border-[#E4DFF2] dark:border-[#322B4A]';
}

export function AdminUsersManager() {
  const { adminUser, accessToken } = useAdminAuth();
  const isSuperAdmin = adminUser?.role === 'Super Admin';

  const [users, setUsers] = useState<ManagedUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [requiresServiceRole, setRequiresServiceRole] = useState(false);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | ManagedUserRole>('all');
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);

  // Staff Accounts (username + password login)
  const [staffAccounts, setStaffAccounts] = useState<ManagedStaffAccount[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [showCreateStaff, setShowCreateStaff] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('Editor');
  const [resetPwStaffId, setResetPwStaffId] = useState<string | null>(null);
  const [resetPwValue, setResetPwValue] = useState('');

  const loadStaffAccounts = useCallback(async () => {
    if (!accessToken || !isSuperAdmin) return;
    setStaffLoading(true);
    try {
      const res = await fetch('/backend/admin/staff', {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        accounts?: ManagedStaffAccount[];
      };
      if (res.ok && Array.isArray(json.accounts)) {
        setStaffAccounts(json.accounts);
      }
    } catch {
      // ignore transient error
    } finally {
      setStaffLoading(false);
    }
  }, [accessToken, isSuperAdmin]);

  const loadUsers = useCallback(async () => {
    if (!accessToken || !isSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/backend/admin/users', {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        users?: ManagedUserRow[];
        requiresServiceRole?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(json.message || json.error || 'ไม่สามารถโหลดรายชื่อผู้ใช้ได้');
        setUsers([]);
        return;
      }
      setRequiresServiceRole(Boolean(json.requiresServiceRole));
      setUsers(Array.isArray(json.users) ? json.users : []);
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
    } finally {
      setLoading(false);
    }
  }, [accessToken, isSuperAdmin]);

  useEffect(() => {
    void loadUsers();
    void loadStaffAccounts();
  }, [loadUsers, loadStaffAccounts]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter]);

  const roleCounts = useMemo(() => {
    let superAdmins = 0;
    let admins = 0;
    let editors = 0;
    let members = 0;
    for (const u of users) {
      if (u.role === 'Super Admin') superAdmins += 1;
      else if (u.role === 'Admin') admins += 1;
      else if (u.role === 'Editor') editors += 1;
      else members += 1;
    }
    return { superAdmins, admins, editors, members };
  }, [users]);

  const handleCreateStaff = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setSaving(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await fetch('/backend/admin/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          username: newUsername,
          displayName: newDisplayName,
          email: newEmail,
          password: newPassword,
          role: newStaffRole,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        account?: ManagedStaffAccount;
        message?: string;
      };
      if (!res.ok || !json.account) {
        setErrorMsg(json.message || 'ไม่สามารถสร้างบัญชีทีมงานได้');
        return;
      }
      setStaffAccounts((prev) => [json.account!, ...prev]);
      setNoticeMsg(`สร้างบัญชี @${json.account.username} (${json.account.role}) เรียบร้อยแล้ว`);
      setNewUsername('');
      setNewDisplayName('');
      setNewEmail('');
      setNewPassword('');
      setShowCreateStaff(false);
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดระหว่างสร้างบัญชีทีมงาน');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStaff = async (
    staffId: string,
    patch: { role?: StaffRole; isActive?: boolean; password?: string }
  ) => {
    if (!accessToken) return;
    setSaving(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await fetch(`/backend/admin/staff/${encodeURIComponent(staffId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(patch),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        account?: ManagedStaffAccount;
        message?: string;
      };
      if (!res.ok || !json.account) {
        setErrorMsg(json.message || 'ไม่สามารถอัปเดตบัญชีทีมงานได้');
        return;
      }
      setStaffAccounts((prev) => prev.map((a) => (a.id === staffId ? json.account! : a)));
      setNoticeMsg(`อัปเดตบัญชี @${json.account.username} เรียบร้อยแล้ว`);
      if (patch.password) {
        setResetPwStaffId(null);
        setResetPwValue('');
      }
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดระหว่างอัปเดตบัญชีทีมงาน');
    } finally {
      setSaving(false);
      setPendingConfirm(null);
    }
  };

  const handleDeleteStaff = async (acc: ManagedStaffAccount) => {
    if (!accessToken) return;
    setSaving(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await fetch(`/backend/admin/staff/${encodeURIComponent(acc.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setErrorMsg(json.message || 'ไม่สามารถลบบัญชีทีมงานได้');
        return;
      }
      setStaffAccounts((prev) => prev.filter((a) => a.id !== acc.id));
      setNoticeMsg(`ลบบัญชี @${acc.username} ออกจากระบบแล้ว`);
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดระหว่างลบบัญชีทีมงาน');
    } finally {
      setSaving(false);
      setPendingConfirm(null);
    }
  };

  const updateRoleOnServer = async (user: ManagedUserRow, nextRole: ManagedUserRole) => {
    if (!accessToken) return;
    setSaving(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await fetch(`/backend/admin/users/${encodeURIComponent(user.id)}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ role: nextRole }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        user?: ManagedUserRow;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(json.message || json.error || 'ไม่สามารถอัปเดตสิทธิ์ผู้ใช้ได้');
        return;
      }
      setUsers((prev) =>
        prev.map((row) =>
          row.id === user.id
            ? {
                ...row,
                role: json.user?.role || nextRole,
                updatedAt: json.user?.updatedAt || new Date().toISOString(),
              }
            : row
        )
      );
      setNoticeMsg(`อัปเดตสิทธิ์ของ ${user.displayName || user.email} เป็น ${nextRole} เรียบร้อยแล้ว`);
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดระหว่างอัปเดตสิทธิ์ผู้ใช้');
    } finally {
      setSaving(false);
      setPendingConfirm(null);
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-6 sm:p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h2 className="text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
            เฉพาะ Super Admin เท่านั้น
          </h2>
            <p className="text-xs text-[#777584] dark:text-[#A19DB2] leading-relaxed">
              บัญชีของคุณมีสิทธิ์ระดับ <strong>{adminUser?.role || 'Admin'}</strong> จึงสามารถจัดการเนื้อหาและระบบได้ตามสิทธิ์ที่ได้รับ ส่วนการแต่งตั้งหรือลดสิทธิ์ทีมงานจะจำกัดเฉพาะ Super Admin เพื่อความปลอดภัยค่ะ
            </p>
          </div>
        </div>
      );
    }

  return (
    <div className="space-y-5">
      {/* Staff / Writer Accounts Section */}
      <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#6D4AFF]" />
              <span>บัญชีทีมงาน &amp; นักเขียน BLOG (Multi-Account Login · {staffAccounts.length} บัญชี)</span>
            </h2>
            <p className="text-xs text-[#777584] dark:text-[#A19DB2] mt-0.5">
              สร้างบัญชีชื่อผู้ใช้/รหัสผ่านให้ทีมงานเข้าสู่ระบบหลังบ้าน: <strong>Editor</strong> แก้ไขได้เฉพาะบทความ BLOG และดูประวัติ, <strong>Admin</strong> จัดการเนื้อหาทั้งหมด
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateStaff((p) => !p)}
            className="h-9 px-3.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5734E6] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showCreateStaff ? 'ปิดฟอร์ม' : 'เพิ่มบัญชีทีมงาน'}</span>
          </button>
        </div>

        {showCreateStaff && (
          <form
            onSubmit={handleCreateStaff}
            className="rounded-xl bg-[#FAF9FD] dark:bg-[#110F18] border border-[#E6E3EF] dark:border-[#282438] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#524D66] dark:text-[#B8B2CC] mb-1">
                  ชื่อผู้ใช้ (Username)
                </label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="เช่น writer01"
                  className="h-9 px-3 rounded-lg bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] text-xs w-full focus:outline-none focus:border-[#6D4AFF]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#524D66] dark:text-[#B8B2CC] mb-1">
                  ชื่อที่แสดง (Display Name / นามปากกา)
                </label>
                <input
                  type="text"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder="เช่น PRIZE Editorial"
                  className="h-9 px-3 rounded-lg bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] text-xs w-full focus:outline-none focus:border-[#6D4AFF]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#524D66] dark:text-[#B8B2CC] mb-1">
                  อีเมล (ไม่บังคับ)
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="writer@prizefordice.com"
                  className="h-9 px-3 rounded-lg bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] text-xs w-full focus:outline-none focus:border-[#6D4AFF]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#524D66] dark:text-[#B8B2CC] mb-1">
                  รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="กำหนดรหัสผ่าน..."
                  className="h-9 px-3 rounded-lg bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] text-xs w-full focus:outline-none focus:border-[#6D4AFF]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#524D66] dark:text-[#B8B2CC] mb-1">
                  ระดับสิทธิ์ (Role)
                </label>
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as StaffRole)}
                  className="h-9 px-3 rounded-lg bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] text-xs w-full focus:outline-none focus:border-[#6D4AFF]"
                >
                  <option value="Editor">Editor (นักเขียน — เฉพาะ BLOG)</option>
                  <option value="Admin">Admin (ผู้ดูแลเนื้อหาทั้งหมด)</option>
                  <option value="Super Admin">Super Admin (ผู้ดูแลสูงสุด)</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 rounded-lg bg-[#6D4AFF] hover:bg-[#5734E6] text-white text-xs font-semibold w-full cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'กำลังสร้าง...' : 'บันทึกสร้างบัญชี'}
                </button>
              </div>
            </div>
          </form>
        )}

        {staffLoading ? (
          <p className="text-xs text-[#777584] py-3">กำลังโหลดบัญชีทีมงาน...</p>
        ) : staffAccounts.length === 0 ? (
          <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#110F18] border border-dashed border-[#DFDBE8] dark:border-[#2B263D] p-5 text-center text-xs text-[#777584]">
            ยังไม่มีบัญชีทีมงานแบบแยกเข้าสู่ระบบ สามารถกด &quot;เพิ่มบัญชีทีมงาน&quot; เพื่อสร้างสิทธิ์ Editor หรือ Admin ให้นักเขียนได้ทันที
          </div>
        ) : (
          <div className="divide-y divide-[#ECE9F4] dark:divide-[#262236] border border-[#ECE9F4] dark:border-[#262236] rounded-xl overflow-hidden">
            {staffAccounts.map((acc) => (
              <div
                key={acc.id}
                className="p-3.5 bg-white dark:bg-[#14121C] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8]">
                      {acc.displayName}
                    </span>
                    <span className="text-[11px] font-mono text-[#777584]">@{acc.username}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${getRoleBadgeClass(
                        acc.role
                      )}`}
                    >
                      {acc.role}
                    </span>
                    {!acc.isActive && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-300 text-[10px] font-semibold">
                        ระงับชั่วคราว
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">
                    {acc.email} · สร้างเมื่อ {formatDate(new Date(acc.createdAt).toISOString())}
                  </p>
                  {resetPwStaffId === acc.id && (
                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="password"
                        minLength={6}
                        value={resetPwValue}
                        onChange={(e) => setResetPwValue(e.target.value)}
                        placeholder="รหัสผ่านใหม่ (6+ ตัว)..."
                        className="h-8 px-2.5 rounded-lg bg-[#FAF9FC] dark:bg-[#0F0E15] border border-[#E6E3EF] dark:border-[#282438] text-xs"
                      />
                      <button
                        type="button"
                        disabled={saving || resetPwValue.length < 6}
                        onClick={() => void handleUpdateStaff(acc.id, { password: resetPwValue })}
                        className="h-8 px-3 rounded-lg bg-[#6D4AFF] text-white text-xs font-medium disabled:opacity-45 cursor-pointer"
                      >
                        บันทึกรหัสผ่าน
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetPwStaffId(null);
                          setResetPwValue('');
                        }}
                        className="text-xs text-[#777584] cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <select
                    disabled={saving}
                    value={acc.role}
                    onChange={(e) =>
                      void handleUpdateStaff(acc.id, { role: e.target.value as StaffRole })
                    }
                    className="h-8 px-2.5 rounded-lg bg-[#FAF9FC] dark:bg-[#0F0E15] border border-[#E6E3EF] dark:border-[#282438] text-xs font-medium cursor-pointer"
                  >
                    {STAFF_ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleUpdateStaff(acc.id, { isActive: !acc.isActive })}
                    className="h-8 px-2.5 rounded-lg border border-[#E6E3EF] dark:border-[#282438] text-[11px] font-medium hover:border-[#6D4AFF] cursor-pointer"
                  >
                    {acc.isActive ? 'ปิดชั่วคราว' : 'เปิดใช้งาน'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetPwStaffId(acc.id);
                      setResetPwValue('');
                    }}
                    title="เปลี่ยนรหัสผ่าน"
                    className="w-8 h-8 rounded-lg border border-[#E6E3EF] dark:border-[#282438] inline-flex items-center justify-center text-[#777584] hover:text-[#6D4AFF] cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingConfirm({
                        mode: 'delete',
                        itemLabel: `ลบบัญชีทีมงาน @${acc.username} (${acc.displayName})`,
                        applyDraft: () => void handleDeleteStaff(acc),
                        saveNow: () => handleDeleteStaff(acc),
                      })
                    }
                    title="ลบบัญชี"
                    className="w-8 h-8 rounded-lg border border-[#E6E3EF] dark:border-[#282438] inline-flex items-center justify-center text-[#777584] hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#6D4AFF]" />
              <span>จัดการบัญชีผู้ใช้ &amp; สิทธิ์ผู้ดูแลระบบ (RBAC · {users.length} บัญชี)</span>
            </h2>
            <p className="text-xs text-[#777584] dark:text-[#A19DB2] mt-0.5">
              ตรวจสอบรายชื่อผู้ใช้และปรับบทบาทระหว่าง Member, Editor, Admin และ Super Admin
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadUsers()}
            className="h-9 px-3.5 rounded-xl border border-[#E6E3EF] dark:border-[#2A253D] text-xs font-medium text-[#4930A8] dark:text-[#DFD5FF] inline-flex items-center gap-1.5 hover:border-[#6D4AFF] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>รีเฟรช</span>
          </button>
        </div>

        {/* Role Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#1A1628] border border-[#ECE8F6] dark:border-[#2B2542] px-3.5 py-2.5">
            <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">Super Admin</p>
            <p className="text-lg font-bold text-[#6D4AFF] dark:text-[#C5B6FF] tabular-nums">
              {roleCounts.superAdmins}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#1A1628] border border-[#ECE8F6] dark:border-[#2B2542] px-3.5 py-2.5">
            <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">Admin</p>
            <p className="text-lg font-bold text-sky-600 dark:text-sky-300 tabular-nums">
              {roleCounts.admins}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#1A1628] border border-[#ECE8F6] dark:border-[#2B2542] px-3.5 py-2.5">
            <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">Editor (BLOG)</p>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-300 tabular-nums">
              {roleCounts.editors}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF9FC] dark:bg-[#1A1628] border border-[#ECE8F6] dark:border-[#2B2542] px-3.5 py-2.5">
            <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">Member</p>
            <p className="text-lg font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums">
              {roleCounts.members}
            </p>
          </div>
        </div>

        {noticeMsg && (
          <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{noticeMsg}</span>
            </span>
            <button type="button" onClick={() => setNoticeMsg(null)} className="font-semibold hover:underline cursor-pointer">
              ปิด
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 px-4 py-2.5 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-2">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)} className="font-semibold hover:underline cursor-pointer">
              ปิด
            </button>
          </div>
        )}

        {requiresServiceRole && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
            ไม่สามารถอ่านหรือปรับสิทธิ์รายชื่อผู้ใช้ทั้งหมดได้ กรุณาตรวจสอบสิทธิ์ Super Admin ของคุณในระบบ PocketBase / Backend
          </div>
        )}

        {/* Search & Role Filter */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8E89A3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อ, อีเมล หรือ User ID..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#FAF9FC] dark:bg-[#0F0E15] border border-[#E6E3EF] dark:border-[#282438] text-xs text-[#22212A] dark:text-[#F4F3F8] focus:outline-none focus:border-[#6D4AFF]"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(['all', ...ROLE_OPTIONS] as const).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`h-9 px-3 rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  roleFilter === role
                    ? 'bg-[#6D4AFF] border-[#6D4AFF] text-white'
                    : 'bg-[#FAF9FC] dark:bg-[#191527] border-[#E6E3EF] dark:border-[#2A2442] text-[#5C586C] dark:text-[#C5C0D8] hover:border-[#6D4AFF]/50'
                }`}
              >
                {role === 'all' ? 'ทั้งหมด' : role}
              </button>
            ))}
          </div>
        </div>

        {/* Users List */}
        {loading ? (
          <div className="py-10 text-center text-xs text-[#777584] dark:text-[#A19DB2]">
            กำลังโหลดรายชื่อบัญชีผู้ใช้...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#777584] dark:text-[#A19DB2]">
            ไม่พบบัญชีผู้ใช้ที่ตรงกับเงื่อนไข
          </div>
        ) : (
          <div className="divide-y divide-[#ECE9F4] dark:divide-[#262236] border border-[#ECE9F4] dark:border-[#262236] rounded-xl overflow-hidden">
            {filteredUsers.map((user) => {
              const isSelf = user.id === adminUser?.id;
              return (
                <div
                  key={user.id}
                  className="p-3.5 sm:p-4 bg-white dark:bg-[#14121C] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {user.avatarUrl ? (
                      <img
                        src={resolveOptimizedImageUrl(user.avatarUrl, 96)}
                        alt={user.displayName}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const el = e.currentTarget;
                          const direct = resolveAppAssetUrl(user.avatarUrl || '');
                          if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                            el.dataset.fb = '1';
                            el.src = direct;
                          }
                        }}
                        className="w-10 h-10 rounded-full object-cover border border-[#E6E3EF] dark:border-[#2A2442] shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#EFEAFF] dark:bg-[#241D3D] text-[#6D4AFF] dark:text-[#C5B6FF] flex items-center justify-center shrink-0">
                        <UserCheck className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs sm:text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate">
                          {user.displayName || user.username || user.email || 'Unknown User'}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${getRoleBadgeClass(
                            user.role
                          )}`}
                        >
                          {user.role}
                        </span>
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                            คุณ
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#777584] dark:text-[#A19DB2] truncate mt-0.5">
                        {user.email || 'ไม่มีอีเมล'} · สมัครเมื่อ {formatDate(user.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label className="sr-only" htmlFor={`role-${user.id}`}>
                      เปลี่ยนสิทธิ์สำหรับ {user.displayName || user.email}
                    </label>
                    <select
                      id={`role-${user.id}`}
                      disabled={isSelf || saving}
                      value={ROLE_OPTIONS.includes(user.role as ManagedUserRole) ? user.role : 'Member'}
                      onChange={(e) => {
                        const nextRole = e.target.value as ManagedUserRole;
                        if (nextRole === user.role) return;
                        setPendingConfirm({
                          mode: 'add',
                          itemLabel: `เปลี่ยนสิทธิ์ "${user.displayName || user.email}" จาก ${user.role} เป็น ${nextRole}`,
                          applyDraft: () => {
                            void updateRoleOnServer(user, nextRole);
                          },
                          saveNow: () => updateRoleOnServer(user, nextRole),
                        });
                      }}
                      className="h-8 px-2.5 rounded-lg bg-[#FAF9FC] dark:bg-[#0F0E15] border border-[#E6E3EF] dark:border-[#282438] text-xs font-medium text-[#22212A] dark:text-[#F4F3F8] disabled:opacity-55 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AdminConfirmDialog
        pending={pendingConfirm}
        isSaving={saving}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}
