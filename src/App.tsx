import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  CalendarRange,
  CheckCircle2,
  ClockAlert,
  FileCheck2,
  FileSpreadsheet,
  Filter,
  LogIn,
  Menu,
  Moon,
  PieChart,
  RotateCcw,
  Search,
  Share2,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  Table2,
  Target,
  TrendingUp,
} from 'lucide-react';
import type {
  AuthUser,
  ChartConfigState,
  ClaimRecord,
  DashboardTabId,
  DateBasis,
  JaminanSubpendapatanItem,
  MultiSelectKey,
  MultiSelectState,
  PageId,
  PenjaminTarget,
  SettingsTabId,
  SignatoryItem,
  SortState,
  ToastMessage,
} from './types/claim';
import {
  AUTO_SYNC_PREF_KEY,
  classifyPiutang,
  DEFAULT_GAS_WEB_APP_URL,
  formatCompactRupiah,
  formatRupiah,
  GAS_URL_STORAGE_KEY,
  INITIAL_DATA,
  INITIAL_TARGETS,
  JAMINAN_SUBPENDAPATAN_STORAGE_KEY,
  normalizeClaimRecordFromSheet,
  normalizeDateStr,
  normalizeSignatoryRows,
  PENJAMIN_STORAGE_KEY,
  SHEET_URL_STORAGE_KEY,
  STORAGE_KEY,
  SUB_DATA_STORAGE_KEY,
  TANDA_TANGAN_STORAGE_KEY,
  TARGETS_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from './data/initialData';
import { Sidebar } from './components/Sidebar';
import { MultiSelectDropdown } from './components/MultiSelectDropdown';
import { ChartsSection } from './components/ChartsSection';
import { TransactionTable } from './components/TransactionTable';
import { PiutangTab } from './components/PiutangTab';
import { buildStsGroups, StsDocumentSection } from './components/StsDocumentSection';
import { DetailModal } from './components/DetailModal';
import { InputDataPage } from './components/InputDataPage';
import { LoginPage } from './components/LoginPage';
import { ShareDashboardModal } from './components/ShareDashboardModal';
import { SettingsPage } from './components/SettingsPage';
import {
  canAccessPage,
  getDefaultPageForRole,
  getRolePolicy,
} from './utils/rbac';
import type { ParsedPenjaminImport } from './utils/excelTemplate';

function loadInitialDataset(): ClaimRecord[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((row, idx) =>
          normalizeClaimRecordFromSheet(row as Record<string, unknown>, idx)
        );
      }
    }
  } catch {
    // fallback to default
  }
  return [...INITIAL_DATA];
}

function loadInitialTargets(): PenjaminTarget[] {
  try {
    const saved = localStorage.getItem(TARGETS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback to default
  }
  return [...INITIAL_TARGETS];
}

function loadInitialCustomPenjamins(): string[] {
  try {
    const saved = localStorage.getItem(PENJAMIN_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x || '').trim()).filter(Boolean);
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function loadInitialCustomSubData(): string[] {
  try {
    const saved = localStorage.getItem(SUB_DATA_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x || '').trim()).filter(Boolean);
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function loadInitialJaminanSubpendapatan(): JaminanSubpendapatanItem[] {
  try {
    const saved = localStorage.getItem(JAMINAN_SUBPENDAPATAN_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (x): x is JaminanSubpendapatanItem =>
            Boolean(x && typeof x === 'object' && (x.penjamin || x.subKategori))
        );
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function loadInitialTandaTangan(): SignatoryItem[] {
  try {
    const saved = localStorage.getItem(TANDA_TANGAN_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (x): x is SignatoryItem =>
            Boolean(x && typeof x === 'object' && x.nama)
        );
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function dedupeCaseInsensitive(values: string[]): string[] {
  const seen = new Map<string, string>();
  values.forEach((raw) => {
    const clean = String(raw || '').trim();
    if (!clean || clean === '-') return;
    const key = clean.toUpperCase();
    if (!seen.has(key)) {
      seen.set(key, clean);
    }
  });
  return [...seen.values()];
}

function getRowFieldCI(row: Record<string, unknown>, candidates: string[]): string {
  for (const key of candidates) {
    const val = row[key];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  const lowerMap = new Map<string, unknown>();
  Object.entries(row).forEach(([k, v]) => {
    lowerMap.set(k.trim().toLowerCase(), v);
  });
  for (const key of candidates) {
    const val = lowerMap.get(key.trim().toLowerCase());
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
}

function loadInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved) return saved === 'dark';
    return (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    );
  } catch {
    return false;
  }
}

export default function App() {
  const [rawData, setRawData] = useState<ClaimRecord[]>(loadInitialDataset);
  const [targets, setTargets] = useState<PenjaminTarget[]>(loadInitialTargets);
  const [customPenjamins, setCustomPenjamins] = useState<string[]>(loadInitialCustomPenjamins);
  const [customSubData, setCustomSubData] = useState<string[]>(loadInitialCustomSubData);
  const [jaminanSubpendapatan, setJaminanSubpendapatan] = useState<JaminanSubpendapatanItem[]>(
    loadInitialJaminanSubpendapatan
  );
  const [tandaTanganList, setTandaTanganList] = useState<SignatoryItem[]>(
    loadInitialTandaTangan
  );
  const [manualEntries, setManualEntries] = useState<ClaimRecord[]>([]);
  const [isDark, setIsDark] = useState<boolean>(loadInitialTheme);

  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>('users');
  const [activeTab, setActiveTab] = useState<DashboardTabId>('transaksi');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [multiSelect, setMultiSelect] = useState<MultiSelectState>({
    perusahaan: new Set(),
    subData: new Set(),
    pelayanan: new Set(),
    status: new Set(),
    bank: new Set(),
    sts: new Set(),
  });
  const [dateBasis, setDateBasis] = useState<DateBasis>('ADMISSION_DATE');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');

  // Table & Chart states
  const [sortState, setSortState] = useState<SortState>({
    column: 'NO',
    direction: 'asc',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(30);
  const [chartConfig, setChartConfig] = useState<ChartConfigState>({
    category: 'jaminan',
    timeGrain: 'summary',
    dateBasis: 'ADMISSION_DATE',
    globalGrain: 'month',
    globalDateBasis: 'ADMISSION_DATE',
  });
  const [selectedStsDoc, setSelectedStsDoc] = useState('101');

  // Modal & Edit state
  const [activeModalRow, setActiveModalRow] = useState<ClaimRecord | null>(null);
  const [editingIndex, setEditingIndex] = useState(-1);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef(0);

  // Google Sheets Sync state
  const [gasUrl, setGasUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(GAS_URL_STORAGE_KEY) || DEFAULT_GAS_WEB_APP_URL;
    } catch {
      return DEFAULT_GAS_WEB_APP_URL;
    }
  });
  const [sheetUrl, setSheetUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(SHEET_URL_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(() => {
    try {
      const pref = localStorage.getItem(AUTO_SYNC_PREF_KEY);
      return pref !== null ? pref === 'true' : true;
    } catch {
      return true;
    }
  });
  const [syncStatusText, setSyncStatusText] = useState('Menunggu pemeriksaan...');
  const [syncStateType, setSyncStateType] = useState<'connected' | 'syncing' | 'local'>(
    'local'
  );
  const knownServerVersionRef = useRef<string | null>(null);
  const isSyncingRef = useRef(false);
  const pushDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auth & Share Link states (token kept strictly in React state memory)
  const [authLoading, setAuthLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [hasEnvAdmin, setHasEnvAdmin] = useState(false);
  const [hasUsers, setHasUsers] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [sharedViewInfo, setSharedViewInfo] = useState<{
    token: string;
    label: string;
    createdByName: string;
  } | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);

  const notify = useCallback(
    (message: string, type: ToastMessage['type'] = 'info') => {
      const id = ++toastIdRef.current;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3500);
    },
    []
  );

  const safeParseJson = useCallback(async (res: Response) => {
    try {
      const text = await res.text();
      if (!text) return null;
      return JSON.parse(text) as Record<string, unknown>;
    } catch {
      return null;
    }
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const statusRes = await fetch('/api/auth/status', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const statusJson = await safeParseJson(statusRes);
      if (statusRes.ok && statusJson && typeof statusJson.needsSetup === 'boolean') {
        setNeedsSetup(statusJson.needsSetup);
        setHasEnvAdmin(Boolean(statusJson.hasEnvAdmin));
        setHasUsers(Boolean(statusJson.hasUsers));
        return true;
      }
    } catch {
      // ignore and return false
    }
    return false;
  }, [safeParseJson]);

  // Check first-run status and ?share= dashboard token on mount
  useEffect(() => {
    let cancelled = false;
    async function initAuthAndShare() {
      try {
        const params = new URLSearchParams(window.location.search);
        const shareToken = params.get('share')?.trim();
        if (shareToken) {
          try {
            const shareRes = await fetch(
              `/api/share/verify?token=${encodeURIComponent(shareToken)}`,
              { credentials: 'same-origin', cache: 'no-store' }
            );
            const shareJson = await safeParseJson(shareRes);
            if (!cancelled) {
              if (shareRes.ok && shareJson?.valid) {
                setSharedViewInfo({
                  token: shareToken,
                  label: String(shareJson.label || 'Dashboard Bagikan'),
                  createdByName: String(shareJson.createdByName || 'Manajemen'),
                });
                setActivePage('dashboard');
              } else {
                setShareError(
                  String(
                    shareJson?.error ||
                      'Tautan bagikan dashboard tidak valid atau kedaluwarsa.'
                  )
                );
              }
            }
          } catch {
            if (!cancelled) {
              setShareError('Gagal memverifikasi tautan bagikan dashboard.');
            }
          }
        }

        const ok = await refreshAuthStatus();
        if (!ok && !cancelled) {
          await new Promise((r) => setTimeout(r, 1200));
          if (!cancelled) {
            await refreshAuthStatus();
          }
        }
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }
    initAuthAndShare();
    return () => {
      cancelled = true;
    };
  }, [refreshAuthStatus, safeParseJson]);

  const handleLogin = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await safeParseJson(res);
        if (!res.ok || !data) {
          await refreshAuthStatus();
          return (
            (data && typeof data.error === 'string' && data.error) ||
            (res.ok
              ? 'Respons server tidak valid saat login. Silakan muat ulang halaman.'
              : `Gagal login (HTTP ${res.status}). Silakan coba lagi.`)
          );
        }
        const loggedUser = data.user as AuthUser;
        setAuthToken(String(data.token));
        setCurrentUser(loggedUser);
        setNeedsSetup(false);
        setHasUsers(true);
        setSharedViewInfo(null);
        setShareError(null);
        setEditingIndex(-1);
        setActivePage(getDefaultPageForRole(loggedUser.role));
        if (window.location.search.includes('share=')) {
          window.history.replaceState({}, '', window.location.pathname);
        }
        notify(`Selamat datang, ${loggedUser.name}.`, 'success');
        return null;
      } catch {
        return 'Gagal terhubung ke server autentikasi. Pastikan koneksi stabil lalu coba lagi.';
      }
    },
    [notify, refreshAuthStatus, safeParseJson]
  );

  const handleBootstrapAdmin = useCallback(
    async (name: string, email: string, password: string): Promise<string | null> => {
      try {
        const res = await fetch('/api/auth/bootstrap', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await safeParseJson(res);
        if (!res.ok || !data) {
          await refreshAuthStatus();
          return (
            (data && typeof data.error === 'string' && data.error) ||
            `Server merespons status HTTP ${res.status} saat aktivasi. Silakan muat ulang halaman dan coba lagi.`
          );
        }
        const loggedUser = data.user as AuthUser;
        setAuthToken(String(data.token));
        setCurrentUser(loggedUser);
        setNeedsSetup(false);
        setHasUsers(true);
        setSharedViewInfo(null);
        setShareError(null);
        setEditingIndex(-1);
        setActivePage(getDefaultPageForRole(loggedUser.role));
        notify(`Akun Operator Aplikasi (${loggedUser.name}) berhasil diaktifkan.`, 'success');
        return null;
      } catch {
        setTimeout(() => {
          refreshAuthStatus();
        }, 1000);
        return 'Koneksi ke server terputus saat aktivasi (server mungkin sedang restart). Tunggu beberapa detik lalu coba lagi.';
      }
    },
    [notify, refreshAuthStatus, safeParseJson]
  );

  const handleLogout = useCallback(() => {
    setAuthToken(null);
    setCurrentUser(null);
    setActiveModalRow(null);
    setEditingIndex(-1);
    setShareModalOpen(false);
    setActivePage('dashboard');
    notify('Anda telah keluar dari aplikasi.', 'info');
  }, [notify]);

  const refreshCurrentUser = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setCurrentUser(data.user as AuthUser);
      }
    } catch {
      // ignore refresh error
    }
  }, [authToken]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const html = document.documentElement;
    if (isDark) {
      html.classList.add('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      html.classList.remove('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [isDark]);

  // Persist rawData & targets
  const persistData = useCallback((nextData: ClaimRecord[]) => {
    setRawData(nextData);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const persistTargets = useCallback((nextTargets: PenjaminTarget[]) => {
    setTargets(nextTargets);
    try {
      localStorage.setItem(TARGETS_STORAGE_KEY, JSON.stringify(nextTargets));
    } catch {
      // ignore
    }
  }, []);

  const persistCustomPenjamins = useCallback((nextList: string[]) => {
    const deduped = dedupeCaseInsensitive(nextList);
    setCustomPenjamins(deduped);
    try {
      localStorage.setItem(PENJAMIN_STORAGE_KEY, JSON.stringify(deduped));
    } catch {
      // ignore
    }
  }, []);

  const persistCustomSubData = useCallback((nextList: string[]) => {
    const deduped = dedupeCaseInsensitive(nextList);
    setCustomSubData(deduped);
    try {
      localStorage.setItem(SUB_DATA_STORAGE_KEY, JSON.stringify(deduped));
    } catch {
      // ignore
    }
  }, []);

  const mergeIncomingMasterOptions = useCallback(
    (incomingPenjamins: string[], incomingSubData: string[]) => {
      if (incomingPenjamins.length > 0) {
        setCustomPenjamins((prev) => {
          const next = dedupeCaseInsensitive([...prev, ...incomingPenjamins]);
          try {
            localStorage.setItem(PENJAMIN_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      }
      if (incomingSubData.length > 0) {
        setCustomSubData((prev) => {
          const next = dedupeCaseInsensitive([...prev, ...incomingSubData]);
          try {
            localStorage.setItem(SUB_DATA_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      }
    },
    []
  );

  const persistJaminanSubpendapatan = useCallback(
    (items: JaminanSubpendapatanItem[]) => {
      const seen = new Set<string>();
      const cleaned: JaminanSubpendapatanItem[] = [];
      items.forEach((item) => {
        const penjamin = String(item.penjamin || '').trim();
        const subKategori = String(item.subKategori || '').trim();
        if (!penjamin && !subKategori) return;
        const key = `${penjamin.toUpperCase()}||${subKategori.toUpperCase()}`;
        if (seen.has(key)) return;
        seen.add(key);
        cleaned.push({
          penjamin,
          subKategori,
          ...(item.jenisPelayanan ? { jenisPelayanan: String(item.jenisPelayanan).trim().toUpperCase() } : {}),
          ...(item.namaBank ? { namaBank: String(item.namaBank).trim().toUpperCase() } : {}),
        });
      });
      setJaminanSubpendapatan(cleaned);
      try {
        localStorage.setItem(
          JAMINAN_SUBPENDAPATAN_STORAGE_KEY,
          JSON.stringify(cleaned)
        );
      } catch {
        // ignore
      }
    },
    []
  );

  const syncJaminanSubpendapatanRows = useCallback(
    (rows: Record<string, unknown>[]): number => {
      const incomingPenjamins: string[] = [];
      const incomingSubData: string[] = [];
      const parsedItems: JaminanSubpendapatanItem[] = [];

      rows.forEach((row) => {
        if (!row || typeof row !== 'object') return;
        const penjaminVal = getRowFieldCI(row, [
          'PENJAMIN',
          'penjamin',
          'JAMINAN',
          'jaminan',
          'PERUSAHAAN',
          'perusahaan',
          'NAMA PENJAMIN',
          'NAMA_PENJAMIN',
        ]);
        const subKatVal = getRowFieldCI(row, [
          'SUB KATAGORI',
          'SUB KATEGORI',
          'SUB PENDAPATAN',
          'SUB_PENDAPATAN',
          'SUB_KATEGORI',
          'SUB_KATAGORI',
          'KATEGORI PENDAPATAN',
          'SUB DATA',
          'SUBDATA',
        ]);
        const jenisPelayanan = getRowFieldCI(row, [
          'JENIS PELAYANAN',
          'JENIS_PELAYANAN',
          'LAYANAN',
        ]).toUpperCase();
        const namaBank = getRowFieldCI(row, [
          'NAMA BANK',
          'NAMA_BANK',
          'BANK',
        ]).toUpperCase();

        const cleanPenjamin = penjaminVal && penjaminVal !== '-' ? penjaminVal : '';
        const cleanSubKat = subKatVal && subKatVal !== '-' ? subKatVal : '';

        if (cleanPenjamin) incomingPenjamins.push(cleanPenjamin);
        if (cleanSubKat) incomingSubData.push(cleanSubKat);

        if (cleanPenjamin || cleanSubKat) {
          parsedItems.push({
            penjamin: cleanPenjamin,
            subKategori: cleanSubKat,
            ...(jenisPelayanan && jenisPelayanan !== '-' ? { jenisPelayanan } : {}),
            ...(namaBank && namaBank !== '-' ? { namaBank } : {}),
          });
        }
      });

      if (parsedItems.length > 0) {
        persistJaminanSubpendapatan(parsedItems);
      }
      mergeIncomingMasterOptions(incomingPenjamins, incomingSubData);
      return parsedItems.length;
    },
    [mergeIncomingMasterOptions, persistJaminanSubpendapatan]
  );

  const persistSheetUrl = useCallback((nextUrl: string) => {
    const clean = nextUrl.trim();
    setSheetUrl(clean);
    try {
      if (clean) localStorage.setItem(SHEET_URL_STORAGE_KEY, clean);
      else localStorage.removeItem(SHEET_URL_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const extractSpreadsheetUrlFromGas = useCallback(
    (result: Record<string, unknown> | null | undefined): string => {
      if (!result) return '';
      const directUrl =
        typeof result.spreadsheetUrl === 'string'
          ? result.spreadsheetUrl
          : typeof result.sheetUrl === 'string'
          ? result.sheetUrl
          : typeof result.spreadsheetId === 'string' && result.spreadsheetId.trim()
          ? `https://docs.google.com/spreadsheets/d/${result.spreadsheetId.trim()}/edit`
          : '';
      if (directUrl && /^https?:\/\//i.test(directUrl)) {
        persistSheetUrl(directUrl);
        return directUrl;
      }
      return '';
    },
    [persistSheetUrl]
  );

  const pullJaminanViaGviz = useCallback(
    async (targetSheetUrl: string): Promise<number> => {
      const idMatch = targetSheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      if (!idMatch) return -1;
      const spreadsheetId = idMatch[1];
      try {
        const gvizUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:json&headers=1&sheet=${encodeURIComponent(
          'JAMINAN_SUBPENDAPATAN'
        )}&t=${Date.now()}`;
        const resp = await fetch(gvizUrl);
        if (!resp.ok) return -1;
        const text = await resp.text();
        const jsonMatch = text.match(
          /google\.visualization\.Query\.setResponse\(([\s\S]*)\);?/
        );
        if (!jsonMatch) return -1;
        const parsed = JSON.parse(jsonMatch[1]) as {
          status?: string;
          table?: {
            cols?: Array<{ label?: string }>;
            rows?: Array<{ c?: Array<{ v?: unknown; f?: string } | null> }>;
          };
        };
        if (parsed.status === 'error' || !parsed.table?.rows) return -1;
        const cols = parsed.table.cols || [];
        const rawRows = parsed.table.rows;
        const hasColLabels = cols.some((c) => Boolean(String(c.label || '').trim()));
        const headers = hasColLabels
          ? cols.map((c) => String(c.label || '').trim())
          : (rawRows[0]?.c || []).map((cell) => String(cell?.f ?? cell?.v ?? '').trim());
        const dataRows = hasColLabels ? rawRows : rawRows.slice(1);
        const objects: Record<string, unknown>[] = dataRows.map((r) => {
          const obj: Record<string, unknown> = {};
          (r.c || []).forEach((cell, idx) => {
            const header = headers[idx];
            if (header) {
              obj[header] = cell?.f ?? cell?.v ?? '';
            }
          });
          return obj;
        });
        return syncJaminanSubpendapatanRows(objects);
      } catch {
        return -1;
      }
    },
    [syncJaminanSubpendapatanRows]
  );

  const persistTandaTangan = useCallback((items: SignatoryItem[]) => {
    setTandaTanganList(items);
    try {
      localStorage.setItem(TANDA_TANGAN_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, []);

  const syncTandaTanganRows = useCallback(
    (rows: Record<string, unknown>[]): number => {
      const parsed = normalizeSignatoryRows(rows);
      if (parsed.length > 0) {
        persistTandaTangan(parsed);
      }
      return parsed.length;
    },
    [persistTandaTangan]
  );

  const pullTandaTanganViaGviz = useCallback(
    async (targetSheetUrl: string): Promise<number> => {
      const idMatch = targetSheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      if (!idMatch) return -1;
      const spreadsheetId = idMatch[1];
      const sheetCandidates = ['TANDA TANGAN', 'TANDA_TANGAN', 'Tanda Tangan'];

      for (const tabName of sheetCandidates) {
        try {
          const gvizUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:json&headers=1&sheet=${encodeURIComponent(
            tabName
          )}&t=${Date.now()}`;
          const resp = await fetch(gvizUrl);
          if (!resp.ok) continue;
          const text = await resp.text();
          const jsonMatch = text.match(
            /google\.visualization\.Query\.setResponse\(([\s\S]*)\);?/
          );
          if (!jsonMatch) continue;
          const parsed = JSON.parse(jsonMatch[1]) as {
            status?: string;
            table?: {
              cols?: Array<{ label?: string }>;
              rows?: Array<{ c?: Array<{ v?: unknown; f?: string } | null> }>;
            };
          };
          if (parsed.status === 'error' || !parsed.table?.rows) continue;
          const cols = parsed.table.cols || [];
          const rawRows = parsed.table.rows;
          if (rawRows.length === 0) continue;

          const nonEmptyColLabels = cols.filter((c) => Boolean(String(c.label || '').trim()));
          const colLabelsMatchHeader = nonEmptyColLabels.some((c) =>
            /^(no\.?|nama(\s+pejabat|\s+penanda\s*tangan|\s+lengkap)?|pejabat|jabatan(\s*[12])?|tugas(\s+tambahan|\s+pokok)?|nip|no\.?\s*nip|label|pilihan|pilih\s+penanda\s*tangan)$/i.test(
              String(c.label || '').trim()
            )
          );
          const hasColLabels = nonEmptyColLabels.length >= 2 && colLabelsMatchHeader;

          const firstRowVals = (rawRows[0]?.c || []).map((cell) =>
            String(cell?.f ?? cell?.v ?? '').trim()
          );
          const firstRowLooksHeader = firstRowVals.some((v) =>
            /^(no\.?|nama(\s+pejabat|\s+penanda\s*tangan|\s+lengkap)?|pejabat|jabatan(\s*[12])?|tugas(\s+tambahan|\s+pokok)?|sub\s*jabatan|nip|no\.?\s*nip|label|pilihan|pilih\s+penanda\s*tangan)$/i.test(
              v
            )
          );

          let headers: string[];
          let dataRows: Array<{ c?: Array<{ v?: unknown; f?: string } | null> }>;
          if (hasColLabels) {
            headers = cols.map((c, i) => String(c.label || '').trim() || `COL_${i}`);
            dataRows = rawRows;
          } else if (firstRowLooksHeader) {
            headers = firstRowVals.map((v, i) => v || `COL_${i}`);
            dataRows = rawRows.slice(1);
          } else {
            const maxCols = Math.max(cols.length, firstRowVals.length);
            headers = Array.from({ length: maxCols }, (_, i) => `COL_${i}`);
            dataRows = rawRows;
          }

          const objects: Record<string, unknown>[] = dataRows.map((r) => {
            const obj: Record<string, unknown> = {};
            (r.c || []).forEach((cell, idx) => {
              const header = headers[idx] || `COL_${idx}`;
              obj[header] = cell?.f ?? cell?.v ?? '';
            });
            return obj;
          });
          const count = syncTandaTanganRows(objects);
          if (count > 0) return count;
        } catch {
          // try next tab candidate
        }
      }
      return -1;
    },
    [syncTandaTanganRows]
  );

  // GAS Sync helpers
  const pushDataToGas = useCallback(
    async (
      silent: boolean,
      dataToPush: ClaimRecord[],
      targetsToPush: PenjaminTarget[],
      targetUrl: string
    ) => {
      if (!targetUrl) {
        if (!silent) notify('URL Google Apps Script belum tersedia.', 'error');
        return;
      }
      isSyncingRef.current = true;
      setSyncStateType('syncing');
      setSyncStatusText('Menyimpan perubahan ke Sheets...');

      try {
        const resp = await fetch(targetUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'syncAll',
            data: dataToPush,
            targets: targetsToPush,
          }),
        });
        const result = await resp.json();
        extractSpreadsheetUrlFromGas(result);
        if (result && result.lastUpdated) {
          knownServerVersionRef.current = result.lastUpdated;
        }
        const nowTime = new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setSyncStateType('connected');
        setSyncStatusText(`Tersimpan ke Sheets pukul ${nowTime}`);
        if (!silent) {
          notify('Seluruh data & target berhasil disimpan ke Google Sheets!', 'success');
        }
      } catch {
        setSyncStateType('local');
        setSyncStatusText('Mode lokal (CORS / tidak dapat menjangkau Apps Script)');
        if (!silent) {
          notify('Gagal mengirim data ke Google Sheets.', 'error');
        }
      } finally {
        isSyncingRef.current = false;
      }
    },
    [notify]
  );

  const scheduleAutoPush = useCallback(
    (nextData: ClaimRecord[], nextTargets: PenjaminTarget[]) => {
      if (!autoSyncEnabled || !gasUrl) return;
      if (pushDebounceRef.current) clearTimeout(pushDebounceRef.current);
      pushDebounceRef.current = setTimeout(() => {
        pushDataToGas(true, nextData, nextTargets, gasUrl);
      }, 800);
    },
    [autoSyncEnabled, gasUrl, pushDataToGas]
  );

  const pullDataFromGas = useCallback(
    async (silent: boolean, targetUrl = gasUrl) => {
      if (isSyncingRef.current) return;
      if (!targetUrl) {
        setSyncStateType('local');
        setSyncStatusText('Belum terhubung ke Google Sheets (Mode Offline)');
        if (!silent) {
          notify('Masukkan URL Web App Google Apps Script untuk sinkronisasi.', 'info');
        }
        return;
      }
      isSyncingRef.current = true;
      if (!silent) {
        setSyncStateType('syncing');
        setSyncStatusText('Mengambil data terbaru...');
      }

      try {
        const response = await fetch(`${targetUrl}?action=getAll&t=${Date.now()}`);
        const result = await response.json();
        if (result && result.status === 'success') {
          const resolvedSheetUrl = extractSpreadsheetUrlFromGas(result) || sheetUrl;
          knownServerVersionRef.current = result.lastUpdated || String(Date.now());
          let count = rawData.length;
          if (Array.isArray(result.data) && result.data.length > 0) {
            const normalizedRows = result.data.map((row: Record<string, unknown>, idx: number) =>
              normalizeClaimRecordFromSheet(row, idx)
            );
            persistData(normalizedRows);
            count = normalizedRows.length;
          }
          if (Array.isArray(result.targets)) {
            persistTargets(result.targets);
          }
          const rawJaminanSub =
            result.jaminanSubpendapatan ||
            result.JAMINAN_SUBPENDAPATAN ||
            result.jaminan_subpendapatan ||
            result.masterJaminan ||
            result.subPendapatan;
          if (Array.isArray(rawJaminanSub)) {
            syncJaminanSubpendapatanRows(rawJaminanSub as Record<string, unknown>[]);
          } else if (resolvedSheetUrl) {
            await pullJaminanViaGviz(resolvedSheetUrl);
          }

          const rawTandaTangan =
            result.tandaTangan ||
            result.TANDA_TANGAN ||
            result['TANDA TANGAN'] ||
            result.tanda_tangan ||
            result.signatories ||
            result.penandaTangan;
          if (Array.isArray(rawTandaTangan)) {
            syncTandaTanganRows(rawTandaTangan as Record<string, unknown>[]);
          } else if (resolvedSheetUrl) {
            await pullTandaTanganViaGviz(resolvedSheetUrl);
          }
          const nowTime = new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          setSyncStateType('connected');
          setSyncStatusText(`Tersinkron pukul ${nowTime} (${count} transaksi)`);
          if (!silent) {
            notify(`Data otomatis diperbarui dari Google Sheets (${count} transaksi).`, 'success');
          }
        }
      } catch {
        setSyncStateType('local');
        setSyncStatusText('Mode Lokal Browser (Menunggu koneksi Sheets)');
        if (!silent) {
          notify('Gagal mengambil data dari Google Sheets.', 'error');
        }
      } finally {
        isSyncingRef.current = false;
      }
    },
    [
      extractSpreadsheetUrlFromGas,
      gasUrl,
      notify,
      persistData,
      persistTargets,
      pullJaminanViaGviz,
      pullTandaTanganViaGviz,
      rawData.length,
      sheetUrl,
      syncJaminanSubpendapatanRows,
      syncTandaTanganRows,
    ]
  );

  // Initial pull & 5s polling loop
  useEffect(() => {
    if (autoSyncEnabled && gasUrl) {
      pullDataFromGas(true, gasUrl);
    } else {
      setSyncStateType('local');
      setSyncStatusText('Mode Lokal Browser');
      if (sheetUrl) {
        pullJaminanViaGviz(sheetUrl);
        pullTandaTanganViaGviz(sheetUrl);
      }
    }

    const timer = setInterval(async () => {
      if (!autoSyncEnabled || isSyncingRef.current || document.hidden || !gasUrl) return;
      try {
        const resp = await fetch(`${gasUrl}?action=checkVersion&t=${Date.now()}`);
        const versionRes = await resp.json();
        if (versionRes && versionRes.status === 'success' && versionRes.lastUpdated) {
          if (
            knownServerVersionRef.current !== null &&
            versionRes.lastUpdated !== knownServerVersionRef.current
          ) {
            await pullDataFromGas(false, gasUrl);
          } else if (knownServerVersionRef.current === null) {
            knownServerVersionRef.current = versionRes.lastUpdated;
            const nowTime = new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            setSyncStateType('connected');
            setSyncStatusText(`Aktif memantau perubahan (${nowTime})`);
          }
        }
      } catch {
        // silent poll failure
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [autoSyncEnabled, gasUrl]);

  const handleSyncJaminanDropdown = useCallback(
    async (overrideSheetUrl?: string) => {
      let targetSheet = (overrideSheetUrl ?? sheetUrl).trim();
      if (overrideSheetUrl !== undefined) {
        persistSheetUrl(targetSheet);
      }

      let syncedCount = 0;

      if (gasUrl) {
        try {
          const response = await fetch(`${gasUrl}?action=getAll&t=${Date.now()}`);
          const result = await response.json();
          if (result && result.status === 'success') {
            const discoveredUrl = extractSpreadsheetUrlFromGas(result);
            if (!targetSheet && discoveredUrl) {
              targetSheet = discoveredUrl;
            }
            const rawJaminanSub =
              result.jaminanSubpendapatan ||
              result.JAMINAN_SUBPENDAPATAN ||
              result.jaminan_subpendapatan ||
              result.masterJaminan ||
              result.subPendapatan;
            if (Array.isArray(rawJaminanSub)) {
              syncedCount = syncJaminanSubpendapatanRows(
                rawJaminanSub as Record<string, unknown>[]
              );
            }
          }
        } catch {
          // fallback to gviz below
        }
      }

      if (syncedCount === 0 && targetSheet) {
        const gvizCount = await pullJaminanViaGviz(targetSheet);
        if (gvizCount > 0) syncedCount = gvizCount;
      }

      if (syncedCount > 0) {
        notify(
          `Dropdown berhasil disinkronkan dari sheet JAMINAN_SUBPENDAPATAN (${syncedCount} data).`,
          'success'
        );
      } else if (!targetSheet && !gasUrl) {
        notify(
          'Masukkan tautan Google Sheet atau URL Apps Script untuk menyinkronkan sheet JAMINAN_SUBPENDAPATAN.',
          'info'
        );
      } else {
        notify(
          'Belum menemukan data pada sheet JAMINAN_SUBPENDAPATAN. Pastikan nama tab persis JAMINAN_SUBPENDAPATAN dan kode Apps Script atau izin akses Google Sheet sudah sesuai.',
          'error'
        );
      }
    },
    [
      extractSpreadsheetUrlFromGas,
      gasUrl,
      notify,
      persistSheetUrl,
      pullJaminanViaGviz,
      sheetUrl,
      syncJaminanSubpendapatanRows,
    ]
  );

  const handleSyncTandaTangan = useCallback(
    async (overrideSheetUrl?: string) => {
      let targetSheet = (overrideSheetUrl ?? sheetUrl).trim();
      if (overrideSheetUrl !== undefined) {
        persistSheetUrl(targetSheet);
      }

      let syncedCount = 0;

      if (gasUrl) {
        try {
          const response = await fetch(`${gasUrl}?action=getAll&t=${Date.now()}`);
          const result = await response.json();
          if (result && result.status === 'success') {
            const discoveredUrl = extractSpreadsheetUrlFromGas(result);
            if (!targetSheet && discoveredUrl) {
              targetSheet = discoveredUrl;
            }
            const rawTandaTangan =
              result.tandaTangan ||
              result.TANDA_TANGAN ||
              result['TANDA TANGAN'] ||
              result.tanda_tangan ||
              result.signatories ||
              result.penandaTangan;
            if (Array.isArray(rawTandaTangan)) {
              syncedCount = syncTandaTanganRows(
                rawTandaTangan as Record<string, unknown>[]
              );
            }
          }
        } catch {
          // fallback to gviz below
        }
      }

      if (syncedCount === 0 && targetSheet) {
        const gvizCount = await pullTandaTanganViaGviz(targetSheet);
        if (gvizCount > 0) syncedCount = gvizCount;
      }

      if (syncedCount > 0) {
        notify(
          `Pilihan penanda tangan berhasil disinkronkan dari sheet "TANDA TANGAN" (${syncedCount} pejabat).`,
          'success'
        );
      } else if (!targetSheet) {
        notify(
          'Masukkan tautan Google Sheet Anda (berisi tab "TANDA TANGAN") atau unggah file Excel untuk memuat daftar penanda tangan.',
          'info'
        );
      } else {
        notify(
          'Belum menemukan data pada tab "TANDA TANGAN". Pastikan nama tab persis TANDA TANGAN, izin Google Sheet "Anyone with the link can view", atau perbarui kode Apps Script.',
          'error'
        );
      }
    },
    [
      extractSpreadsheetUrlFromGas,
      gasUrl,
      notify,
      persistSheetUrl,
      pullTandaTanganViaGviz,
      sheetUrl,
      syncTandaTanganRows,
    ]
  );

  // Unique option lists
  const uniqueOptions = useMemo(() => {
    const getUnique = (key: keyof ClaimRecord, numericSort = false) => {
      const vals = dedupeCaseInsensitive(
        rawData.map((item) => String(item[key] ?? '').trim())
      );
      return vals.sort((a, b) =>
        numericSort ? Number(a) - Number(b) : a.localeCompare(b)
      );
    };
    const mergedPerusahaan = dedupeCaseInsensitive([
      ...rawData.map((item) => String(item.perusahaan ?? '').trim()),
      ...targets.map((t) => String(t.penjamin ?? '').trim()),
      ...customPenjamins,
    ]).sort((a, b) => a.localeCompare(b));

    const mergedSubData = dedupeCaseInsensitive([
      ...rawData.map((item) => String(item['SUB DATA'] ?? '').trim()),
      ...customSubData,
    ]).sort((a, b) => a.localeCompare(b));

    return {
      perusahaan: mergedPerusahaan,
      pelayanan: getUnique('Jenis pelayanan'),
      status: getUnique('KET'),
      bank: getUnique('NAMA BANK'),
      sts: getUnique('no sts', true),
      subData: mergedSubData,
    };
  }, [rawData, targets, customPenjamins, customSubData]);

  // Filtered & sorted data
  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const selectedPerusahaanUpper = new Set(
      [...multiSelect.perusahaan].map((v) => v.trim().toUpperCase())
    );
    const selectedSubDataUpper = new Set(
      [...multiSelect.subData].map((v) => v.trim().toUpperCase())
    );
    const list = rawData.filter((row) => {
      const matchSearch =
        !q ||
        String(row.NAMA || '').toLowerCase().includes(q) ||
        String(row.MRN || '').toLowerCase().includes(q) ||
        String(row['no invoice'] || '').toLowerCase().includes(q) ||
        String(row['SUB DATA'] || '').toLowerCase().includes(q);

      const matchPerusahaan =
        selectedPerusahaanUpper.size === 0 ||
        selectedPerusahaanUpper.has(String(row.perusahaan || '').trim().toUpperCase());
      const matchSubData =
        selectedSubDataUpper.size === 0 ||
        selectedSubDataUpper.has(String(row['SUB DATA'] || '').trim().toUpperCase());
      const matchPelayanan =
        multiSelect.pelayanan.size === 0 ||
        multiSelect.pelayanan.has(String(row['Jenis pelayanan'] || '').trim());
      const matchStatus =
        multiSelect.status.size === 0 ||
        multiSelect.status.has(String(row.KET || '').trim());
      const matchBank =
        multiSelect.bank.size === 0 ||
        multiSelect.bank.has(String(row['NAMA BANK'] || '').trim());
      const matchSts =
        multiSelect.sts.size === 0 ||
        multiSelect.sts.has(String(row['no sts'] || '').trim());

      let matchDate = true;
      if (dateStart || dateEnd) {
        const rowDate = normalizeDateStr(row[dateBasis]);
        if (!rowDate) matchDate = false;
        else {
          if (dateStart && rowDate < dateStart) matchDate = false;
          if (dateEnd && rowDate > dateEnd) matchDate = false;
        }
      }

      return (
        matchSearch &&
        matchPerusahaan &&
        matchSubData &&
        matchPelayanan &&
        matchStatus &&
        matchBank &&
        matchSts &&
        matchDate
      );
    });

    const numericCols: (keyof ClaimRecord)[] = [
      'NO',
      'JASA RSU',
      'JASA PELAYANAN',
      'RFS',
      'GIZI',
      'DMK',
      'TOTAL',
      'Total Pembayaran',
      'Selisih',
      'no invoice',
      'no sts',
    ];

    return [...list].sort((a, b) => {
      const col = sortState.column;
      let valA: string | number = a[col];
      let valB: string | number = b[col];
      if (numericCols.includes(col)) {
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
      } else {
        valA = String(valA || '').toLowerCase();
        valB = String(valB || '').toLowerCase();
      }
      if (valA < valB) return sortState.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortState.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [rawData, searchQuery, multiSelect, dateBasis, dateStart, dateEnd, sortState]);

  // Active date preset indicator
  const activeDatePreset = useMemo(() => {
    if (!dateStart && !dateEnd) return 'ALL';
    if (
      dateBasis === 'ADMISSION_DATE' &&
      dateStart === '2025-08-01' &&
      dateEnd === '2025-08-31'
    )
      return 'AGT_2025';
    if (
      dateBasis === 'tgl pembayaran/rekening koran' &&
      dateStart === '2026-01-01' &&
      dateEnd === '2026-03-31'
    )
      return 'RK_Q1_2026';
    if (
      dateBasis === 'tgl pembayaran/rekening koran' &&
      dateStart === '2026-12-01' &&
      dateEnd === '2026-12-31'
    )
      return 'RK_DES_2026';
    return '';
  }, [dateBasis, dateStart, dateEnd]);

  // KPI metrics
  const kpi = useMemo(() => {
    const totalTagihan = filteredData.reduce((s, r) => s + (Number(r.TOTAL) || 0), 0);
    const totalBayar = filteredData.reduce(
      (s, r) => s + (Number(r['Total Pembayaran']) || 0),
      0
    );
    const piutangEntries = filteredData
      .map((r) => ({ row: r, piutang: classifyPiutang(r) }))
      .filter((x) => x.piutang.isPiutang);
    const piutangRows = piutangEntries.map((x) => x.row);
    const belumLunasCount = piutangEntries.filter(
      (x) => x.piutang.statusPiutang === 'belum lunas'
    ).length;
    const sudahBayarBelumLunasCount = piutangEntries.filter(
      (x) => x.piutang.statusPiutang === 'sudah bayar belum lunas'
    ).length;
    const totalPiutang = piutangEntries.reduce(
      (s, x) => s + x.piutang.piutangNominal,
      0
    );
    const terbayarCount = filteredData.filter(
      (r) => (Number(r['Total Pembayaran']) || 0) > 0
    ).length;
    const kolektibilitas =
      totalTagihan > 0 ? ((totalBayar / totalTagihan) * 100).toFixed(1) : '0.0';
    const piutangPersen =
      totalTagihan > 0 ? ((totalPiutang / totalTagihan) * 100).toFixed(1) : '0.0';

    const selectedPerusahaanUpper = new Set(
      [...multiSelect.perusahaan].map((v) => v.trim().toUpperCase())
    );
    const activeTargets =
      selectedPerusahaanUpper.size > 0
        ? targets.filter((t) =>
            selectedPerusahaanUpper.has(String(t.penjamin || '').trim().toUpperCase())
          )
        : targets;
    const totalTargetNominal = activeTargets.reduce(
      (s, t) => s + (Number(t.nominal) || 0),
      0
    );
    const targetPct =
      totalTargetNominal > 0
        ? ((totalTagihan / totalTargetNominal) * 100).toFixed(1)
        : '0.0';

    return {
      totalTagihan,
      totalBayar,
      piutangRows,
      belumLunasCount,
      sudahBayarBelumLunasCount,
      totalPiutang,
      terbayarCount,
      kolektibilitas,
      piutangPersen,
      totalTargetNominal,
      targetPct,
    };
  }, [filteredData, multiSelect.perusahaan, targets]);

  const stsGroupsCount = useMemo(
    () => buildStsGroups(filteredData).length,
    [filteredData]
  );

  // Dynamic insights
  const insights = useMemo(() => {
    const activeTags: string[] = [];
    if (multiSelect.perusahaan.size > 0)
      activeTags.push(`Penjamin: ${[...multiSelect.perusahaan].join(', ')}`);
    if (multiSelect.subData.size > 0)
      activeTags.push(`Sub Pendapatan: ${[...multiSelect.subData].join(', ')}`);
    if (multiSelect.pelayanan.size > 0)
      activeTags.push(`Layanan: ${[...multiSelect.pelayanan].join(', ')}`);
    if (multiSelect.status.size > 0)
      activeTags.push(`Status: ${[...multiSelect.status].join(', ')}`);
    if (multiSelect.bank.size > 0)
      activeTags.push(`Bank: ${[...multiSelect.bank].join(', ')}`);
    if (multiSelect.sts.size > 0)
      activeTags.push(`STS: ${[...multiSelect.sts].join(', ')}`);
    if (dateStart || dateEnd) {
      const basis =
        dateBasis === 'ADMISSION_DATE' ? 'Tgl Pelayanan' : 'Tgl Rek. Koran';
      activeTags.push(`${basis}: ${dateStart || 'Awal'} s/d ${dateEnd || 'Akhir'}`);
    }

    const filterSummary =
      activeTags.length > 0
        ? `Filter aktif (${filteredData.length} dari ${rawData.length} transaksi): ${activeTags.join(' · ')}`
        : `Menampilkan analisis menyeluruh atas seluruh ${rawData.length} transaksi aktif tanpa pembatasan filter.`;

    const penjaminTotals: Record<string, number> = {};
    filteredData.forEach((r) => {
      const p = r.perusahaan || 'Lainnya';
      penjaminTotals[p] = (penjaminTotals[p] || 0) + (Number(r.TOTAL) || 0);
    });
    const topPenjaminEntry =
      Object.entries(penjaminTotals).sort((a, b) => b[1] - a[1])[0] || ['-', 0];
    const topPenjaminPct =
      kpi.totalTagihan > 0
        ? ((topPenjaminEntry[1] / kpi.totalTagihan) * 100).toFixed(1)
        : '0.0';

    const kompTotals: Record<string, number> = {
      'Jasa RSU': filteredData.reduce((s, r) => s + (Number(r['JASA RSU']) || 0), 0),
      'RFS (Farmasi/Alkes)': filteredData.reduce(
        (s, r) => s + (Number(r.RFS) || 0),
        0
      ),
      'Jasa Pelayanan': filteredData.reduce(
        (s, r) => s + (Number(r['JASA PELAYANAN']) || 0),
        0
      ),
      Gizi: filteredData.reduce((s, r) => s + (Number(r.GIZI) || 0), 0),
      DMK: filteredData.reduce((s, r) => s + (Number(r.DMK) || 0), 0),
    };
    const topKompEntry =
      Object.entries(kompTotals).sort((a, b) => b[1] - a[1])[0] || ['-', 0];
    const topKompPct =
      kpi.totalTagihan > 0
        ? ((topKompEntry[1] / kpi.totalTagihan) * 100).toFixed(1)
        : '0.0';

    return {
      filterSummary,
      topPenjaminEntry,
      topPenjaminPct,
      topKompEntry,
      topKompPct,
    };
  }, [filteredData, rawData.length, multiSelect, dateStart, dateEnd, dateBasis, kpi.totalTagihan]);

  // Handlers
  const toggleMultiSelectValue = (key: MultiSelectKey, val: string) => {
    setMultiSelect((prev) => {
      const nextSet = new Set(prev[key]);
      if (nextSet.has(val)) nextSet.delete(val);
      else nextSet.add(val);
      return { ...prev, [key]: nextSet };
    });
    setCurrentPage(1);
  };

  const selectAllMultiSelect = (key: MultiSelectKey, opts: string[]) => {
    setMultiSelect((prev) => ({ ...prev, [key]: new Set(opts) }));
    setCurrentPage(1);
  };

  const clearMultiSelect = (key: MultiSelectKey) => {
    setMultiSelect((prev) => ({ ...prev, [key]: new Set() }));
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setDateBasis('ADMISSION_DATE');
    setDateStart('');
    setDateEnd('');
    setMultiSelect({
      perusahaan: new Set(),
      subData: new Set(),
      pelayanan: new Set(),
      status: new Set(),
      bank: new Set(),
      sts: new Set(),
    });
    setCurrentPage(1);
    notify('Semua filter dikembalikan ke default.', 'info');
  };

  const handleDatePreset = (preset: 'ALL' | 'AGT_2025' | 'RK_Q1_2026' | 'RK_DES_2026') => {
    if (preset === 'ALL') {
      setDateStart('');
      setDateEnd('');
    } else if (preset === 'AGT_2025') {
      setDateBasis('ADMISSION_DATE');
      setDateStart('2025-08-01');
      setDateEnd('2025-08-31');
    } else if (preset === 'RK_Q1_2026') {
      setDateBasis('tgl pembayaran/rekening koran');
      setDateStart('2026-01-01');
      setDateEnd('2026-03-31');
    } else if (preset === 'RK_DES_2026') {
      setDateBasis('tgl pembayaran/rekening koran');
      setDateStart('2026-12-01');
      setDateEnd('2026-12-31');
    }
    setCurrentPage(1);
  };

  const handleSort = (col: keyof ClaimRecord) => {
    setSortState((prev) =>
      prev.column === col
        ? { column: col, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { column: col, direction: 'asc' }
    );
  };

  const handleStartEdit = (row: ClaimRecord) => {
    if (!currentUser || !getRolePolicy(currentUser.role).canEditClaims) {
      notify('Role akun Anda tidak memiliki izin untuk mengedit transaksi.', 'error');
      return;
    }
    const idx = rawData.indexOf(row);
    if (idx === -1) return;
    setActiveModalRow(null);
    setEditingIndex(idx);
    setActivePage('input');
  };

  const handleDeleteRecord = (row: ClaimRecord) => {
    if (!currentUser || !getRolePolicy(currentUser.role).canDeleteClaims) {
      notify('Role akun Anda tidak memiliki izin untuk menghapus transaksi.', 'error');
      return;
    }
    const nextRaw = rawData.filter((r) => r !== row);
    setManualEntries((prev) => prev.filter((r) => r !== row));
    setActiveModalRow(null);
    persistData(nextRaw);
    scheduleAutoPush(nextRaw, targets);
    notify(`Transaksi pasien "${row.NAMA}" berhasil dihapus.`, 'info');
  };

  const handleSubmitRecord = (
    recordObj: ClaimRecord,
    editIdx: number,
    redirect: boolean
  ) => {
    const canGoDashboard = Boolean(
      currentUser && canAccessPage(currentUser.role, 'dashboard')
    );

    if (editIdx >= 0 && editIdx < rawData.length) {
      const oldObj = rawData[editIdx];
      const nextRaw = rawData.map((r, i) => (i === editIdx ? recordObj : r));
      setManualEntries((prev) =>
        prev.map((r) => (r === oldObj ? recordObj : r))
      );
      persistData(nextRaw);
      scheduleAutoPush(nextRaw, targets);
      setEditingIndex(-1);
      notify(
        `Transaksi #${recordObj.NO} (${recordObj.NAMA}) berhasil diperbarui!`,
        'success'
      );
      if (canGoDashboard) setActivePage('dashboard');
      return;
    }

    const nextRaw = [...rawData, recordObj];
    setManualEntries((prev) => [recordObj, ...prev]);
    persistData(nextRaw);
    scheduleAutoPush(nextRaw, targets);
    notify(`Transaksi baru "${recordObj.NAMA}" berhasil disimpan!`, 'success');
    if (redirect && canGoDashboard) setActivePage('dashboard');
  };

  const handleSubmitBatchRecords = (records: ClaimRecord[]) => {
    if (records.length === 0) return;
    const startNo = rawData.reduce(
      (max, r) => Math.max(max, Number(r.NO) || 0),
      0
    );
    const numbered = records.map((rec, i) => ({
      ...rec,
      NO: String(startNo + i + 1),
    }));
    const nextRaw = [...rawData, ...numbered];
    setManualEntries((prev) => [...[...numbered].reverse(), ...prev]);
    persistData(nextRaw);
    scheduleAutoPush(nextRaw, targets);
    notify(
      `${numbered.length} transaksi baru berhasil disimpan ke database!`,
      'success'
    );
  };

  const handleAddPenjamin = (name: string) => {
    const clean = name.trim().toUpperCase();
    if (!clean) return;
    const exists = customPenjamins.some((p) => p.trim().toUpperCase() === clean);
    if (!exists) {
      persistCustomPenjamins([...customPenjamins, clean]);
    }
    notify(`Penjamin "${clean}" berhasil ditambahkan ke daftar.`, 'success');
  };

  const handleDeleteCustomPenjamin = (name: string) => {
    const clean = name.trim().toUpperCase();
    const next = customPenjamins.filter((p) => p.trim().toUpperCase() !== clean);
    persistCustomPenjamins(next);
    notify(`Penjamin manual "${clean}" dihapus dari daftar tambahan.`, 'info');
  };

  const handleSaveTarget = (penjamin: string, nominal: number, periode: string) => {
    const cleanPenjamin = penjamin.trim().toUpperCase();
    if (
      cleanPenjamin &&
      !customPenjamins.some((p) => p.trim().toUpperCase() === cleanPenjamin) &&
      !rawData.some(
        (r) => String(r.perusahaan || '').trim().toUpperCase() === cleanPenjamin
      )
    ) {
      persistCustomPenjamins([...customPenjamins, cleanPenjamin]);
    }

    const existingIdx = targets.findIndex(
      (t) => t.penjamin.toUpperCase() === cleanPenjamin
    );
    let nextTargets: PenjaminTarget[];
    if (existingIdx !== -1) {
      nextTargets = targets.map((t, i) =>
        i === existingIdx ? { ...t, nominal, periode } : t
      );
      notify(`Target untuk "${cleanPenjamin}" berhasil diperbarui.`, 'success');
    } else {
      nextTargets = [
        ...targets,
        { id: 't_' + Date.now(), penjamin: cleanPenjamin, nominal, periode },
      ];
      notify(`Target baru untuk "${cleanPenjamin}" ditambahkan.`, 'success');
    }
    persistTargets(nextTargets);
    scheduleAutoPush(rawData, nextTargets);
  };

  const handleDeleteTarget = (idx: number) => {
    const removed = targets[idx];
    const nextTargets = targets.filter((_, i) => i !== idx);
    persistTargets(nextTargets);
    scheduleAutoPush(rawData, nextTargets);
    if (removed) notify(`Target penjamin "${removed.penjamin}" dihapus.`, 'info');
  };

  const handleImportRows = (
    validRows: ClaimRecord[],
    mode: 'replace' | 'append',
    fileName: string
  ) => {
    let nextRaw: ClaimRecord[];
    if (mode === 'append') {
      const startNo = rawData.reduce(
        (max, r) => Math.max(max, Number(r.NO) || 0),
        0
      );
      const appended = validRows.map((row, i) => ({
        ...row,
        NO: String(startNo + i + 1),
      }));
      nextRaw = [...rawData, ...appended];
      notify(
        `Berhasil menggabungkan ${validRows.length} baris baru dari "${fileName}".`,
        'success'
      );
    } else {
      nextRaw = validRows;
      setManualEntries([]);
      notify(
        `Berhasil memuat ${validRows.length} transaksi dari "${fileName}".`,
        'success'
      );
    }
    const nextPenjamins = new Set(
      customPenjamins.map((p) => p.trim().toUpperCase()).filter(Boolean)
    );
    validRows.forEach((row) => {
      const p = String(row.perusahaan || '').trim().toUpperCase();
      if (p && p !== '-') nextPenjamins.add(p);
    });
    persistCustomPenjamins([...nextPenjamins]);

    persistData(nextRaw);
    scheduleAutoPush(nextRaw, targets);
    if (currentUser && canAccessPage(currentUser.role, 'dashboard')) {
      setActivePage('dashboard');
    }
  };

  const handleImportPenjamins = (
    entries: ParsedPenjaminImport[],
    fileName: string
  ) => {
    const nextPenjamins = new Set(
      customPenjamins.map((p) => p.trim().toUpperCase()).filter(Boolean)
    );
    const nextTargets = [...targets];
    let addedCount = 0;
    let updatedTargetCount = 0;

    entries.forEach((entry) => {
      const cleanName = entry.penjamin.trim().toUpperCase();
      if (!cleanName) return;
      if (!nextPenjamins.has(cleanName)) {
        nextPenjamins.add(cleanName);
        addedCount += 1;
      }
      if (entry.nominal > 0) {
        const idx = nextTargets.findIndex(
          (t) => t.penjamin.trim().toUpperCase() === cleanName
        );
        if (idx !== -1) {
          nextTargets[idx] = {
            ...nextTargets[idx],
            nominal: entry.nominal,
            periode: entry.periode || nextTargets[idx].periode,
          };
        } else {
          nextTargets.push({
            id: `t_${Date.now()}_${updatedTargetCount}`,
            penjamin: cleanName,
            nominal: entry.nominal,
            periode: entry.periode || 'Target Tahun 2026',
          });
        }
        updatedTargetCount += 1;
      }
    });

    persistCustomPenjamins([...nextPenjamins]);
    if (updatedTargetCount > 0) {
      persistTargets(nextTargets);
      scheduleAutoPush(rawData, nextTargets);
    }

    notify(
      `Berhasil mengimpor ${entries.length} data penjamin dari "${fileName}" (${addedCount} baru, ${updatedTargetCount} target diperbarui).`,
      'success'
    );
  };

  const handleImportSubKategoris = (entries: string[], fileName: string) => {
    const cleanIncoming = dedupeCaseInsensitive(entries);
    if (cleanIncoming.length === 0) return;
    const existingKeys = new Set(
      customSubData.map((s) => s.trim().toUpperCase())
    );
    const addedCount = cleanIncoming.filter(
      (s) => !existingKeys.has(s.trim().toUpperCase())
    ).length;
    persistCustomSubData([...customSubData, ...cleanIncoming]);
    notify(
      `Berhasil memuat ${cleanIncoming.length} pilihan Sub Pendapatan dari "${fileName}" (${addedCount} baru).`,
      'success'
    );
  };

  const handleImportJaminanSubpendapatan = (
    items: JaminanSubpendapatanItem[],
    fileName: string
  ) => {
    if (items.length === 0) return;
    persistJaminanSubpendapatan(items);
    notify(
      `Dropdown JAMINAN_SUBPENDAPATAN diperbarui dari "${fileName}" (${items.length} baris).`,
      'success'
    );
  };

  const handleImportTandaTangan = (items: SignatoryItem[], fileName: string) => {
    if (items.length === 0) return;
    persistTandaTangan(items);
    notify(
      `Pilihan penanda tangan dari sheet "TANDA TANGAN" diperbarui dari "${fileName}" (${items.length} pejabat).`,
      'success'
    );
  };

  const handleRestoreDefault = () => {
    const fresh = [...INITIAL_DATA];
    setManualEntries([]);
    localStorage.removeItem(STORAGE_KEY);
    setRawData(fresh);
    scheduleAutoPush(fresh, targets);
    notify('Dataset dikembalikan ke 30 data awal bawaan.', 'info');
  };

  const settingsTitleMap: Record<SettingsTabId, string> = {
    users: 'Setting — Akses User & Role',
    targets: 'Setting — Pengaturan Target',
    'data-cloud': 'Setting — Data & Cloud Sync',
    guide: 'Setting — Panduan Fitur & PDF',
  };

  const pageTitleMap: Record<PageId, string> = {
    dashboard: 'Monitoring Pendapatan & Klaim',
    pelunasan: 'Pelunasan Pembayaran Klaim (Nonaktif)',
    input: editingIndex >= 0 ? 'Edit Transaksi' : 'Input Data Baru',
    settings: settingsTitleMap[settingsTab],
  };

  const kolektibilitasNum = Number(kpi.kolektibilitas) || 0;
  const healthBadgeStyle =
    kolektibilitasNum >= 75
      ? 'text-emerald-300'
      : kolektibilitasNum >= 40
      ? 'text-amber-300'
      : 'text-rose-300';
  const healthLabel =
    filteredData.length === 0
      ? 'Data Kosong'
      : kolektibilitasNum >= 75
      ? `Kolektibilitas Tinggi (${kpi.kolektibilitas}%)`
      : kolektibilitasNum >= 40
      ? `Kolektibilitas Sedang (${kpi.kolektibilitas}%)`
      : `Perlu Perhatian Kolektibilitas (${kpi.kolektibilitas}%)`;

  const toastOverlay = (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none no-print">
      {toasts.map((t) => {
        const colors = {
          success: 'bg-emerald-600 text-white border-emerald-700',
          error: 'bg-rose-600 text-white border-rose-700',
          info: 'bg-slate-800 text-white border-slate-900',
        };
        return (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-lg shadow-lg border text-xs sm:text-sm font-medium ${colors[t.type]}`}
          >
            {t.message}
          </div>
        );
      })}
    </div>
  );

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium">Memeriksa sesi aplikasi...</p>
        </div>
      </div>
    );
  }

  const isSharedView = Boolean(sharedViewInfo && !currentUser);

  if (!isSharedView && !currentUser) {
    return (
      <>
        <LoginPage
          needsSetup={needsSetup}
          hasEnvAdmin={hasEnvAdmin}
          hasUsers={hasUsers}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          shareError={shareError}
          onLogin={handleLogin}
          onBootstrapAdmin={handleBootstrapAdmin}
        />
        {toastOverlay}
      </>
    );
  }

  const rolePolicy = currentUser ? getRolePolicy(currentUser.role) : null;
  const effectivePage: PageId = isSharedView
    ? 'dashboard'
    : activePage !== 'pelunasan' &&
      currentUser &&
      canAccessPage(currentUser.role, activePage)
    ? activePage
    : currentUser
    ? getDefaultPageForRole(currentUser.role)
    : 'dashboard';

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {!isSharedView && currentUser && (
        <Sidebar
          activePage={effectivePage}
          onNavigate={(p) => {
            if (!canAccessPage(currentUser.role, p)) {
              notify('Anda tidak memiliki akses ke halaman tersebut.', 'error');
              return;
            }
            if (p !== 'input') setEditingIndex(-1);
            setActivePage(p);
          }}
          totalCount={rawData.length}
          currentUser={currentUser}
          onLogout={handleLogout}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean 3-zone Top Bar Contract */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            {!isSharedView && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka Navigasi"
                className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
                RSUD dr. H. Jusuf SK
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <h1 className="font-bold text-slate-900 dark:text-white truncate">
                {isSharedView
                  ? `${sharedViewInfo?.label || 'Dashboard Bagikan'} (Hanya Lihat)`
                  : pageTitleMap[effectivePage]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Ganti Tema Terang atau Gelap"
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-amber-300 border border-slate-200 dark:border-slate-700 transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {isSharedView && (
              <button
                type="button"
                onClick={() => {
                  setSharedViewInfo(null);
                  window.history.replaceState({}, '', window.location.pathname);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>Login Akun</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {effectivePage === 'dashboard' && (
            <>
              {/* Clean unboxed context metadata */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 no-print">
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    Periode Tagihan:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      April (Pelayanan Agustus 2025)
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Rekening Koran:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      Jan – Des 2026
                    </strong>
                  </span>
                  {isSharedView && sharedViewInfo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-blue-600 dark:text-blue-400 font-semibold">
                        Dibagikan oleh {sharedViewInfo.createdByName}
                      </span>
                    </>
                  )}
                </div>
                <span className="font-mono tabular-nums">
                  {autoSyncEnabled && gasUrl ? 'Sinkronisasi Sheets Aktif' : 'Penyimpanan Lokal'} ·{' '}
                  {rawData.length} transaksi
                </span>
              </div>

              {/* Filter Section */}
              <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 no-print">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                  <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-semibold text-sm">
                    <Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Filter Multi-Select Real-Time</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      Menampilkan {filteredData.length} dari {rawData.length} transaksi
                    </span>
                    {!isSharedView && rolePolicy?.canShareDashboard && (
                      <button
                        type="button"
                        onClick={() => setShareModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition-colors whitespace-nowrap"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share Link Dashboard</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Filter</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label
                      htmlFor="searchInput"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                    >
                      Cari Pasien / MRN / No. Invoice
                    </label>
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        id="searchInput"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setCurrentPage(1);
                        }}
                        placeholder="Ketik nama, MRN, atau invoice..."
                        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-800"
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-3">
                    <MultiSelectDropdown
                      label="Sub Pendapatan (SUB DATA)"
                      defaultLabel="Semua Sub Pendapatan"
                      unitLabel="Sub Pendapatan"
                      options={uniqueOptions.subData}
                      selected={multiSelect.subData}
                      onToggle={(v) => toggleMultiSelectValue('subData', v)}
                      onSelectAll={() =>
                        selectAllMultiSelect('subData', uniqueOptions.subData)
                      }
                      onClear={() => clearMultiSelect('subData')}
                      dropdownWidthClass="w-80"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <MultiSelectDropdown
                      label="Penjamin / Perusahaan"
                      defaultLabel="Semua Penjamin"
                      unitLabel="Penjamin"
                      options={uniqueOptions.perusahaan}
                      selected={multiSelect.perusahaan}
                      formatter={(v) => (v === 'TC' ? 'TC (Trauma Center)' : v)}
                      onToggle={(v) => toggleMultiSelectValue('perusahaan', v)}
                      onSelectAll={() =>
                        selectAllMultiSelect('perusahaan', uniqueOptions.perusahaan)
                      }
                      onClear={() => clearMultiSelect('perusahaan')}
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <MultiSelectDropdown
                      label="Jenis Pelayanan"
                      defaultLabel="Semua Layanan"
                      unitLabel="Layanan"
                      options={uniqueOptions.pelayanan}
                      selected={multiSelect.pelayanan}
                      onToggle={(v) => toggleMultiSelectValue('pelayanan', v)}
                      onSelectAll={() =>
                        selectAllMultiSelect('pelayanan', uniqueOptions.pelayanan)
                      }
                      onClear={() => clearMultiSelect('pelayanan')}
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <MultiSelectDropdown
                      label="Status Pembayaran"
                      defaultLabel="Semua Status"
                      unitLabel="Status"
                      options={uniqueOptions.status}
                      selected={multiSelect.status}
                      formatter={(v) => v.charAt(0).toUpperCase() + v.slice(1)}
                      onToggle={(v) => toggleMultiSelectValue('status', v)}
                      onSelectAll={() =>
                        selectAllMultiSelect('status', uniqueOptions.status)
                      }
                      onClear={() => clearMultiSelect('status')}
                      alignRight
                    />
                  </div>
                </div>

                <div className="mt-3.5 pt-3.5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                  <div className="lg:col-span-2">
                    <MultiSelectDropdown
                      label="Bank"
                      defaultLabel="Semua Bank"
                      unitLabel="Bank"
                      options={uniqueOptions.bank}
                      selected={multiSelect.bank}
                      onToggle={(v) => toggleMultiSelectValue('bank', v)}
                      onSelectAll={() =>
                        selectAllMultiSelect('bank', uniqueOptions.bank)
                      }
                      onClear={() => clearMultiSelect('bank')}
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <MultiSelectDropdown
                      label="No. STS"
                      defaultLabel="Semua STS"
                      unitLabel="STS"
                      options={uniqueOptions.sts}
                      selected={multiSelect.sts}
                      formatter={(v) => `STS ${v}`}
                      onToggle={(v) => toggleMultiSelectValue('sts', v)}
                      onSelectAll={() =>
                        selectAllMultiSelect('sts', uniqueOptions.sts)
                      }
                      onClear={() => clearMultiSelect('sts')}
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-4">
                    <label
                      htmlFor="filterDateType"
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                    >
                      <CalendarRange className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Basis Filter Tanggal</span>
                    </label>
                    <select
                      id="filterDateType"
                      value={dateBasis}
                      onChange={(e) => {
                        setDateBasis(e.target.value as DateBasis);
                        setCurrentPage(1);
                      }}
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-700 dark:text-slate-200"
                    >
                      <option value="ADMISSION_DATE">
                        Tgl Pelayanan / Masuk (Pendapatan &amp; Piutang)
                      </option>
                      <option value="tgl pembayaran/rekening koran">
                        Tgl Pembayaran / Rekening Koran
                      </option>
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <label
                      htmlFor="filterDateStart"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                    >
                      Dari Tanggal
                    </label>
                    <input
                      type="date"
                      id="filterDateStart"
                      value={dateStart}
                      onChange={(e) => {
                        setDateStart(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 dark:text-slate-200"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <label
                      htmlFor="filterDateEnd"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                    >
                      Sampai Tanggal
                    </label>
                    <input
                      type="date"
                      id="filterDateEnd"
                      value={dateEnd}
                      onChange={(e) => {
                        setDateEnd(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 dark:text-slate-200"
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                      Preset Periode:
                    </span>
                    {(
                      [
                        { id: 'ALL', label: 'Semua Periode' },
                        { id: 'AGT_2025', label: 'Pelayanan Agt 2025' },
                        { id: 'RK_Q1_2026', label: 'Rek. Koran Jan–Mar 2026' },
                        { id: 'RK_DES_2026', label: 'Rek. Koran Des 2026' },
                      ] as const
                    ).map((preset) => {
                      const active = activeDatePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleDatePreset(preset.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap ${
                            active
                              ? 'font-semibold bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                              : 'font-medium bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                  {!isSharedView && rolePolicy?.canManageTargets && (
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsTab('targets');
                        setActivePage('settings');
                      }}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      + Kelola Nama Penjamin / Perusahaan
                    </button>
                  )}
                </div>
              </section>

              {/* 4 KPI Cards */}
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 no-print">
                <button
                  type="button"
                  onClick={() => clearMultiSelect('status')}
                  title="Klik untuk menampilkan semua status tagihan"
                  className="text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Total Tagihan (Bruto)
                      </p>
                      <h2 className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1.5">
                        {formatRupiah(kpi.totalTagihan)}
                      </h2>
                    </div>
                    <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {filteredData.length} transaksi
                    </span>
                    <span className="text-blue-600 dark:text-blue-400 font-semibold">
                      100% Bruto
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMultiSelect((prev) => ({
                      ...prev,
                      status: new Set(['Lunas']),
                    }));
                    setCurrentPage(1);
                  }}
                  title="Klik untuk filter cepat transaksi Lunas"
                  className="text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Total Pembayaran (Terbayar)
                      </p>
                      <h2 className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1.5">
                        {formatRupiah(kpi.totalBayar)}
                      </h2>
                    </div>
                    <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {kpi.terbayarCount} transaksi terbayar
                    </span>
                    <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-300 font-bold">
                      {kpi.kolektibilitas}%
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    clearMultiSelect('status');
                    setActiveTab('piutang');
                  }}
                  title="Klik untuk melihat tab Monitoring Piutang"
                  className="text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 hover:border-rose-300 dark:hover:border-rose-700 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Total Piutang Aktif
                      </p>
                      <h2 className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1.5">
                        {formatRupiah(kpi.totalPiutang)}
                      </h2>
                    </div>
                    <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs gap-2">
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 truncate">
                      {kpi.piutangRows.length} transaksi ({kpi.belumLunasCount} blm lunas ·{' '}
                      {kpi.sudahBayarBelumLunasCount} selisih)
                    </span>
                    <span className="font-mono tabular-nums text-rose-700 dark:text-rose-300 font-bold shrink-0">
                      {kpi.piutangPersen}%
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!isSharedView && rolePolicy?.canManageTargets) {
                      setSettingsTab('targets');
                      setActivePage('settings');
                    }
                  }}
                  title={
                    !isSharedView && rolePolicy?.canManageTargets
                      ? 'Klik untuk menuju Pengaturan Target'
                      : 'Ringkasan capaian target pendapatan'
                  }
                  className={`text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 transition-colors ${
                    !isSharedView && rolePolicy?.canManageTargets
                      ? 'hover:border-amber-300 dark:hover:border-amber-700 cursor-pointer'
                      : 'cursor-default'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Capaian Target Penjamin
                      </p>
                      <h2 className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1.5">
                        {kpi.targetPct}%
                      </h2>
                    </div>
                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400">
                      <Target className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      Target: {formatCompactRupiah(kpi.totalTargetNominal)}
                    </span>
                    {!isSharedView && rolePolicy?.canManageTargets && (
                      <span className="text-amber-700 dark:text-amber-300 font-bold">
                        Atur Target →
                      </span>
                    )}
                  </div>
                </button>
              </section>

              {/* Target Progress Widget */}
              <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 no-print">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        Realisasi vs Target Pendapatan per Penjamin / Perusahaan
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Perbandingan realisasi tagihan (filter aktif) terhadap target yang ditetapkan per penjamin
                      </p>
                    </div>
                  </div>
                  {!isSharedView && rolePolicy?.canManageTargets && (
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsTab('targets');
                        setActivePage('settings');
                      }}
                      className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/70 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition-colors whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Pengaturan Target</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {targets.length === 0 ? (
                    <div className="sm:col-span-2 lg:col-span-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
                      Belum ada target per penjamin yang diatur. Klik{' '}
                      <strong>Pengaturan Target</strong> untuk menambahkan target.
                    </div>
                  ) : (
                    targets.map((t) => {
                      const realisasi = filteredData
                        .filter(
                          (r) =>
                            String(r.perusahaan || '').trim().toUpperCase() ===
                            String(t.penjamin).trim().toUpperCase()
                        )
                        .reduce((s, r) => s + (Number(r.TOTAL) || 0), 0);
                      const targetVal = Number(t.nominal) || 0;
                      const pct = targetVal > 0 ? (realisasi / targetVal) * 100 : 0;
                      const clampedPct = Math.min(100, Math.max(0, pct));

                      const barColor =
                        pct >= 100
                          ? 'bg-emerald-500'
                          : pct >= 70
                          ? 'bg-amber-500'
                          : 'bg-blue-600';
                      const pctTextColor =
                        pct >= 100
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : pct >= 70
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-blue-700 dark:text-blue-400';

                      return (
                        <div
                          key={t.id}
                          className="p-4 rounded-lg bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                                {t.penjamin === 'TC' ? 'TC (Trauma Center)' : t.penjamin}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                                {t.periode || 'Target Klaim'}
                              </span>
                            </div>
                            <span
                              className={`text-xs font-extrabold font-mono tabular-nums shrink-0 ${pctTextColor}`}
                            >
                              {pct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${barColor} rounded-full transition-all duration-300`}
                              style={{ width: `${clampedPct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                            <span className="text-slate-600 dark:text-slate-300">
                              Realisasi:{' '}
                              <strong className="text-slate-900 dark:text-white">
                                {formatCompactRupiah(realisasi)}
                              </strong>
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">
                              Target: <strong>{formatCompactRupiah(targetVal)}</strong>
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Dynamic Analysis & Financial Insight Panel */}
              <section className="bg-slate-900 dark:bg-slate-900 text-white rounded-xl p-5 sm:p-6 border border-slate-800 no-print">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-slate-800">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold tracking-tight text-white">
                      Analisis Singkat &amp; Insight Keuangan (Berdasarkan Filter Aktif)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {insights.filterSummary}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold font-mono ${healthBadgeStyle} shrink-0`}>
                    {healthLabel}
                  </span>
                </div>

                {filteredData.length === 0 ? (
                  <div className="mt-4 text-xs sm:text-sm text-slate-300">
                    Tidak ditemukan transaksi yang cocok dengan kombinasi filter saat ini.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-4 text-xs sm:text-sm">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-blue-300 font-semibold text-xs">
                        <TrendingUp className="w-4 h-4" />
                        <span>01. Realisasi &amp; Kolektibilitas</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed">
                        Dari total tagihan bruto sebesar{' '}
                        <strong className="text-white font-mono">
                          {formatRupiah(kpi.totalTagihan)}
                        </strong>{' '}
                        ({filteredData.length} berkas), telah terealisasi masuk rekening sebesar{' '}
                        <strong className="text-emerald-300 font-mono">
                          {formatRupiah(kpi.totalBayar)}
                        </strong>{' '}
                        (<strong className="text-emerald-300 font-mono">{kpi.kolektibilitas}%</strong>).
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-indigo-300 font-semibold text-xs">
                        <PieChart className="w-4 h-4" />
                        <span>02. Kontributor Utama (Penjamin &amp; Tarif)</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed">
                        Penjamin terbesar adalah{' '}
                        <strong className="text-white">{insights.topPenjaminEntry[0]}</strong> (
                        <strong className="text-blue-200 font-mono">
                          {insights.topPenjaminPct}%
                        </strong>{' '}
                        / {formatRupiah(insights.topPenjaminEntry[1])}), sedangkan struktur tarif didominasi oleh{' '}
                        <strong className="text-white">{insights.topKompEntry[0]}</strong> (
                        <strong className="text-blue-200 font-mono">
                          {insights.topKompPct}%
                        </strong>
                        ).
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-amber-300 font-semibold text-xs">
                        <ShieldAlert className="w-4 h-4" />
                        <span>03. Evaluasi Piutang &amp; Penagihan</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed">
                        {kpi.piutangRows.length > 0 ? (
                          <>
                            Terdapat{' '}
                            <strong className="text-rose-300">
                              {kpi.piutangRows.length} transaksi piutang
                            </strong>{' '}
                            ({kpi.belumLunasCount} belum lunas,{' '}
                            {kpi.sudahBayarBelumLunasCount} sudah bayar belum lunas) senilai{' '}
                            <strong className="text-rose-300 font-mono">
                              {formatRupiah(kpi.totalPiutang)}
                            </strong>{' '}
                            yang memerlukan penagihan aktif.
                          </>
                        ) : (
                          <>
                            Seluruh transaksi pada filter ini telah{' '}
                            <strong className="text-emerald-300">100% lunas</strong> tanpa
                            tunggakan piutang aktif.
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* 3 Interactive Charts */}
              <ChartsSection
                filteredData={filteredData}
                chartConfig={chartConfig}
                onChangeConfig={setChartConfig}
                isDark={isDark}
              />

              {/* Tabbed Data Explorer */}
              <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 px-4 sm:px-6 pt-3 flex flex-wrap items-center justify-between gap-3 no-print">
                  <nav className="flex space-x-3 sm:space-x-5 overflow-x-auto" aria-label="Tabs">
                    <button
                      type="button"
                      onClick={() => setActiveTab('transaksi')}
                      className={`whitespace-nowrap pb-3 px-1 border-b-2 text-xs sm:text-sm flex items-center gap-2 transition-colors ${
                        activeTab === 'transaksi'
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-semibold'
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-medium'
                      }`}
                    >
                      <Table2 className="w-4 h-4" />
                      <span>Ringkasan &amp; Rincian Transaksi</span>
                      <span className="font-mono tabular-nums text-xs text-slate-400">
                        ({filteredData.length})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('piutang')}
                      className={`whitespace-nowrap pb-3 px-1 border-b-2 text-xs sm:text-sm flex items-center gap-2 transition-colors ${
                        activeTab === 'piutang'
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-semibold'
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-medium'
                      }`}
                    >
                      <ClockAlert className="w-4 h-4 text-rose-500" />
                      <span>Monitoring Piutang</span>
                      <span className="font-mono tabular-nums text-xs text-rose-600 dark:text-rose-400">
                        ({kpi.piutangRows.length})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('sts')}
                      className={`whitespace-nowrap pb-3 px-1 border-b-2 text-xs sm:text-sm flex items-center gap-2 transition-colors ${
                        activeTab === 'sts'
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-semibold'
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-medium'
                      }`}
                    >
                      <FileCheck2 className="w-4 h-4 text-emerald-500" />
                      <span>Rekapitulasi No. STS &amp; Dokumen STS</span>
                      <span className="font-mono tabular-nums text-xs text-emerald-600 dark:text-emerald-400">
                        ({stsGroupsCount})
                      </span>
                    </button>
                  </nav>
                </div>

                {activeTab === 'transaksi' && (
                  <TransactionTable
                    data={filteredData}
                    sortState={sortState}
                    onSort={handleSort}
                    currentPage={currentPage}
                    rowsPerPage={rowsPerPage}
                    totalDatasetCount={rawData.length}
                    onChangeRowsPerPage={(rpp) => {
                      setRowsPerPage(rpp);
                      setCurrentPage(1);
                    }}
                    onChangePage={setCurrentPage}
                    onSelectRow={setActiveModalRow}
                  />
                )}

                {activeTab === 'piutang' && (
                  <PiutangTab
                    filteredData={filteredData}
                    dateBasis={dateBasis}
                    dateStart={dateStart}
                    dateEnd={dateEnd}
                    onSelectRow={setActiveModalRow}
                  />
                )}

                {activeTab === 'sts' && (
                  <StsDocumentSection
                    filteredData={filteredData}
                    selectedSts={selectedStsDoc}
                    onSelectSts={setSelectedStsDoc}
                  />
                )}
              </section>
            </>
          )}

          {effectivePage === 'input' && (
            <InputDataPage
              rawData={rawData}
              editingIndex={editingIndex}
              manualEntries={manualEntries}
              subDataOptions={uniqueOptions.subData}
              perusahaanOptions={uniqueOptions.perusahaan}
              stsOptions={uniqueOptions.sts}
              bankOptions={uniqueOptions.bank}
              jaminanSubpendapatan={jaminanSubpendapatan}
              sheetUrl={sheetUrl}
              onSyncJaminanDropdown={handleSyncJaminanDropdown}
              onAddPenjamin={handleAddPenjamin}
              onSubmitRecord={handleSubmitRecord}
              onSubmitBatchRecords={handleSubmitBatchRecords}
              onCancelEdit={() => setEditingIndex(-1)}
              onStartEdit={handleStartEdit}
              onDeleteManual={handleDeleteRecord}
              onBackDashboard={() => {
                setEditingIndex(-1);
                if (currentUser && canAccessPage(currentUser.role, 'dashboard')) {
                  setActivePage('dashboard');
                }
              }}
              onNotify={notify}
              canNavigateDashboard={Boolean(
                currentUser && canAccessPage(currentUser.role, 'dashboard')
              )}
              canDelete={Boolean(rolePolicy?.canDeleteClaims)}
            />
          )}

          {effectivePage === 'settings' && currentUser && authToken && (
            <SettingsPage
              authToken={authToken}
              currentUser={currentUser}
              activeTab={settingsTab}
              onChangeTab={setSettingsTab}
              targetsProps={{
                rawData,
                targets,
                penjaminOptions: uniqueOptions.perusahaan,
                customPenjamins,
                onAddPenjamin: handleAddPenjamin,
                onDeleteCustomPenjamin: handleDeleteCustomPenjamin,
                onImportPenjamins: handleImportPenjamins,
                onImportSubKategoris: handleImportSubKategoris,
                onSaveTarget: handleSaveTarget,
                onDeleteTarget: handleDeleteTarget,
                onBackDashboard: () => setActivePage('dashboard'),
                onNotify: notify,
              }}
              dataTransferProps={{
                rawData,
                filteredData,
                targets,
                penjaminOptions: uniqueOptions.perusahaan,
                gasUrl,
                sheetUrl,
                autoSyncEnabled,
                syncStatusText,
                syncStateType,
                onChangeGasUrl: (nextUrl) => {
                  setGasUrl(nextUrl);
                  localStorage.setItem(GAS_URL_STORAGE_KEY, nextUrl);
                  pullDataFromGas(false, nextUrl);
                  notify('URL Google Apps Script disimpan & disinkronkan.', 'success');
                },
                onChangeSheetUrl: (nextUrl) => {
                  persistSheetUrl(nextUrl);
                  if (nextUrl.trim()) {
                    pullJaminanViaGviz(nextUrl.trim());
                    pullTandaTanganViaGviz(nextUrl.trim());
                    notify('Tautan langsung Google Sheet berhasil disimpan.', 'success');
                  } else {
                    notify('Tautan Google Sheet dikosongkan.', 'info');
                  }
                },
                onToggleAutoSync: (enabled) => {
                  setAutoSyncEnabled(enabled);
                  localStorage.setItem(AUTO_SYNC_PREF_KEY, String(enabled));
                  if (enabled) {
                    pullDataFromGas(false);
                    notify('Auto-Sync Real-Time diaktifkan.', 'success');
                  } else {
                    setSyncStateType('local');
                    setSyncStatusText('Auto-Sync Dijeda');
                    notify('Auto-Sync Real-Time dijeda.', 'info');
                  }
                },
                onPullFromGas: () => pullDataFromGas(false),
                onPushToGas: () => pushDataToGas(false, rawData, targets, gasUrl),
                onImportRows: handleImportRows,
                onImportPenjamins: handleImportPenjamins,
                onImportSubKategoris: handleImportSubKategoris,
                onImportJaminanSubpendapatan: handleImportJaminanSubpendapatan,
                onImportTandaTangan: handleImportTandaTangan,
                onRestoreDefault: handleRestoreDefault,
                onNotify: notify,
              }}
              onBackDashboard={() => setActivePage('dashboard')}
              onRefreshCurrentUser={refreshCurrentUser}
              onNotify={notify}
            />
          )}
        </main>

        <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 text-center text-xs text-slate-400 dark:text-slate-500 no-print">
          <p>
            Sistem Monitoring Pendapatan &amp; Rekonsiliasi Klaim BLUD · RSUD dr. H. Jusuf SK Provinsi Kalimantan Utara
          </p>
        </footer>
      </div>

      <DetailModal
        row={activeModalRow}
        canEdit={!isSharedView && Boolean(rolePolicy?.canEditClaims)}
        canDelete={!isSharedView && Boolean(rolePolicy?.canDeleteClaims)}
        onClose={() => setActiveModalRow(null)}
        onEdit={handleStartEdit}
        onDelete={handleDeleteRecord}
      />

      {!isSharedView && currentUser && authToken && (
        <ShareDashboardModal
          open={shareModalOpen}
          authToken={authToken}
          onClose={() => setShareModalOpen(false)}
          onNotify={notify}
        />
      )}

      {toastOverlay}
    </div>
  );
}
