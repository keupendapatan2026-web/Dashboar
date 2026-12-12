import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Link2, Share2, Trash2, X } from 'lucide-react';
import type { DashboardShareLink } from '../types/claim';

interface ShareDashboardModalProps {
  open: boolean;
  authToken: string;
  onClose: () => void;
  onNotify: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export function ShareDashboardModal({
  open,
  authToken,
  onClose,
  onNotify,
}: ShareDashboardModalProps) {
  const [links, setLinks] = useState<DashboardShareLink[]>([]);
  const [labelDraft, setLabelDraft] = useState('Dashboard Evaluasi Manajemen');
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !authToken) return;
    let cancelled = false;
    setLoading(true);
    fetch('/api/share/list', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data.links)) {
          setLinks(data.links);
        }
      })
      .catch(() => {
        if (!cancelled) onNotify('Gagal memuat daftar link bagikan dashboard.', 'error');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, authToken, onNotify]);

  if (!open) return null;

  const buildShareUrl = (token: string) => {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('share', token);
    return url.toString();
  };

  const copyLink = async (token: string) => {
    const shareUrl = buildShareUrl(token);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedToken(token);
      onNotify('Link dashboard berhasil disalin ke clipboard.', 'success');
      setTimeout(() => setCopiedToken(null), 2500);
    } catch {
      onNotify('Salin tautan secara manual dari kolom link.', 'info');
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/share/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ label: labelDraft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal membuat link dashboard.', 'error');
        return;
      }
      if (data.link) {
        setLinks((prev) => [data.link, ...prev]);
        await copyLink(data.link.token);
      }
    } catch {
      onNotify('Gagal terhubung ke server saat membuat link.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (token: string) => {
    try {
      const res = await fetch(`/api/share/${encodeURIComponent(token)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        onNotify('Gagal mencabut link dashboard.', 'error');
        return;
      }
      setLinks((prev) => prev.filter((l) => l.token !== token));
      onNotify('Link bagikan dashboard berhasil dicabut.', 'info');
    } catch {
      onNotify('Gagal mencabut link dashboard.', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shareModalTitle"
    >
      <div className="flex items-end sm:items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
        />
        <span
          className="hidden sm:inline-block sm:align-middle sm:h-screen"
          aria-hidden="true"
        >
          &#8203;
        </span>

        <div className="relative inline-block align-bottom bg-white dark:bg-slate-900 rounded-xl text-left overflow-hidden shadow-2xl sm:my-8 sm:align-middle sm:max-w-xl w-full border border-slate-200 dark:border-slate-800">
          <div className="bg-slate-900 dark:bg-slate-950 px-6 py-4 flex items-center justify-between text-white border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <Share2 className="w-5 h-5 text-blue-300" />
              <div>
                <h3 id="shareModalTitle" className="text-base font-bold">
                  Share Link Halaman Dashboard
                </h3>
                <p className="text-xs text-slate-300">
                  Penerima link hanya dapat melihat halaman Dashboard (filter, grafik, piutang, dan cetak STS) tanpa akses ubah data atau setting.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <form onSubmit={handleCreate} className="space-y-3">
              <label
                htmlFor="shareLinkLabelInput"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Keterangan Link Bagikan
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="shareLinkLabelInput"
                  type="text"
                  value={labelDraft}
                  onChange={(e) => setLabelDraft(e.target.value)}
                  placeholder="Contoh: Dashboard Rapat Direksi"
                  className="flex-1 px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white whitespace-nowrap shrink-0"
                >
                  <Link2 className="w-4 h-4" />
                  <span>{creating ? 'Membuat...' : 'Buat & Salin Link'}</span>
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Link Dashboard Aktif ({links.length})
              </p>

              {loading ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Memuat daftar link aktif...
                </p>
              ) : links.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-800">
                  Belum ada link bagikan yang dibuat. Klik &ldquo;Buat &amp; Salin Link&rdquo; di atas.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {links.map((item) => {
                    const shareUrl = buildShareUrl(item.token);
                    const isCopied = copiedToken === item.token;
                    return (
                      <div
                        key={item.token}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.label}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {shareUrl}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Dibuat oleh {item.createdByName} · Berlaku s/d{' '}
                            {new Date(item.expiresAt).toLocaleDateString('id-ID')}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyLink(item.token)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Disalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Salin</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevoke(item.token)}
                            title="Cabut link bagikan"
                            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 border border-rose-200 dark:border-rose-900"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
