import {
  useCallback,
  useEffect,
  useState,
  type ComponentProps,
  type FormEvent,
} from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Eye,
  EyeOff,
  KeyRound,
  Settings,
  Shield,
  Target,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AuthUser, SettingsTabId, UserRole } from '../types/claim';
import { ALL_ROLES, ROLE_POLICIES } from '../utils/rbac';
import { FeatureGuidePage } from './FeatureGuidePage';
import { TargetManagementPage } from './TargetManagementPage';
import { DataTransferPage } from './DataTransferPage';

interface SettingsPageProps {
  authToken: string;
  currentUser: AuthUser;
  activeTab: SettingsTabId;
  onChangeTab: (tab: SettingsTabId) => void;
  targetsProps: ComponentProps<typeof TargetManagementPage>;
  dataTransferProps: ComponentProps<typeof DataTransferPage>;
  onBackDashboard: () => void;
  onRefreshCurrentUser: () => void;
  onNotify: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const SETTING_BAR_ITEMS: {
  id: SettingsTabId;
  label: string;
  icon: typeof Users;
}[] = [
  { id: 'users', label: 'Akses User & Role', icon: Users },
  { id: 'targets', label: 'Pengaturan Target', icon: Target },
  { id: 'data-cloud', label: 'Data & Cloud', icon: ArrowLeftRight },
  { id: 'guide', label: 'Panduan & PDF', icon: BookOpen },
];

export function SettingsPage({
  authToken,
  currentUser,
  activeTab,
  onChangeTab,
  targetsProps,
  dataTransferProps,
  onBackDashboard,
  onRefreshCurrentUser,
  onNotify,
}: SettingsPageProps) {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // New user form state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('manajemen');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [creating, setCreating] = useState(false);

  // Reset password modal state
  const [resetTarget, setResetTarget] = useState<AuthUser | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');
  const [showResetPass, setShowResetPass] = useState(false);

  const loadUsers = useCallback(async () => {
    if (!authToken) return;
    setLoadingUsers(true);
    try {
      const res = await fetch('/api/users', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.users)) {
        setUsers(data.users);
      } else {
        onNotify(data.error || 'Gagal memuat daftar user.', 'error');
      }
    } catch {
      onNotify('Tidak dapat terhubung ke server untuk memuat user.', 'error');
    } finally {
      setLoadingUsers(false);
    }
  }, [authToken, onNotify]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || newPassword.length < 6) {
      onNotify(
        'Nama, email valid, dan password minimal 6 karakter wajib diisi.',
        'error'
      );
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim().toLowerCase(),
          role: newRole,
          password: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal mendaftarkan user baru.', 'error');
        return;
      }
      if (data.user) {
        setUsers((prev) => [...prev, data.user]);
      }
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      onNotify(
        `Akun "${data.user?.email}" (${ROLE_POLICIES[newRole].label}) berhasil didaftarkan.`,
        'success'
      );
    } catch {
      onNotify('Gagal mendaftarkan user baru.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateRole = async (user: AuthUser, nextRole: UserRole) => {
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(user.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal mengubah role user.', 'error');
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
      if (user.id === currentUser.id) onRefreshCurrentUser();
      onNotify(
        `Hak akses "${user.name}" diubah menjadi ${ROLE_POLICIES[nextRole].label}.`,
        'success'
      );
    } catch {
      onNotify('Gagal mengubah role user.', 'error');
    }
  };

  const handleToggleActive = async (user: AuthUser) => {
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(user.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ active: !user.active }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal mengubah status aktif user.', 'error');
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
      onNotify(
        `Akun "${user.email}" kini ${data.user.active ? 'Aktif' : 'Dinonaktifkan'}.`,
        'info'
      );
    } catch {
      onNotify('Gagal mengubah status aktif user.', 'error');
    }
  };

  const handleConfirmResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPassValue.length < 6) {
      onNotify('Password baru minimal harus 6 karakter.', 'error');
      return;
    }
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(resetTarget.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ password: resetPassValue }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal mereset password.', 'error');
        return;
      }
      onNotify(
        `Password untuk "${resetTarget.email}" berhasil diperbarui.`,
        'success'
      );
      setResetTarget(null);
      setResetPassValue('');
    } catch {
      onNotify('Gagal mereset password user.', 'error');
    }
  };

  const handleDeleteUser = async (user: AuthUser) => {
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal menghapus user.', 'error');
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      onNotify(`Akun "${user.email}" dihapus.`, 'info');
    } catch {
      onNotify('Gagal menghapus user.', 'error');
    }
  };

  return (
    <div className="space-y-6 no-print">
      {/* Setting Bar Menu Header */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 sm:p-5 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Pengaturan Sistem &amp; Administrasi Aplikasi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kelola akses user, Pengaturan Target &amp; Penjamin, Data &amp; Cloud Sync, serta Panduan &amp; PDF melalui bar menu di bawah ini.
            </p>
          </div>
        </div>

        <nav
          aria-label="Bar Menu Setting"
          className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 px-4 sm:px-5 flex items-center gap-1 sm:gap-2 overflow-x-auto"
        >
          {SETTING_BAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-3 border-b-2 text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-bold bg-white/70 dark:bg-slate-900/60'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </section>

      {activeTab === 'users' && (
        <>
          {/* Role Access Matrix */}
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Matriks Pembatasan Hak Akses Setiap Role
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pembatasan halaman dan aksi diterapkan secara otomatis saat user login dengan email dan password masing-masing.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Role User</th>
                    <th className="px-4 py-2.5 text-left">Halaman yang Dapat Diakses</th>
                    <th className="px-4 py-2.5 text-left">Keterangan Fitur Khusus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {ALL_ROLES.map((roleKey) => {
                    const p = ROLE_POLICIES[roleKey];
                    const pageLabels: Record<string, string> = {
                      dashboard: 'Dashboard',
                      pelunasan: 'Pelunasan',
                      input: 'Input Data',
                      settings:
                        'Setting (Akses User, Pengaturan Target, Data & Cloud, Panduan PDF)',
                    };
                    return (
                      <tr key={roleKey}>
                        <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          {p.label}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200 font-medium">
                          {p.allowedPages.map((pg) => pageLabels[pg] || pg).join(' · ')}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                          {p.description}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Register New User Form */}
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <UserPlus className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Daftarkan User Baru &amp; Buat Password Login
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Daftarkan email masing-masing pegawai dan tetapkan password awal agar mereka dapat login sesuai perannya.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleCreateUser}
              className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
            >
              <div className="lg:col-span-3">
                <label
                  htmlFor="newUserName"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  id="newUserName"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: dr. Siti Aminah"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="newUserEmail"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Email Login <span className="text-rose-500">*</span>
                </label>
                <input
                  id="newUserEmail"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="user@rsudjusufsk.go.id"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="lg:col-span-2">
                <label
                  htmlFor="newUserRole"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Role Akses <span className="text-rose-500">*</span>
                </label>
                <select
                  id="newUserRole"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_POLICIES[r].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label
                  htmlFor="newUserPass"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Password User <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="newUserPass"
                    type={showNewPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 6 karakter"
                    className="w-full pl-3 pr-9 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass((p) => !p)}
                    aria-label="Tampilkan atau sembunyikan password"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-2">
                <button
                  type="submit"
                  disabled={creating}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{creating ? 'Menyimpan...' : 'Tambah User'}</span>
                </button>
              </div>
            </form>

            {/* User List Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Nama &amp; Email</th>
                    <th className="px-4 py-2.5 text-left">Role Akses</th>
                    <th className="px-4 py-2.5 text-center">Status Akun</th>
                    <th className="px-4 py-2.5 text-center">Aksi Pengelolaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {loadingUsers ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Memuat daftar akun user...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Belum ada akun user terdaftar.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const isSelf = u.id === currentUser.id;
                      return (
                        <tr
                          key={u.id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        >
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {u.name}{' '}
                              {isSelf && (
                                <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                                  · Akun Anda
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                              {u.email}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              aria-label={`Role untuk ${u.email}`}
                              value={u.role}
                              onChange={(e) =>
                                handleUpdateRole(u, e.target.value as UserRole)
                              }
                              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              {ALL_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {ROLE_POLICIES[r].label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleToggleActive(u)}
                              className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                                u.active
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                              } disabled:opacity-60`}
                            >
                              {u.active ? 'Aktif' : 'Nonaktif'}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(u);
                                  setResetPassValue('');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>Ubah Password</span>
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950 hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Hapus</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {activeTab === 'targets' && <TargetManagementPage {...targetsProps} />}

      {activeTab === 'data-cloud' && <DataTransferPage {...dataTransferProps} />}

      {activeTab === 'guide' && (
        <FeatureGuidePage
          onBackDashboard={onBackDashboard}
          onNotify={onNotify}
        />
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-end sm:items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div
              onClick={() => setResetTarget(null)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            />
            <span
              className="hidden sm:inline-block sm:align-middle sm:h-screen"
              aria-hidden="true"
            >
              &#8203;
            </span>
            <div className="relative inline-block align-bottom bg-white dark:bg-slate-900 rounded-xl text-left overflow-hidden shadow-2xl sm:my-8 sm:align-middle sm:max-w-md w-full border border-slate-200 dark:border-slate-800">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ubah Password User
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                  {resetTarget.name} ({resetTarget.email})
                </p>
              </div>
              <form
                onSubmit={handleConfirmResetPassword}
                className="p-6 space-y-4"
              >
                <div>
                  <label
                    htmlFor="resetPassInput"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Password Baru (Min. 6 karakter)
                  </label>
                  <div className="relative">
                    <input
                      id="resetPassInput"
                      type={showResetPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={resetPassValue}
                      onChange={(e) => setResetPassValue(e.target.value)}
                      placeholder="Masukkan password baru"
                      className="w-full pl-3.5 pr-10 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPass((p) => !p)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400"
                    >
                      {showResetPass ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setResetTarget(null)}
                    className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Simpan Password Baru
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
