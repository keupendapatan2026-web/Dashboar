import { useState, type FormEvent } from 'react';
import {
  Activity,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';

interface LoginPageProps {
  needsSetup: boolean;
  hasEnvAdmin?: boolean;
  hasUsers?: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  shareError?: string | null;
  onLogin: (email: string, password: string) => Promise<string | null>;
  onBootstrapAdmin: (
    name: string,
    email: string,
    password: string
  ) => Promise<string | null>;
}

export function LoginPage({
  needsSetup,
  hasEnvAdmin = false,
  hasUsers = false,
  isDark,
  onToggleTheme,
  shareError,
  onLogin,
  onBootstrapAdmin,
}: LoginPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (needsSetup) {
      if (!name.trim()) {
        setErrorMsg('Nama lengkap Operator Aplikasi wajib diisi.');
        return;
      }
      if (!email.trim()) {
        setErrorMsg('Email Operator Aplikasi wajib diisi.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password minimal harus 6 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Konfirmasi password tidak cocok.');
        return;
      }
      setSubmitting(true);
      const err = await onBootstrapAdmin(name.trim(), email.trim(), password);
      setSubmitting(false);
      if (err) setErrorMsg(err);
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg('Masukkan email dan password Anda.');
      return;
    }
    setSubmitting(true);
    const err = await onLogin(email.trim(), password);
    setSubmitting(false);
    if (err) setErrorMsg(err);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between px-4 py-8">
      <div className="max-w-md w-full mx-auto flex justify-end">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Ganti Tema Terang atau Gelap"
          className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <div className="max-w-md w-full mx-auto my-auto py-6">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="bg-slate-900 dark:bg-slate-950 px-6 py-6 text-white border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-blue-300 font-semibold">
                  RSUD dr. H. Jusuf SK
                </p>
                <h1 className="text-base sm:text-lg font-bold leading-snug">
                  Monitoring Pendapatan &amp; Klaim BLUD
                </h1>
              </div>
            </div>
            <p className="text-xs text-slate-300 mt-3 leading-relaxed">
              {needsSetup
                ? 'Aktivasi pertama: buat akun Operator Aplikasi utama untuk mengelola pendaftaran email, password, dan hak akses seluruh user.'
                : 'Masuk menggunakan email yang telah didaftarkan dan password yang dibuat oleh Operator Aplikasi.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {shareError && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                {shareError}
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            {needsSetup ? (
              <div className="p-3.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="font-bold">Setup Pertama Operator Aplikasi</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed">
                    Setelah masuk, Anda dapat mendaftarkan akun untuk Manajemen, Kabid Pendapatan, Operator Claim, dan Operator Pendapatan melalui menu Setting.
                  </p>
                </div>
              </div>
            ) : (
              hasEnvAdmin &&
              !hasUsers && (
                <div className="p-3.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="font-bold">Aktivasi via Environment Secret Aktif</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed">
                      Silakan masuk sebagai Operator Aplikasi menggunakan email{' '}
                      <span className="font-mono font-semibold">ADMIN_BOOTSTRAP_EMAIL</span>{' '}
                      (bawaan:{' '}
                      <span className="font-mono font-semibold">
                        operator@rsudjusufsk.go.id
                      </span>
                      ) dan kata sandi <span className="font-mono font-semibold">ADMIN_BOOTSTRAP_PASSCODE</span> dari menu Secrets.
                    </p>
                  </div>
                </div>
              )
            )}

            {needsSetup && (
              <div>
                <label
                  htmlFor="loginNameInput"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nama Lengkap Operator Aplikasi
                </label>
                <input
                  id="loginNameInput"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Operator Aplikasi Keuangan"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="loginEmailInput"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Email Terdaftar
              </label>
              <input
                id="loginEmailInput"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@rsudjusufsk.go.id"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="loginPasswordInput"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="loginPasswordInput"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsSetup ? 'Minimal 6 karakter' : 'Masukkan password'}
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {needsSetup && (
              <div>
                <label
                  htmlFor="loginConfirmPasswordInput"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Konfirmasi Password
                </label>
                <input
                  id="loginConfirmPasswordInput"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white transition-colors whitespace-nowrap"
            >
              {needsSetup ? (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {submitting ? 'Mengaktifkan Akun...' : 'Aktifkan Akun Operator Aplikasi'}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>{submitting ? 'Memeriksa...' : 'Masuk ke Aplikasi'}</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <p className="text-center text-xs text-slate-400 dark:text-slate-500">
        Sistem Monitoring Pendapatan &amp; Rekonsiliasi Klaim BLUD · RSUD dr. H. Jusuf SK
      </p>
    </div>
  );
}
