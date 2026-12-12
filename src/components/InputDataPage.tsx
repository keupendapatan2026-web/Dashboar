import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle,
  ChevronDown,
  ClipboardPaste,
  Copy,
  Database,
  Eraser,
  FileSpreadsheet,
  Link2,
  Plus,
  RefreshCw,
  Save,
  Scissors,
  Trash2,
} from 'lucide-react';
import type {
  ClaimRecord,
  JaminanSubpendapatanItem,
} from '../types/claim';
import {
  deriveStatusKet,
  formatRupiah,
  hasFieldValue,
  normalizeDateStr,
} from '../data/initialData';
import { PelayananLabel, StatusLabel } from './StatusText';

interface InputDataPageProps {
  rawData: ClaimRecord[];
  editingIndex: number;
  manualEntries: ClaimRecord[];
  subDataOptions: string[];
  perusahaanOptions: string[];
  stsOptions?: string[];
  bankOptions?: string[];
  jaminanSubpendapatan?: JaminanSubpendapatanItem[];
  sheetUrl?: string;
  onSyncJaminanDropdown?: (overrideSheetUrl?: string) => Promise<void> | void;
  onAddPenjamin: (name: string) => void;
  onSubmitRecord: (record: ClaimRecord, editIndex: number, redirect: boolean) => void;
  onSubmitBatchRecords?: (records: ClaimRecord[]) => void;
  onCancelEdit: () => void;
  onStartEdit: (record: ClaimRecord) => void;
  onDeleteManual: (record: ClaimRecord) => void;
  onBackDashboard: () => void;
  onNotify?: (message: string, type?: 'success' | 'error' | 'info') => void;
  canNavigateDashboard?: boolean;
  canDelete?: boolean;
}

interface SheetRow {
  uid: string;
  subData: string;
  admissionDate: string;
  dischargeDate: string;
  nama: string;
  mrn: string;
  jenisPelayanan: string;
  jasaRsu: string;
  jasaPelayanan: string;
  rfs: string;
  gizi: string;
  dmk: string;
  perusahaan: string;
  bulanTagihan: string;
  noInvoice: string;
  noSts: string;
  tglBayar: string;
  namaBank: string;
  totalPembayaran: string;
  ket: string;
  ketManualOverride: boolean;
  subDataAutoFilled?: boolean;
}

type SheetFieldKey =
  | 'subData'
  | 'admissionDate'
  | 'dischargeDate'
  | 'nama'
  | 'mrn'
  | 'jenisPelayanan'
  | 'jasaRsu'
  | 'jasaPelayanan'
  | 'rfs'
  | 'gizi'
  | 'dmk'
  | 'TOTAL'
  | 'perusahaan'
  | 'bulanTagihan'
  | 'noInvoice'
  | 'noSts'
  | 'tglBayar'
  | 'namaBank'
  | 'totalPembayaran'
  | 'Selisih'
  | 'ket';

interface ColumnDef {
  key: SheetFieldKey;
  colLetter: string;
  label: string;
  type: 'text' | 'date' | 'number' | 'dropdown' | 'formula';
  widthClass: string;
  align?: 'left' | 'center' | 'right';
  placeholder?: string;
  required?: boolean;
  uppercase?: boolean;
}

const DEFAULT_ROW_COUNT = 10;

const BULAN_OPTIONS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const JENIS_PELAYANAN_OPTIONS = ['RAJAL', 'RANAP', 'LAIN LAIN'];

const COLUMNS: ColumnDef[] = [
  {
    key: 'subData',
    colLetter: 'A',
    label: 'SUB DATA',
    type: 'dropdown',
    widthClass: 'min-w-[230px]',
    placeholder: 'Otomatis dari perusahaan / pilih...',
    required: true,
  },
  {
    key: 'admissionDate',
    colLetter: 'B',
    label: 'ADMISSION_DATE',
    type: 'date',
    widthClass: 'min-w-[140px]',
    placeholder: 'YYYY-MM-DD',
    required: true,
  },
  {
    key: 'dischargeDate',
    colLetter: 'C',
    label: 'DISCHARGE_DATE',
    type: 'date',
    widthClass: 'min-w-[140px]',
    placeholder: 'YYYY-MM-DD',
  },
  {
    key: 'nama',
    colLetter: 'D',
    label: 'NAMA',
    type: 'text',
    widthClass: 'min-w-[200px]',
    placeholder: 'Nama lengkap pasien',
    required: true,
    uppercase: true,
  },
  {
    key: 'mrn',
    colLetter: 'E',
    label: 'MRN',
    type: 'text',
    widthClass: 'min-w-[105px]',
    placeholder: 'No. RM',
    required: true,
  },
  {
    key: 'jenisPelayanan',
    colLetter: 'F',
    label: 'Jenis pelayanan',
    type: 'dropdown',
    widthClass: 'min-w-[130px]',
    placeholder: 'RAJAL / RANAP',
    required: true,
    uppercase: true,
  },
  {
    key: 'jasaRsu',
    colLetter: 'G',
    label: 'JASA RSU',
    type: 'number',
    widthClass: 'min-w-[125px]',
    align: 'right',
    placeholder: '0',
  },
  {
    key: 'jasaPelayanan',
    colLetter: 'H',
    label: 'JASA PELAYANAN',
    type: 'number',
    widthClass: 'min-w-[135px]',
    align: 'right',
    placeholder: '0',
  },
  {
    key: 'rfs',
    colLetter: 'I',
    label: 'RFS',
    type: 'number',
    widthClass: 'min-w-[120px]',
    align: 'right',
    placeholder: '0',
  },
  {
    key: 'gizi',
    colLetter: 'J',
    label: 'GIZI',
    type: 'number',
    widthClass: 'min-w-[110px]',
    align: 'right',
    placeholder: '0',
  },
  {
    key: 'dmk',
    colLetter: 'K',
    label: 'DMK',
    type: 'number',
    widthClass: 'min-w-[105px]',
    align: 'right',
    placeholder: '0',
  },
  {
    key: 'TOTAL',
    colLetter: 'L',
    label: 'TOTAL',
    type: 'formula',
    widthClass: 'min-w-[140px]',
    align: 'right',
  },
  {
    key: 'perusahaan',
    colLetter: 'M',
    label: 'perusahaan',
    type: 'dropdown',
    widthClass: 'min-w-[170px]',
    placeholder: 'Pilih penjamin...',
    required: true,
  },
  {
    key: 'bulanTagihan',
    colLetter: 'N',
    label: 'Bulan tagihan',
    type: 'dropdown',
    widthClass: 'min-w-[130px]',
    placeholder: 'Bulan...',
  },
  {
    key: 'noInvoice',
    colLetter: 'O',
    label: 'no invoice',
    type: 'text',
    widthClass: 'min-w-[115px]',
    placeholder: 'No. Inv',
    required: true,
  },
];

let uidCounter = 0;
function nextUid(): string {
  uidCounter += 1;
  return `sheet_row_${Date.now()}_${uidCounter}`;
}

function createEmptyRow(): SheetRow {
  return {
    uid: nextUid(),
    subData: '',
    admissionDate: '',
    dischargeDate: '',
    nama: '',
    mrn: '',
    jenisPelayanan: '',
    jasaRsu: '',
    jasaPelayanan: '',
    rfs: '',
    gizi: '',
    dmk: '',
    perusahaan: '',
    bulanTagihan: '',
    noInvoice: '',
    noSts: '',
    tglBayar: '',
    namaBank: '',
    totalPembayaran: '',
    ket: '',
    ketManualOverride: false,
    subDataAutoFilled: false,
  };
}

function createEmptySheetRows(count = DEFAULT_ROW_COUNT): SheetRow[] {
  return Array.from({ length: count }, () => createEmptyRow());
}

function parseNumericInput(raw: string): number {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return 0;
  // Remove currency prefix and spaces
  let s = cleaned.replace(/rp/gi, '').replace(/\s+/g, '');
  // Indonesian format like "1.500.000" or "1.500.000,00"
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
    // US format like "1,500,000"
    s = s.replace(/,/g, '');
  } else {
    s = s.replace(/[^\d.-]/g, '');
  }
  const num = Number(s);
  return Number.isFinite(num) ? num : 0;
}

function computeRowTotals(row: SheetRow) {
  const jasaRsu = parseNumericInput(row.jasaRsu);
  const jasaPelayanan = parseNumericInput(row.jasaPelayanan);
  const rfs = parseNumericInput(row.rfs);
  const gizi = parseNumericInput(row.gizi);
  const dmk = parseNumericInput(row.dmk);
  const total = jasaRsu + jasaPelayanan + rfs + gizi + dmk;
  const bayar = parseNumericInput(row.totalPembayaran);
  const selisih = total - bayar;
  const autoKet = deriveStatusKet({
    TOTAL: total,
    'Total Pembayaran': bayar,
    Selisih: selisih,
    'no sts': row.noSts.trim(),
    'tgl pembayaran/rekening koran': row.tglBayar.trim(),
    'NAMA BANK': row.namaBank.trim(),
  });
  return {
    jasaRsu,
    jasaPelayanan,
    rfs,
    gizi,
    dmk,
    total,
    bayar,
    selisih,
    autoKet,
  };
}

function isRowEmpty(row: SheetRow): boolean {
  return !(
    row.subData.trim() ||
    row.admissionDate.trim() ||
    row.dischargeDate.trim() ||
    row.nama.trim() ||
    row.mrn.trim() ||
    row.jenisPelayanan.trim() ||
    row.jasaRsu.trim() ||
    row.jasaPelayanan.trim() ||
    row.rfs.trim() ||
    row.gizi.trim() ||
    row.dmk.trim() ||
    row.perusahaan.trim() ||
    row.bulanTagihan.trim() ||
    row.noInvoice.trim() ||
    row.noSts.trim() ||
    row.tglBayar.trim() ||
    row.namaBank.trim() ||
    row.totalPembayaran.trim() ||
    row.ket.trim()
  );
}

function inferIndonesianMonth(dateStr: string): string {
  const normalized = normalizeDateStr(dateStr);
  const match = normalized.match(/^\d{4}-(\d{2})-\d{2}$/);
  if (!match) return 'April';
  const monthIdx = Number(match[1]) - 1;
  return BULAN_OPTIONS[monthIdx] || 'April';
}

function getCellDisplayValue(row: SheetRow, key: SheetFieldKey): string {
  if (key === 'TOTAL') {
    if (isRowEmpty(row)) return '';
    return String(computeRowTotals(row).total);
  }
  if (key === 'Selisih') {
    if (isRowEmpty(row)) return '';
    return String(computeRowTotals(row).selisih);
  }
  return row[key];
}

function claimRecordToSheetRow(rec: ClaimRecord): SheetRow {
  return {
    uid: nextUid(),
    subData: rec['SUB DATA'] || '',
    admissionDate: normalizeDateStr(rec.ADMISSION_DATE),
    dischargeDate: normalizeDateStr(rec.DISCHARGE_DATE),
    nama: rec.NAMA || '',
    mrn: rec.MRN || '',
    jenisPelayanan: rec['Jenis pelayanan'] || 'RAJAL',
    jasaRsu: String(Number(rec['JASA RSU']) || 0),
    jasaPelayanan: String(Number(rec['JASA PELAYANAN']) || 0),
    rfs: String(Number(rec.RFS) || 0),
    gizi: String(Number(rec.GIZI) || 0),
    dmk: String(Number(rec.DMK) || 0),
    perusahaan: rec.perusahaan || '',
    bulanTagihan: rec['Bulan tagihan'] || '',
    noInvoice: rec['no invoice'] || '',
    noSts: hasFieldValue(rec['no sts']) ? String(rec['no sts']) : '',
    tglBayar: hasFieldValue(rec['tgl pembayaran/rekening koran'])
      ? normalizeDateStr(rec['tgl pembayaran/rekening koran'])
      : '',
    namaBank: hasFieldValue(rec['NAMA BANK']) ? String(rec['NAMA BANK']) : '',
    totalPembayaran: String(Number(rec['Total Pembayaran']) || 0),
    ket: rec.KET || deriveStatusKet(rec),
    ketManualOverride: true,
    subDataAutoFilled: false,
  };
}

function sheetRowToClaimRecord(row: SheetRow, recordNo: string): ClaimRecord {
  const { jasaRsu, jasaPelayanan, rfs, gizi, dmk, total, bayar, selisih, autoKet } =
    computeRowTotals(row);
  const adm = normalizeDateStr(row.admissionDate) || new Date().toISOString().slice(0, 10);
  const dis = normalizeDateStr(row.dischargeDate) || adm;
  const bulan = row.bulanTagihan.trim() || inferIndonesianMonth(adm);
  const pelayanan = row.jenisPelayanan.trim().toUpperCase() || 'RAJAL';

  return {
    NO: recordNo,
    'SUB DATA': row.subData.trim(),
    ADMISSION_DATE: adm,
    DISCHARGE_DATE: dis,
    NAMA: row.nama.trim().toUpperCase(),
    MRN: row.mrn.trim(),
    'Jenis pelayanan': pelayanan,
    'JASA RSU': jasaRsu,
    'JASA PELAYANAN': jasaPelayanan,
    RFS: rfs,
    GIZI: gizi,
    DMK: dmk,
    TOTAL: total,
    perusahaan: row.perusahaan.trim(),
    'Bulan tagihan': bulan,
    'no invoice': row.noInvoice.trim(),
    'no sts': row.noSts.trim(),
    'tgl pembayaran/rekening koran': normalizeDateStr(row.tglBayar.trim()),
    'NAMA BANK': row.namaBank.trim().toUpperCase(),
    'Total Pembayaran': bayar,
    Selisih: selisih,
    KET: row.ket.trim() || autoKet,
  };
}

function validateSheetRow(row: SheetRow): Partial<Record<SheetFieldKey, string>> {
  const errors: Partial<Record<SheetFieldKey, string>> = {};
  if (!row.subData.trim()) errors.subData = 'SUB DATA wajib diisi';
  if (!normalizeDateStr(row.admissionDate))
    errors.admissionDate = 'Tanggal masuk wajib diisi';
  if (!row.nama.trim()) errors.nama = 'Nama pasien wajib diisi';
  if (!row.mrn.trim()) errors.mrn = 'MRN wajib diisi';
  if (!row.perusahaan.trim()) errors.perusahaan = 'Penjamin wajib diisi';
  if (!row.noInvoice.trim()) errors.noInvoice = 'No. Invoice wajib diisi';
  return errors;
}

interface CellCoord {
  row: number;
  col: number;
}

interface CellRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

function normalizeRange(range: CellRange): CellRange {
  return {
    startRow: Math.min(range.startRow, range.endRow),
    endRow: Math.max(range.startRow, range.endRow),
    startCol: Math.min(range.startCol, range.endCol),
    endCol: Math.max(range.startCol, range.endCol),
  };
}

interface DropdownMenuState {
  rowIdx: number;
  colIdx: number;
  key: SheetFieldKey;
  rect: { top: number; left: number; width: number; bottom: number };
  showAll: boolean;
}

function normalizeMatchKey(val: string): string {
  return String(val || '').trim().replace(/\s+/g, ' ').toUpperCase();
}

function dedupePreserveOrder(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  values.forEach((raw) => {
    const clean = String(raw || '').trim();
    if (!clean || clean === '-') return;
    const key = clean.toUpperCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  });
  return result;
}

interface DropdownOptionItem {
  value: string;
  hint?: string;
  matched?: boolean;
}

export function InputDataPage({
  rawData,
  editingIndex,
  manualEntries,
  subDataOptions,
  perusahaanOptions,
  jaminanSubpendapatan = [],
  sheetUrl = '',
  onSyncJaminanDropdown,
  onAddPenjamin,
  onSubmitRecord,
  onSubmitBatchRecords,
  onCancelEdit,
  onStartEdit,
  onDeleteManual,
  onBackDashboard,
  onNotify,
  canNavigateDashboard = true,
  canDelete = true,
}: InputDataPageProps) {
  const [rows, setRows] = useState<SheetRow[]>(() => createEmptySheetRows());
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());
  const [activeCell, setActiveCell] = useState<CellCoord | null>({ row: 0, col: 0 });
  const [selectionRange, setSelectionRange] = useState<CellRange | null>({
    startRow: 0,
    startCol: 0,
    endRow: 0,
    endCol: 0,
  });
  const [isDraggingSelection, setIsDraggingSelection] = useState(false);

  const [validationMap, setValidationMap] = useState<
    Record<string, Partial<Record<SheetFieldKey, string>>>
  >({});
  const [validationBanner, setValidationBanner] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [showAddPenjamin, setShowAddPenjamin] = useState(false);
  const [newPenjaminDraft, setNewPenjaminDraft] = useState('');
  const [sessionPenjamins, setSessionPenjamins] = useState<string[]>([]);

  const [showSheetSyncBar, setShowSheetSyncBar] = useState(false);
  const [sheetUrlDraft, setSheetUrlDraft] = useState(sheetUrl);
  const [isSyncingDropdown, setIsSyncingDropdown] = useState(false);

  const [dropdownMenu, setDropdownMenu] = useState<DropdownMenuState | null>(null);
  const [dropdownHighlightIdx, setDropdownHighlightIdx] = useState<number>(0);
  const [editingCellKey, setEditingCellKey] = useState<string | null>(null);

  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const cellInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const formulaCellRefs = useRef<Record<string, HTMLTableCellElement | null>>({});
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const dropdownOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rowCountRef = useRef<number>(rows.length);
  rowCountRef.current = rows.length;

  useEffect(() => {
    setSheetUrlDraft(sheetUrl);
  }, [sheetUrl]);

  const isEditing = editingIndex >= 0 && editingIndex < rawData.length;
  const editingRow = isEditing ? rawData[editingIndex] : null;

  const emitToast = useCallback(
    (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
      if (onNotify) onNotify(msg, type);
    },
    [onNotify]
  );

  // Sync editingRow into sheet row 0 when editing from Dashboard/Riwayat
  useEffect(() => {
    if (editingRow) {
      setRows([claimRecordToSheetRow(editingRow)]);
      setSelectedRowIds(new Set());
      setValidationMap({});
      setValidationBanner('');
      setActiveCell({ row: 0, col: 0 });
      setSelectionRange({ startRow: 0, startCol: 0, endRow: 0, endCol: 0 });
    }
  }, [editingIndex, editingRow]);

  // Stop drag selection on global mouseup
  useEffect(() => {
    const handleMouseUp = () => setIsDraggingSelection(false);
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, []);

  // Close dropdown menu when clicking outside
  useEffect(() => {
    if (!dropdownMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (dropdownRef.current && target && dropdownRef.current.contains(target)) {
        return;
      }
      if (target?.closest('[data-dropdown-trigger="true"]')) {
        return;
      }
      const activeKey = `${dropdownMenu.rowIdx}:${dropdownMenu.colIdx}`;
      const activeEl = cellInputRefs.current[activeKey];
      if (activeEl && target && activeEl.contains(target)) {
        return;
      }
      setDropdownMenu(null);
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [dropdownMenu]);

  const hasSheetJaminanMaster = jaminanSubpendapatan.length > 0;

  const sheetMasterStats = useMemo(() => {
    const subDataList = dedupePreserveOrder(
      jaminanSubpendapatan.map((item) => item.subKategori)
    );
    const penjaminList = dedupePreserveOrder(
      jaminanSubpendapatan.map((item) => item.penjamin)
    );
    const layananList = dedupePreserveOrder([
      ...jaminanSubpendapatan
        .map((item) => item.jenisPelayanan || '')
        .filter(Boolean),
      ...JENIS_PELAYANAN_OPTIONS,
    ]);
    return {
      subDataList,
      penjaminList,
      layananList,
    };
  }, [jaminanSubpendapatan]);

  const effectiveSubDataOptions = useMemo(() => {
    if (hasSheetJaminanMaster && sheetMasterStats.subDataList.length > 0) {
      return sheetMasterStats.subDataList;
    }
    return subDataOptions;
  }, [hasSheetJaminanMaster, sheetMasterStats.subDataList, subDataOptions]);

  const effectivePenjaminOptions = useMemo(() => {
    if (hasSheetJaminanMaster && sheetMasterStats.penjaminList.length > 0) {
      return dedupePreserveOrder([
        ...sheetMasterStats.penjaminList,
        ...sessionPenjamins,
      ]);
    }
    return dedupePreserveOrder([...perusahaanOptions, ...sessionPenjamins]);
  }, [
    hasSheetJaminanMaster,
    sheetMasterStats.penjaminList,
    sessionPenjamins,
    perusahaanOptions,
  ]);

  const effectiveLayananOptions = useMemo(() => {
    if (hasSheetJaminanMaster && sheetMasterStats.layananList.length > 0) {
      return sheetMasterStats.layananList;
    }
    return JENIS_PELAYANAN_OPTIONS;
  }, [hasSheetJaminanMaster, sheetMasterStats.layananList]);

  const getDropdownOptions = useCallback(
    (key: SheetFieldKey): string[] => {
      switch (key) {
        case 'subData':
          return effectiveSubDataOptions;
        case 'jenisPelayanan':
          return effectiveLayananOptions;
        case 'perusahaan':
          return effectivePenjaminOptions;
        case 'bulanTagihan':
          return BULAN_OPTIONS;
        default:
          return [];
      }
    },
    [
      effectiveSubDataOptions,
      effectiveLayananOptions,
      effectivePenjaminOptions,
    ]
  );

  const resolveJaminanByPerusahaan = useCallback(
    (perusahaanVal: string, jenisPelayananVal?: string) => {
      if (!hasSheetJaminanMaster) return null;
      const penjKey = normalizeMatchKey(perusahaanVal);
      if (!penjKey) return null;

      const matches = jaminanSubpendapatan.filter(
        (item) =>
          normalizeMatchKey(item.penjamin) === penjKey &&
          item.subKategori.trim() !== ''
      );
      if (matches.length === 0) return null;

      const layananKey = normalizeMatchKey(jenisPelayananVal || '');
      const layananMatches = layananKey
        ? matches.filter(
            (item) => normalizeMatchKey(item.jenisPelayanan || '') === layananKey
          )
        : [];
      const candidates = layananMatches.length > 0 ? layananMatches : matches;

      const uniqueSubs = dedupePreserveOrder(candidates.map((c) => c.subKategori));
      if (uniqueSubs.length === 0) return null;

      const uniqueLayanan = dedupePreserveOrder(
        candidates.map((c) => c.jenisPelayanan || '').filter(Boolean)
      );

      return {
        canonicalPenjamin: candidates[0].penjamin.trim(),
        subKategori: uniqueSubs[0],
        allSubKategoris: uniqueSubs,
        uniqueLayanan,
      };
    },
    [hasSheetJaminanMaster, jaminanSubpendapatan]
  );

  const applyPerusahaanAutofill = useCallback(
    (
      row: SheetRow,
      options?: {
        allowOverwriteMismatch?: boolean;
        normalizePenjaminCasing?: boolean;
      }
    ): SheetRow => {
      if (!hasSheetJaminanMaster) return row;
      const { allowOverwriteMismatch = false, normalizePenjaminCasing = false } =
        options || {};

      let updated: SheetRow = { ...row };
      const penjRaw = updated.perusahaan.trim();

      if (!penjRaw) {
        if (updated.subDataAutoFilled) {
          updated.subData = '';
          updated.subDataAutoFilled = false;
        }
        if (!updated.ketManualOverride) {
          updated.ket = isRowEmpty(updated) ? '' : computeRowTotals(updated).autoKet;
        }
        return updated;
      }

      const resolved = resolveJaminanByPerusahaan(penjRaw, updated.jenisPelayanan);
      if (!resolved) {
        if (updated.subDataAutoFilled) {
          updated.subData = '';
          updated.subDataAutoFilled = false;
          if (!updated.ketManualOverride) {
            updated.ket = isRowEmpty(updated) ? '' : computeRowTotals(updated).autoKet;
          }
        }
        return updated;
      }

      if (normalizePenjaminCasing && resolved.canonicalPenjamin) {
        updated.perusahaan = resolved.canonicalPenjamin;
      }

      const currentSub = updated.subData.trim();
      const isCurrentSubValid =
        Boolean(currentSub) &&
        resolved.allSubKategoris.some(
          (s) => normalizeMatchKey(s) === normalizeMatchKey(currentSub)
        );

      if (
        !currentSub ||
        updated.subDataAutoFilled ||
        (allowOverwriteMismatch && !isCurrentSubValid)
      ) {
        updated.subData = resolved.subKategori;
        updated.subDataAutoFilled = true;
      }

      if (!updated.jenisPelayanan.trim() && resolved.uniqueLayanan.length === 1) {
        updated.jenisPelayanan = resolved.uniqueLayanan[0];
      }

      if (!updated.ketManualOverride) {
        updated.ket = isRowEmpty(updated) ? '' : computeRowTotals(updated).autoKet;
      }

      return updated;
    },
    [hasSheetJaminanMaster, resolveJaminanByPerusahaan]
  );

  // If JAMINAN_SUBPENDAPATAN finishes syncing after rows already have perusahaan, auto-fill empty/auto subData
  useEffect(() => {
    if (!hasSheetJaminanMaster) return;
    setRows((prev) => {
      let changed = false;
      const next = prev.map((row) => {
        if (!row.perusahaan.trim()) return row;
        if (row.subData.trim() && !row.subDataAutoFilled) return row;
        const filled = applyPerusahaanAutofill(row, {
          allowOverwriteMismatch: false,
          normalizePenjaminCasing: false,
        });
        if (
          filled.subData !== row.subData ||
          filled.subDataAutoFilled !== row.subDataAutoFilled ||
          filled.jenisPelayanan !== row.jenisPelayanan
        ) {
          changed = true;
          return filled;
        }
        return row;
      });
      return changed ? next : prev;
    });
  }, [hasSheetJaminanMaster, applyPerusahaanAutofill]);

  const applyValueToRow = useCallback(
    (row: SheetRow, key: SheetFieldKey, rawVal: string): SheetRow => {
      if (key === 'TOTAL' || key === 'Selisih') return row;
      let nextVal = rawVal;
      const colDef = COLUMNS.find((c) => c.key === key);

      if (colDef?.type === 'date') {
        nextVal = rawVal.trim() ? normalizeDateStr(rawVal.trim()) : '';
      } else if (colDef?.type === 'number') {
        if (!rawVal.trim()) {
          nextVal = '';
        } else {
          const parsed = parseNumericInput(rawVal);
          nextVal = String(parsed);
        }
      } else if (colDef?.uppercase) {
        nextVal = rawVal.toUpperCase();
      }

      let updated: SheetRow = {
        ...row,
        [key]: nextVal,
      };

      if (key === 'subData') {
        updated.subDataAutoFilled = false;
      } else if (key === 'perusahaan') {
        updated = applyPerusahaanAutofill(updated, {
          allowOverwriteMismatch: false,
          normalizePenjaminCasing: true,
        });
      } else if (key === 'jenisPelayanan' && updated.perusahaan.trim()) {
        updated = applyPerusahaanAutofill(updated, {
          allowOverwriteMismatch: false,
          normalizePenjaminCasing: false,
        });
      }

      if (key === 'ket') {
        updated.ketManualOverride = Boolean(nextVal.trim());
      } else if (!updated.ketManualOverride) {
        if (!isRowEmpty(updated)) {
          updated.ket = computeRowTotals(updated).autoKet;
        } else {
          updated.ket = '';
        }
      }

      return updated;
    },
    [applyPerusahaanAutofill]
  );

  const handleCellChange = (rowIdx: number, key: SheetFieldKey, rawVal: string) => {
    if (key === 'TOTAL' || key === 'Selisih') return;
    let didFillSubData = false;
    setRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== rowIdx) return row;
        let updated: SheetRow = { ...row, [key]: rawVal };
        if (key === 'subData') {
          updated.subDataAutoFilled = false;
        } else if (key === 'perusahaan') {
          updated = applyPerusahaanAutofill(updated, {
            allowOverwriteMismatch: true,
            normalizePenjaminCasing: false,
          });
          if (updated.subData.trim() && updated.subData !== row.subData) {
            didFillSubData = true;
          }
        } else if (key === 'jenisPelayanan' && updated.perusahaan.trim()) {
          updated = applyPerusahaanAutofill(updated, {
            allowOverwriteMismatch: false,
            normalizePenjaminCasing: false,
          });
          if (updated.subData.trim() && updated.subData !== row.subData) {
            didFillSubData = true;
          }
        }

        if (key === 'ket') {
          updated.ketManualOverride = Boolean(rawVal.trim());
        } else if (!updated.ketManualOverride) {
          updated.ket = isRowEmpty(updated) ? '' : computeRowTotals(updated).autoKet;
        }
        return updated;
      })
    );

    const rowUid = rows[rowIdx]?.uid;
    if (rowUid && validationMap[rowUid]) {
      setValidationMap((prev) => {
        const next = { ...prev };
        const rowErrs = { ...(next[rowUid] || {}) };
        let modified = false;
        if (rowErrs[key]) {
          delete rowErrs[key];
          modified = true;
        }
        if ((key === 'perusahaan' || didFillSubData) && rowErrs.subData) {
          delete rowErrs.subData;
          modified = true;
        }
        if (!modified) return prev;
        if (Object.keys(rowErrs).length === 0) delete next[rowUid];
        else next[rowUid] = rowErrs;
        return next;
      });
    }
    setConfirmClearAll(false);
  };

  const handleCellBlur = (rowIdx: number, key: SheetFieldKey) => {
    const colDef = COLUMNS.find((c) => c.key === key);
    if (!colDef) return;
    if (
      colDef.type === 'date' ||
      colDef.type === 'number' ||
      colDef.uppercase ||
      key === 'perusahaan'
    ) {
      setRows((prev) =>
        prev.map((row, idx) =>
          idx === rowIdx
            ? applyValueToRow(
                row,
                key,
                row[key as Exclude<SheetFieldKey, 'TOTAL' | 'Selisih'>]
              )
            : row
        )
      );
    }
  };

  const ensureCellVisible = useCallback((targetEl: HTMLElement | null) => {
    const container = gridContainerRef.current;
    if (!container || !targetEl) return;
    const td = targetEl.closest('td') || targetEl;
    const cRect = container.getBoundingClientRect();
    const tRect = td.getBoundingClientRect();
    const stickyLeftWidth = 88;
    const stickyHeaderHeight = 64;

    if (tRect.left < cRect.left + stickyLeftWidth) {
      container.scrollLeft -= cRect.left + stickyLeftWidth - tRect.left + 8;
    } else if (tRect.right > cRect.right) {
      container.scrollLeft += tRect.right - cRect.right + 8;
    }

    if (tRect.top < cRect.top + stickyHeaderHeight) {
      container.scrollTop -= cRect.top + stickyHeaderHeight - tRect.top + 4;
    } else if (tRect.bottom > cRect.bottom) {
      container.scrollTop += tRect.bottom - cRect.bottom + 4;
    }
  }, []);

  const focusCell = useCallback(
    (
      rowIdx: number,
      colIdx: number,
      extendRange = false,
      keepEditMode = false
    ) => {
      const maxRow = Math.max(0, rowCountRef.current - 1);
      const clampedRow = Math.max(0, Math.min(maxRow, rowIdx));
      const clampedCol = Math.max(0, Math.min(COLUMNS.length - 1, colIdx));
      setActiveCell({ row: clampedRow, col: clampedCol });
      if (!keepEditMode) {
        setEditingCellKey(null);
      }

      if (extendRange) {
        setSelectionRange((prev) =>
          prev
            ? { ...prev, endRow: clampedRow, endCol: clampedCol }
            : {
                startRow: clampedRow,
                startCol: clampedCol,
                endRow: clampedRow,
                endCol: clampedCol,
              }
        );
      } else {
        setSelectionRange({
          startRow: clampedRow,
          startCol: clampedCol,
          endRow: clampedRow,
          endCol: clampedCol,
        });
      }

      const key = `${clampedRow}:${clampedCol}`;
      const targetEl =
        cellInputRefs.current[key] || formulaCellRefs.current[key];
      if (targetEl) {
        targetEl.focus({ preventScroll: true });
        ensureCellVisible(targetEl);
      }
    },
    [ensureCellVisible]
  );

  const openDropdownForCell = (
    rowIdx: number,
    colIdx: number,
    key: SheetFieldKey,
    showAll = true
  ) => {
    const el = cellInputRefs.current[`${rowIdx}:${colIdx}`];
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setDropdownHighlightIdx(0);
    setDropdownMenu({
      rowIdx,
      colIdx,
      key,
      rect: {
        top: rect.top,
        left: rect.left,
        width: Math.max(rect.width, 210),
        bottom: rect.bottom,
      },
      showAll,
    });
  };

  // Build TSV text for Copy/Cut
  const getSelectionTsvAndTargets = useCallback((): {
    tsv: string;
    clearMode: 'range' | 'rows' | 'none';
    normRange: CellRange | null;
  } => {
    // Priority 1: Multi-cell range (> 1 cell)
    if (selectionRange) {
      const norm = normalizeRange(selectionRange);
      const isMultiCell =
        norm.startRow !== norm.endRow || norm.startCol !== norm.endCol;
      if (isMultiCell) {
        const lines: string[] = [];
        for (let r = norm.startRow; r <= norm.endRow; r += 1) {
          const rowObj = rows[r];
          if (!rowObj) continue;
          const cells: string[] = [];
          for (let c = norm.startCol; c <= norm.endCol; c += 1) {
            const colDef = COLUMNS[c];
            cells.push(getCellDisplayValue(rowObj, colDef.key));
          }
          lines.push(cells.join('\t'));
        }
        return { tsv: lines.join('\n'), clearMode: 'range', normRange: norm };
      }
    }

    // Priority 2: Checked rows (if any rows are checked and only 1 cell is focused)
    if (selectedRowIds.size > 0) {
      const checkedRows = rows.filter((r) => selectedRowIds.has(r.uid));
      const lines = checkedRows.map((rowObj) =>
        COLUMNS.map((colDef) => getCellDisplayValue(rowObj, colDef.key)).join('\t')
      );
      return { tsv: lines.join('\n'), clearMode: 'rows', normRange: null };
    }

    // Priority 3: Active single cell
    if (activeCell && rows[activeCell.row]) {
      const colDef = COLUMNS[activeCell.col];
      return {
        tsv: getCellDisplayValue(rows[activeCell.row], colDef.key),
        clearMode: 'range',
        normRange: {
          startRow: activeCell.row,
          startCol: activeCell.col,
          endRow: activeCell.row,
          endCol: activeCell.col,
        },
      };
    }

    return { tsv: '', clearMode: 'none', normRange: null };
  }, [selectionRange, selectedRowIds, rows, activeCell]);

  const clearTargets = useCallback(
    (clearMode: 'range' | 'rows' | 'none', normRange: CellRange | null) => {
      if (clearMode === 'rows' && selectedRowIds.size > 0) {
        setRows((prev) =>
          prev.map((r) =>
            selectedRowIds.has(r.uid) ? { ...createEmptyRow(), uid: r.uid } : r
          )
        );
        return;
      }
      if (clearMode === 'range' && normRange) {
        setRows((prev) =>
          prev.map((row, rIdx) => {
            if (rIdx < normRange.startRow || rIdx > normRange.endRow) return row;
            let nextRow = { ...row };
            for (let c = normRange.startCol; c <= normRange.endCol; c += 1) {
              const colDef = COLUMNS[c];
              if (!colDef || colDef.type === 'formula') continue;
              nextRow = applyValueToRow(nextRow, colDef.key, '');
            }
            return nextRow;
          })
        );
      }
    },
    [selectedRowIds, applyValueToRow]
  );

  const applyPastedText = useCallback(
    (rawText: string) => {
      if (!rawText) return;
      // Normalize line endings and remove single trailing empty line added by Excel
      const normalizedText = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const rawLines = normalizedText.split('\n');
      if (rawLines.length > 1 && rawLines[rawLines.length - 1] === '') {
        rawLines.pop();
      }
      const grid = rawLines.map((line) => line.split('\t'));
      const isSingleCellValue = grid.length === 1 && grid[0].length === 1;

      // If pasting a single value across a multi-cell selection, fill every cell in the selection
      if (isSingleCellValue && selectionRange) {
        const norm = normalizeRange(selectionRange);
        const isMulti = norm.startRow !== norm.endRow || norm.startCol !== norm.endCol;
        if (isMulti) {
          const val = grid[0][0];
          setRows((prev) =>
            prev.map((row, rIdx) => {
              if (rIdx < norm.startRow || rIdx > norm.endRow) return row;
              let nextRow = { ...row };
              for (let c = norm.startCol; c <= norm.endCol; c += 1) {
                const colDef = COLUMNS[c];
                if (!colDef || colDef.type === 'formula') continue;
                nextRow = applyValueToRow(nextRow, colDef.key, val);
              }
              return nextRow;
            })
          );
          emitToast('Nilai ditempel ke seluruh sel terpilih.', 'success');
          return;
        }
      }

      const startRow = activeCell?.row ?? 0;
      const startCol = activeCell?.col ?? 0;

      setRows((prev) => {
        const neededRows = isEditing
          ? prev.length
          : Math.max(prev.length, startRow + grid.length);
        const next = [...prev];
        while (next.length < neededRows) {
          next.push(createEmptyRow());
        }

        grid.forEach((cols, rOffset) => {
          const targetRowIdx = startRow + rOffset;
          if (targetRowIdx >= next.length) return;
          let updatedRow = { ...next[targetRowIdx] };

          cols.forEach((cellVal, cOffset) => {
            const targetColIdx = startCol + cOffset;
            if (targetColIdx >= COLUMNS.length) return;
            const colDef = COLUMNS[targetColIdx];
            if (!colDef || colDef.type === 'formula') return;
            updatedRow = applyValueToRow(updatedRow, colDef.key, cellVal);
          });

          next[targetRowIdx] = updatedRow;
        });

        return next;
      });

      const endRow = isEditing
        ? Math.min(rows.length - 1, startRow + grid.length - 1)
        : startRow + grid.length - 1;
      const maxWidth = Math.max(...grid.map((g) => g.length));
      const endCol = Math.min(COLUMNS.length - 1, startCol + maxWidth - 1);
      setSelectionRange({ startRow, startCol, endRow, endCol });
      setValidationMap({});
      setValidationBanner('');
      emitToast(
        `Berhasil menempel ${grid.length} baris × ${maxWidth} kolom ke sheet.`,
        'success'
      );
    },
    [activeCell, selectionRange, rows.length, isEditing, emitToast, applyValueToRow]
  );

  const handleContainerCopy = (e: ReactClipboardEvent<HTMLDivElement>) => {
    const activeEl = document.activeElement as HTMLInputElement | null;
    const hasTextSelectionInInput =
      activeEl &&
      activeEl.tagName === 'INPUT' &&
      activeEl.selectionStart !== null &&
      activeEl.selectionEnd !== null &&
      activeEl.selectionStart !== activeEl.selectionEnd;

    const norm = selectionRange ? normalizeRange(selectionRange) : null;
    const isMultiCellSelected =
      norm !== null && (norm.startRow !== norm.endRow || norm.startCol !== norm.endCol);

    if (hasTextSelectionInInput && !isMultiCellSelected && selectedRowIds.size === 0) {
      return; // allow native partial text copy inside cell
    }

    const { tsv } = getSelectionTsvAndTargets();
    if (!tsv) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', tsv);
    emitToast('Data sel disalin ke clipboard.', 'info');
  };

  const handleContainerCut = (e: ReactClipboardEvent<HTMLDivElement>) => {
    const activeEl = document.activeElement as HTMLInputElement | null;
    const hasTextSelectionInInput =
      activeEl &&
      activeEl.tagName === 'INPUT' &&
      activeEl.selectionStart !== null &&
      activeEl.selectionEnd !== null &&
      activeEl.selectionStart !== activeEl.selectionEnd;

    const norm = selectionRange ? normalizeRange(selectionRange) : null;
    const isMultiCellSelected =
      norm !== null && (norm.startRow !== norm.endRow || norm.startCol !== norm.endCol);

    if (hasTextSelectionInInput && !isMultiCellSelected && selectedRowIds.size === 0) {
      return; // allow native partial text cut inside cell
    }

    const { tsv, clearMode, normRange } = getSelectionTsvAndTargets();
    if (!tsv) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', tsv);
    clearTargets(clearMode, normRange);
    emitToast('Data sel dipotong (Cut) ke clipboard.', 'info');
  };

  const handleContainerPaste = (e: ReactClipboardEvent<HTMLDivElement>) => {
    const text = e.clipboardData.getData('text/plain');
    if (!text) return;

    const hasTabular = text.includes('\t') || text.includes('\n');
    const norm = selectionRange ? normalizeRange(selectionRange) : null;
    const isMultiCellSelected =
      norm !== null && (norm.startRow !== norm.endRow || norm.startCol !== norm.endCol);

    if (hasTabular || isMultiCellSelected) {
      e.preventDefault();
      applyPastedText(text);
    }
  };

  const handleToolbarCopy = async () => {
    const { tsv } = getSelectionTsvAndTargets();
    if (!tsv) {
      emitToast('Pilih sel atau centang baris terlebih dahulu untuk menyalin.', 'info');
      return;
    }
    try {
      await navigator.clipboard.writeText(tsv);
      emitToast('Data berhasil disalin ke clipboard (siap paste ke Excel/sheet).', 'success');
    } catch {
      emitToast('Gunakan Ctrl+C / Cmd+C langsung pada sel untuk menyalin.', 'info');
    }
  };

  const handleToolbarCut = async () => {
    const { tsv, clearMode, normRange } = getSelectionTsvAndTargets();
    if (!tsv) {
      emitToast('Pilih sel atau centang baris terlebih dahulu untuk Cut.', 'info');
      return;
    }
    try {
      await navigator.clipboard.writeText(tsv);
    } catch {
      // still clear locally if clipboard permission denied
    }
    clearTargets(clearMode, normRange);
    emitToast('Data dipotong (Cut).', 'info');
  };

  const handleToolbarPaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        emitToast('Clipboard kosong.', 'info');
        return;
      }
      applyPastedText(text);
    } catch {
      emitToast('Klik salah satu sel lalu tekan Ctrl+V / Cmd+V untuk menempel data.', 'info');
    }
  };

  const toggleSelectRow = (uid: string) => {
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  const allSelected =
    rows.length > 0 && rows.every((r) => selectedRowIds.has(r.uid));

  const toggleSelectAllRows = () => {
    if (allSelected) {
      setSelectedRowIds(new Set());
    } else {
      setSelectedRowIds(new Set(rows.map((r) => r.uid)));
    }
  };

  const handleAddRows = (count: number) => {
    setRows((prev) => [...prev, ...createEmptySheetRows(count)]);
  };

  const handleDeleteSelectedRows = () => {
    if (selectedRowIds.size === 0) return;
    setRows((prev) => {
      const remaining = prev.filter((r) => !selectedRowIds.has(r.uid));
      const minCount = isEditing ? 1 : DEFAULT_ROW_COUNT;
      while (remaining.length < minCount) {
        remaining.push(createEmptyRow());
      }
      return remaining;
    });
    setValidationMap((prev) => {
      const next = { ...prev };
      selectedRowIds.forEach((uid) => delete next[uid]);
      return next;
    });
    const removedCount = selectedRowIds.size;
    setSelectedRowIds(new Set());
    setValidationBanner('');
    emitToast(`${removedCount} baris terpilih dihapus dari sheet.`, 'info');
  };

  const handleClearAllInputs = () => {
    const hasFilled = rows.some((r) => !isRowEmpty(r));
    if (hasFilled && !confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    if (isEditing) {
      onCancelEdit();
    }
    setRows(createEmptySheetRows(DEFAULT_ROW_COUNT));
    setSelectedRowIds(new Set());
    setValidationMap({});
    setValidationBanner('');
    setConfirmClearAll(false);
    setEditingCellKey(null);
    setActiveCell({ row: 0, col: 0 });
    setSelectionRange({ startRow: 0, startCol: 0, endRow: 0, endCol: 0 });
    emitToast('Semua inputan pada sheet telah dikosongkan.', 'info');
  };

  const saveRowsToDatabase = (targetRows: SheetRow[], mode: 'all' | 'selected') => {
    if (isEditing && editingRow) {
      const row = rows[0];
      if (!row || isRowEmpty(row)) {
        setValidationBanner('Data transaksi pada baris 1 masih kosong.');
        return;
      }
      const errs = validateSheetRow(row);
      if (Object.keys(errs).length > 0) {
        setValidationMap({ [row.uid]: errs });
        setValidationBanner(
          `Baris 1 belum lengkap: ${Object.values(errs).join(', ')}.`
        );
        return;
      }
      const updatedRecord = sheetRowToClaimRecord(row, editingRow.NO);
      onSubmitRecord(updatedRecord, editingIndex, true);
      setRows(createEmptySheetRows(DEFAULT_ROW_COUNT));
      setSelectedRowIds(new Set());
      setValidationMap({});
      setValidationBanner('');
      return;
    }

    const nonEmptyRows = targetRows
      .map((row) => ({
        row,
        sheetRowNum: rows.indexOf(row) + 1,
      }))
      .filter(({ row }) => !isRowEmpty(row));

    if (nonEmptyRows.length === 0) {
      const msg =
        mode === 'selected'
          ? 'Baris yang dicentang masih kosong. Isi data terlebih dahulu sebelum menyimpan.'
          : 'Belum ada data yang diisi pada sheet. Isi minimal 1 baris untuk disimpan.';
      setValidationBanner(msg);
      emitToast(msg, 'error');
      return;
    }

    const nextErrMap: Record<string, Partial<Record<SheetFieldKey, string>>> = {};
    const errorMessages: string[] = [];

    nonEmptyRows.forEach(({ row, sheetRowNum }) => {
      const errs = validateSheetRow(row);
      if (Object.keys(errs).length > 0) {
        nextErrMap[row.uid] = errs;
        errorMessages.push(
          `Baris ${sheetRowNum}: ${Object.values(errs).join(', ')}`
        );
      }
    });

    if (errorMessages.length > 0) {
      setValidationMap(nextErrMap);
      const summary =
        errorMessages.length <= 2
          ? errorMessages.join(' | ')
          : `${errorMessages[0]} (dan ${errorMessages.length - 1} baris lainnya belum lengkap)`;
      setValidationBanner(summary);
      emitToast('Lengkapi kolom wajib yang ditandai merah pada sheet.', 'error');
      return;
    }

    const startNo = rawData.reduce(
      (max, r) => Math.max(max, Number(r.NO) || 0),
      0
    );
    const recordsToSave = nonEmptyRows.map(({ row }, i) =>
      sheetRowToClaimRecord(row, String(startNo + i + 1))
    );

    if (onSubmitBatchRecords) {
      onSubmitBatchRecords(recordsToSave);
    } else {
      recordsToSave.forEach((rec) => onSubmitRecord(rec, -1, false));
    }

    // Clear saved rows and reset sheet to empty if all data saved
    if (mode === 'all') {
      setRows(createEmptySheetRows(DEFAULT_ROW_COUNT));
      setSelectedRowIds(new Set());
    } else {
      const savedIds = new Set(nonEmptyRows.map((x) => x.row.uid));
      setRows((prev) => {
        const remaining = prev.filter(
          (r) => !savedIds.has(r.uid) && !isRowEmpty(r)
        );
        while (remaining.length < DEFAULT_ROW_COUNT) {
          remaining.push(createEmptyRow());
        }
        return remaining;
      });
      setSelectedRowIds(new Set());
    }

    setValidationMap({});
    setValidationBanner('');
    setConfirmClearAll(false);
    setEditingCellKey(null);
    setActiveCell({ row: 0, col: 0 });
    setSelectionRange({ startRow: 0, startCol: 0, endRow: 0, endCol: 0 });
  };

  // Summary across filled rows
  const sheetStats = useMemo(() => {
    const filled = rows.filter((r) => !isRowEmpty(r));
    let totalTagihan = 0;
    let totalBayar = 0;
    filled.forEach((r) => {
      const calc = computeRowTotals(r);
      totalTagihan += calc.total;
      totalBayar += calc.bayar;
    });
    return {
      filledCount: filled.length,
      totalTagihan,
      totalBayar,
      totalSelisih: totalTagihan - totalBayar,
    };
  }, [rows]);

  const activeCellInfo = useMemo(() => {
    if (!activeCell) return { refLabel: '-', colLabel: 'Pilih sel', formulaText: '' };
    const colDef = COLUMNS[activeCell.col];
    const rowNum = activeCell.row + 1;
    const norm = selectionRange ? normalizeRange(selectionRange) : null;
    const isMulti =
      norm && (norm.startRow !== norm.endRow || norm.startCol !== norm.endCol);
    const refLabel = isMulti
      ? `${COLUMNS[norm.startCol].colLetter}${norm.startRow + 1}:${COLUMNS[norm.endCol].colLetter}${norm.endRow + 1}`
      : `${colDef.colLetter}${rowNum}`;
    const rowObj = rows[activeCell.row];
    let formulaText = '';
    if (rowObj && colDef) {
      if (colDef.key === 'TOTAL') {
        formulaText = `=SUM(G${rowNum}:K${rowNum}) -> ${formatRupiah(computeRowTotals(rowObj).total)}`;
      } else if (colDef.key === 'Selisih') {
        formulaText = `=L${rowNum}-S${rowNum} -> ${formatRupiah(computeRowTotals(rowObj).selisih)}`;
      } else {
        formulaText = getCellDisplayValue(rowObj, colDef.key);
      }
    }
    return {
      refLabel,
      colLabel: colDef?.label || '',
      formulaText,
    };
  }, [activeCell, selectionRange, rows]);

  const normSelection = selectionRange ? normalizeRange(selectionRange) : null;

  const activeDropdownOptions = useMemo((): DropdownOptionItem[] => {
    if (!dropdownMenu) return [];
    const baseOpts = getDropdownOptions(dropdownMenu.key);
    const currentRow = rows[dropdownMenu.rowIdx];
    const query =
      !dropdownMenu.showAll && currentRow
        ? String(
            currentRow[dropdownMenu.key as Exclude<SheetFieldKey, 'TOTAL' | 'Selisih'>] || ''
          )
            .trim()
            .toLowerCase()
        : '';

    const rawFiltered = query
      ? baseOpts.filter((o) => o.toLowerCase().includes(query))
      : baseOpts;
    const candidateValues = rawFiltered.length > 0 ? rawFiltered : baseOpts;

    if (!hasSheetJaminanMaster || !currentRow) {
      return candidateValues.map((value) => ({ value }));
    }

    if (dropdownMenu.key === 'subData') {
      const selectedPenjaminKey = normalizeMatchKey(currentRow.perusahaan);
      const mapped = candidateValues.map((subVal) => {
        const subKey = normalizeMatchKey(subVal);
        const linkedPenjamins = dedupePreserveOrder(
          jaminanSubpendapatan
            .filter((item) => normalizeMatchKey(item.subKategori) === subKey)
            .map((item) => item.penjamin)
        );
        const isMatched =
          Boolean(selectedPenjaminKey) &&
          linkedPenjamins.some(
            (p) => normalizeMatchKey(p) === selectedPenjaminKey
          );
        const hint =
          linkedPenjamins.length > 0
            ? `Penjamin: ${linkedPenjamins.join(', ')}`
            : undefined;
        return {
          value: subVal,
          hint,
          matched: isMatched,
        };
      });

      if (selectedPenjaminKey) {
        return [
          ...mapped.filter((m) => m.matched),
          ...mapped.filter((m) => !m.matched),
        ];
      }
      return mapped;
    }

    if (dropdownMenu.key === 'perusahaan') {
      const selectedSubKey = normalizeMatchKey(currentRow.subData);
      const mapped = candidateValues.map((penjVal) => {
        const penjKey = normalizeMatchKey(penjVal);
        const linkedSubs = dedupePreserveOrder(
          jaminanSubpendapatan
            .filter((item) => normalizeMatchKey(item.penjamin) === penjKey)
            .map((item) => item.subKategori)
        );
        const isMatched =
          Boolean(selectedSubKey) &&
          linkedSubs.some((s) => normalizeMatchKey(s) === selectedSubKey);
        const hint =
          linkedSubs.length === 1
            ? linkedSubs[0]
            : linkedSubs.length > 1
            ? `${linkedSubs[0]} (+${linkedSubs.length - 1} lainnya)`
            : undefined;
        return {
          value: penjVal,
          hint,
          matched: isMatched,
        };
      });

      if (selectedSubKey) {
        return [
          ...mapped.filter((m) => m.matched),
          ...mapped.filter((m) => !m.matched),
        ];
      }
      return mapped;
    }

    return candidateValues.map((value) => ({ value }));
  }, [dropdownMenu, getDropdownOptions, rows, hasSheetJaminanMaster, jaminanSubpendapatan]);

  const handleSelectDropdownValue = useCallback(
    (rowIdx: number, colIdx: number, key: SheetFieldKey, selectedValue: string) => {
      if (key === 'TOTAL' || key === 'Selisih') return;

      setRows((prev) =>
        prev.map((row, idx) => {
          if (idx !== rowIdx) return row;
          let updated: SheetRow = { ...row, [key]: selectedValue };

          if (key === 'subData') {
            updated.subDataAutoFilled = false;
          }

          if (hasSheetJaminanMaster) {
            const valKey = normalizeMatchKey(selectedValue);
            if (key === 'subData') {
              const matching = jaminanSubpendapatan.filter(
                (item) => normalizeMatchKey(item.subKategori) === valKey
              );
              const uniquePenjamins = dedupePreserveOrder(
                matching.map((m) => m.penjamin)
              );
              if (!updated.perusahaan.trim() && uniquePenjamins.length === 1) {
                updated.perusahaan = uniquePenjamins[0];
              }
              const uniqueLayanan = dedupePreserveOrder(
                matching.map((m) => m.jenisPelayanan || '').filter(Boolean)
              );
              if (!updated.jenisPelayanan.trim() && uniqueLayanan.length === 1) {
                updated.jenisPelayanan = uniqueLayanan[0];
              }
            } else if (key === 'perusahaan') {
              updated = applyPerusahaanAutofill(updated, {
                allowOverwriteMismatch: true,
                normalizePenjaminCasing: true,
              });
            } else if (key === 'jenisPelayanan' && updated.perusahaan.trim()) {
              updated = applyPerusahaanAutofill(updated, {
                allowOverwriteMismatch: false,
                normalizePenjaminCasing: false,
              });
            }
          }

          if (key === 'ket') {
            updated.ketManualOverride = Boolean(selectedValue.trim());
          } else if (!updated.ketManualOverride) {
            updated.ket = isRowEmpty(updated) ? '' : computeRowTotals(updated).autoKet;
          }
          return updated;
        })
      );

      const rowUid = rows[rowIdx]?.uid;
      if (rowUid && validationMap[rowUid]) {
        setValidationMap((prev) => {
          const next = { ...prev };
          const rowErrs = { ...(next[rowUid] || {}) };
          delete rowErrs[key];
          if (key === 'subData') delete rowErrs.perusahaan;
          if (key === 'perusahaan') delete rowErrs.subData;
          if (Object.keys(rowErrs).length === 0) delete next[rowUid];
          else next[rowUid] = rowErrs;
          return next;
        });
      }

      setConfirmClearAll(false);
      setDropdownMenu(null);
      focusCell(rowIdx, colIdx);
    },
    [
      hasSheetJaminanMaster,
      jaminanSubpendapatan,
      rows,
      validationMap,
      applyPerusahaanAutofill,
      focusCell,
    ]
  );

  // Keep dropdown highlight index valid and visible while filtering/navigating
  useEffect(() => {
    if (!dropdownMenu) return;
    if (activeDropdownOptions.length === 0) {
      setDropdownHighlightIdx(0);
      return;
    }
    setDropdownHighlightIdx((prev) =>
      Math.max(0, Math.min(activeDropdownOptions.length - 1, prev))
    );
  }, [dropdownMenu, activeDropdownOptions.length]);

  useEffect(() => {
    if (!dropdownMenu) return;
    const optBtn = dropdownOptionRefs.current[dropdownHighlightIdx];
    if (optBtn) {
      optBtn.scrollIntoView({ block: 'nearest' });
    }
  }, [dropdownMenu, dropdownHighlightIdx]);

  const handleCellKeyDown = (
    e: ReactKeyboardEvent<HTMLInputElement | HTMLTableCellElement>,
    rowIdx: number,
    colIdx: number,
    colDef: ColumnDef
  ) => {
    const cellKey = `${rowIdx}:${colIdx}`;
    const isDropdownOpenForCell =
      dropdownMenu !== null &&
      dropdownMenu.rowIdx === rowIdx &&
      dropdownMenu.colIdx === colIdx;

    // 1. Handle keyboard navigation when Dropdown Menu is open
    if (isDropdownOpenForCell && activeDropdownOptions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setDropdownHighlightIdx(
          (prev) => (prev + 1) % activeDropdownOptions.length
        );
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setDropdownHighlightIdx(
          (prev) =>
            (prev - 1 + activeDropdownOptions.length) %
            activeDropdownOptions.length
        );
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const chosen =
          activeDropdownOptions[dropdownHighlightIdx] ??
          activeDropdownOptions[0];
        if (chosen) {
          handleSelectDropdownValue(rowIdx, colIdx, colDef.key, chosen.value);
        } else {
          setDropdownMenu(null);
        }
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const chosen =
          activeDropdownOptions[dropdownHighlightIdx] ??
          activeDropdownOptions[0];
        if (chosen) {
          handleSelectDropdownValue(rowIdx, colIdx, colDef.key, chosen.value);
        } else {
          setDropdownMenu(null);
        }
        if (e.shiftKey) {
          if (colIdx > 0) focusCell(rowIdx, colIdx - 1);
          else if (rowIdx > 0) focusCell(rowIdx - 1, COLUMNS.length - 1);
        } else if (colIdx < COLUMNS.length - 1) {
          focusCell(rowIdx, colIdx + 1);
        } else if (rowIdx < rows.length - 1) {
          focusCell(rowIdx + 1, 0);
        } else if (!isEditing) {
          setRows((prev) => [...prev, createEmptyRow()]);
          setTimeout(() => focusCell(rowIdx + 1, 0), 0);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setDropdownMenu(null);
        setEditingCellKey(null);
        return;
      }
    }

    // 2. Open dropdown with Alt+ArrowDown or F4
    if (
      ((e.altKey && e.key === 'ArrowDown') || e.key === 'F4') &&
      colDef.type === 'dropdown'
    ) {
      e.preventDefault();
      openDropdownForCell(rowIdx, colIdx, colDef.key, true);
      return;
    }

    // 3. F2 toggles text edit mode on non-formula cells
    if (e.key === 'F2' && colDef.type !== 'formula') {
      e.preventDefault();
      setDropdownMenu(null);
      if (editingCellKey === cellKey) {
        setEditingCellKey(null);
      } else {
        setEditingCellKey(cellKey);
        const inputEl = cellInputRefs.current[cellKey];
        if (inputEl) {
          const len = inputEl.value.length;
          inputEl.setSelectionRange(len, len);
        }
      }
      return;
    }

    // 4. Escape exits edit mode or clears multi-cell selection
    if (e.key === 'Escape') {
      e.preventDefault();
      if (dropdownMenu) {
        setDropdownMenu(null);
      } else if (editingCellKey === cellKey) {
        setEditingCellKey(null);
      } else {
        setSelectionRange({
          startRow: rowIdx,
          startCol: colIdx,
          endRow: rowIdx,
          endCol: colIdx,
        });
      }
      return;
    }

    // 5. Tab / Shift+Tab moves horizontally across cells (wraps across rows)
    if (e.key === 'Tab') {
      e.preventDefault();
      setDropdownMenu(null);
      if (e.shiftKey) {
        if (colIdx > 0) {
          focusCell(rowIdx, colIdx - 1);
        } else if (rowIdx > 0) {
          focusCell(rowIdx - 1, COLUMNS.length - 1);
        }
      } else if (colIdx < COLUMNS.length - 1) {
        focusCell(rowIdx, colIdx + 1);
      } else if (rowIdx < rows.length - 1) {
        focusCell(rowIdx + 1, 0);
      } else if (!isEditing) {
        setRows((prev) => [...prev, createEmptyRow()]);
        setTimeout(() => focusCell(rowIdx + 1, 0), 0);
      }
      return;
    }

    // 6. Enter / Shift+Enter moves down / up (auto-adds row at bottom)
    if (e.key === 'Enter') {
      e.preventDefault();
      setDropdownMenu(null);
      if (e.shiftKey) {
        focusCell(rowIdx - 1, colIdx);
      } else if (rowIdx === rows.length - 1 && !isEditing) {
        setRows((prev) => [...prev, createEmptyRow()]);
        setTimeout(() => focusCell(rowIdx + 1, colIdx), 0);
      } else {
        focusCell(rowIdx + 1, colIdx);
      }
      return;
    }

    // 7. Vertical arrows
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDropdownMenu(null);
      focusCell(rowIdx + 1, colIdx, e.shiftKey);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDropdownMenu(null);
      focusCell(rowIdx - 1, colIdx, e.shiftKey);
      return;
    }

    const isActivelyEditingText = editingCellKey === cellKey;
    const inputTarget =
      e.currentTarget instanceof HTMLInputElement ? e.currentTarget : null;

    // 8. Horizontal arrows (immediate in navigation mode, or at text boundaries while editing)
    if (e.key === 'ArrowLeft') {
      if (colDef.type === 'formula' || e.shiftKey || e.ctrlKey || e.metaKey) {
        e.preventDefault();
        setDropdownMenu(null);
        const targetCol =
          (e.ctrlKey || e.metaKey) && !e.shiftKey ? 0 : colIdx - 1;
        focusCell(rowIdx, targetCol, e.shiftKey);
        return;
      }
      if (inputTarget) {
        const valLen = inputTarget.value.length;
        const selStart = inputTarget.selectionStart ?? 0;
        const selEnd = inputTarget.selectionEnd ?? 0;
        const atStart = selStart === 0 && selEnd === 0;
        if (!isActivelyEditingText || valLen === 0 || atStart) {
          e.preventDefault();
          setDropdownMenu(null);
          focusCell(rowIdx, colIdx - 1);
        }
      }
      return;
    }

    if (e.key === 'ArrowRight') {
      if (colDef.type === 'formula' || e.shiftKey || e.ctrlKey || e.metaKey) {
        e.preventDefault();
        setDropdownMenu(null);
        const targetCol =
          (e.ctrlKey || e.metaKey) && !e.shiftKey
            ? COLUMNS.length - 1
            : colIdx + 1;
        focusCell(rowIdx, targetCol, e.shiftKey);
        return;
      }
      if (inputTarget) {
        const valLen = inputTarget.value.length;
        const selStart = inputTarget.selectionStart ?? 0;
        const selEnd = inputTarget.selectionEnd ?? 0;
        const atEnd = selStart === valLen && selEnd === valLen;
        if (!isActivelyEditingText || valLen === 0 || atEnd) {
          e.preventDefault();
          setDropdownMenu(null);
          focusCell(rowIdx, colIdx + 1);
        }
      }
      return;
    }

    // 9. Home / End / Ctrl+Home / Ctrl+End / PageUp / PageDown
    if (e.key === 'Home') {
      if (!isActivelyEditingText || e.ctrlKey || e.metaKey || colDef.type === 'formula') {
        e.preventDefault();
        setDropdownMenu(null);
        if (e.ctrlKey || e.metaKey) {
          focusCell(0, 0, e.shiftKey);
        } else {
          focusCell(rowIdx, 0, e.shiftKey);
        }
      }
      return;
    }

    if (e.key === 'End') {
      if (!isActivelyEditingText || e.ctrlKey || e.metaKey || colDef.type === 'formula') {
        e.preventDefault();
        setDropdownMenu(null);
        if (e.ctrlKey || e.metaKey) {
          focusCell(rows.length - 1, COLUMNS.length - 1, e.shiftKey);
        } else {
          focusCell(rowIdx, COLUMNS.length - 1, e.shiftKey);
        }
      }
      return;
    }

    if (e.key === 'PageUp') {
      e.preventDefault();
      setDropdownMenu(null);
      focusCell(rowIdx - 5, colIdx, e.shiftKey);
      return;
    }

    if (e.key === 'PageDown') {
      e.preventDefault();
      setDropdownMenu(null);
      focusCell(rowIdx + 5, colIdx, e.shiftKey);
      return;
    }

    // 10. Delete / Backspace clears multi-cell selection, or Delete clears active cell in navigation mode
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectionRange) {
        const norm = normalizeRange(selectionRange);
        const isMulti =
          norm.startRow !== norm.endRow || norm.startCol !== norm.endCol;
        if (isMulti) {
          e.preventDefault();
          clearTargets('range', norm);
          return;
        }
      }
      if (
        e.key === 'Delete' &&
        !isActivelyEditingText &&
        colDef.type !== 'formula'
      ) {
        e.preventDefault();
        clearTargets('range', {
          startRow: rowIdx,
          startCol: colIdx,
          endRow: rowIdx,
          endCol: colIdx,
        });
      }
    }
  };

  const handleSyncJaminanClick = async (overrideUrl?: string) => {
    if (!onSyncJaminanDropdown) return;
    setIsSyncingDropdown(true);
    try {
      await onSyncJaminanDropdown(overrideUrl);
    } finally {
      setIsSyncingDropdown(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="no-print bg-slate-900 dark:bg-slate-950 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-600/20 text-emerald-300">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                {isEditing && editingRow
                  ? `Edit Transaksi Pasien: ${editingRow.NAMA} (#${editingRow.NO})`
                  : 'INPUT DATA TAGIHAN'}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Input bergaya Excel Sheet · Mendukung dropdown database, Copy / Cut / Paste langsung dari Excel (Ctrl+C, Ctrl+X, Ctrl+V), serta simpan &amp; hapus selektif.
              </p>
            </div>
          </div>
          {canNavigateDashboard && (
            <button
              type="button"
              onClick={onBackDashboard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Dashboard</span>
            </button>
          )}
        </div>

        {/* Excel Toolbar */}
        <div className="no-print px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Clipboard & Sheet Row Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleToolbarCopy}
              title="Salin sel/baris terpilih (Ctrl+C)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              onClick={handleToolbarCut}
              title="Potong sel/baris terpilih (Ctrl+X)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-colors"
            >
              <Scissors className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Cut</span>
            </button>
            <button
              type="button"
              onClick={handleToolbarPaste}
              title="Tempel dari clipboard Excel/Sheet (Ctrl+V)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-colors"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Paste</span>
            </button>

            {!isEditing && (
              <>
                <span className="h-5 w-px bg-slate-300 dark:bg-slate-700 mx-1 hidden sm:inline-block" />
                <button
                  type="button"
                  onClick={() => handleAddRows(1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>1 Baris</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddRows(5)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>5 Baris</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowAddPenjamin((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Penjamin Baru</span>
            </button>

            {onSyncJaminanDropdown && (
              <button
                type="button"
                disabled={isSyncingDropdown}
                onClick={() => handleSyncJaminanClick()}
                title="Sinkronkan pilihan dropdown langsung dari tab JAMINAN_SUBPENDAPATAN di Google Sheet"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 disabled:opacity-60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncingDropdown ? 'animate-spin' : ''}`}
                />
                <span>Sync JAMINAN_SUBPENDAPATAN</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSheetSyncBar((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-colors"
            >
              <Link2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Tautan Sheet</span>
            </button>
          </div>

          {/* Right: Select Actions & Database Save / Clear Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={handleClearAllInputs}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors"
                >
                  <span>Batal Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => saveRowsToDatabase(rows, 'all')}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Perubahan</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={selectedRowIds.size === 0}
                  onClick={handleDeleteSelectedRows}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 disabled:opacity-45 disabled:pointer-events-none text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Terpilih ({selectedRowIds.size})</span>
                </button>

                {confirmClearAll ? (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950 border border-rose-300 dark:border-rose-800">
                    <span className="text-[11px] font-bold text-rose-800 dark:text-rose-200">
                      Kosongkan semua?
                    </span>
                    <button
                      type="button"
                      onClick={handleClearAllInputs}
                      className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white"
                    >
                      Ya
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="px-2 py-0.5 rounded text-[11px] font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleClearAllInputs}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 border border-slate-300 dark:border-slate-700 transition-colors whitespace-nowrap"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>Hapus Semua Inputan</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={selectedRowIds.size === 0}
                  onClick={() =>
                    saveRowsToDatabase(
                      rows.filter((r) => selectedRowIds.has(r.uid)),
                      'selected'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:pointer-events-none text-white transition-colors whitespace-nowrap"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Simpan Terpilih ({selectedRowIds.size})</span>
                </button>

                <button
                  type="button"
                  onClick={() => saveRowsToDatabase(rows, 'all')}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>
                    Simpan ke Database ({sheetStats.filledCount})
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Inline Add Penjamin Bar */}
        {showAddPenjamin && (
          <div className="px-4 py-2.5 bg-blue-50/70 dark:bg-blue-950/30 border-b border-blue-200 dark:border-blue-900 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-blue-900 dark:text-blue-200">
              Daftarkan Penjamin Baru ke Dropdown Database:
            </span>
            <input
              type="text"
              value={newPenjaminDraft}
              onChange={(e) => setNewPenjaminDraft(e.target.value)}
              placeholder="Contoh: MANDIRI INHEALTH / JASA RAHARJA"
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 text-slate-900 dark:text-white rounded-lg uppercase w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={() => {
                const clean = newPenjaminDraft.trim().toUpperCase();
                if (!clean) return;
                onAddPenjamin(clean);
                setSessionPenjamins((prev) => dedupePreserveOrder([...prev, clean]));
                if (activeCell && rows[activeCell.row]) {
                  handleCellChange(activeCell.row, 'perusahaan', clean);
                }
                setNewPenjaminDraft('');
                setShowAddPenjamin(false);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white"
            >
              Simpan Penjamin
            </button>
            <button
              type="button"
              onClick={() => setShowAddPenjamin(false)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Inline Google Sheet JAMINAN_SUBPENDAPATAN URL & Sync Bar */}
        {showSheetSyncBar && (
          <div className="px-4 py-2.5 bg-emerald-50/70 dark:bg-emerald-950/25 border-b border-emerald-200 dark:border-emerald-900 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              URL Google Sheet (Tab JAMINAN_SUBPENDAPATAN):
            </span>
            <input
              type="url"
              value={sheetUrlDraft}
              onChange={(e) => setSheetUrlDraft(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="px-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-slate-900 dark:text-white rounded-lg flex-1 min-w-[260px] focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              disabled={isSyncingDropdown}
              onClick={() => handleSyncJaminanClick(sheetUrlDraft.trim())}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white"
            >
              {isSyncingDropdown ? 'Menyinkronkan...' : 'Simpan & Tarik Dropdown'}
            </button>
            <button
              type="button"
              onClick={() => setShowSheetSyncBar(false)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Dropdown Source Status Strip */}
        <div
          className={`px-4 py-1.5 border-b text-[11px] flex flex-wrap items-center justify-between gap-2 ${
            hasSheetJaminanMaster
              ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300'
              : 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-900/60 text-amber-800 dark:text-amber-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                hasSheetJaminanMaster ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {hasSheetJaminanMaster ? (
              <span>
                Dropdown <strong>SUB DATA</strong> ({sheetMasterStats.subDataList.length}) &amp;{' '}
                <strong>Penjamin</strong> ({sheetMasterStats.penjaminList.length}) terhubung ke sheet{' '}
                <strong className="font-mono">JAMINAN_SUBPENDAPATAN</strong> ({jaminanSubpendapatan.length} relasi aktif)
              </span>
            ) : (
              <span>
                Dropdown masih memakai data lokal ({subDataOptions.length} Sub Data, {perusahaanOptions.length} Penjamin). Klik{' '}
                <strong>Sync JAMINAN_SUBPENDAPATAN</strong> atau <strong>Tautan Sheet</strong> untuk menyamakan persis dengan Google Sheet.
              </span>
            )}
          </div>
          {hasSheetJaminanMaster && (
            <span className="text-[10px] font-medium opacity-85">
              Mengisi/memilih perusahaan otomatis mengisi SUB DATA sesuai sheet JAMINAN_SUBPENDAPATAN
            </span>
          )}
        </div>

        {/* Excel Formula Bar & Live Totals */}
        <div className="px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono font-bold text-slate-800 dark:text-slate-200 shrink-0 min-w-[54px] text-center">
              {activeCellInfo.refLabel}
            </span>
            <span className="font-semibold text-blue-700 dark:text-blue-400 shrink-0">
              {activeCellInfo.colLabel}
            </span>
            <span className="text-slate-300 dark:text-slate-700 shrink-0">|</span>
            <span className="font-mono text-slate-600 dark:text-slate-300 truncate">
              {activeCellInfo.formulaText || '(sel kosong)'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums text-[11px] shrink-0">
            <span className="text-slate-500 dark:text-slate-400">
              Terisi: <strong className="text-slate-900 dark:text-white">{sheetStats.filledCount} baris</strong>
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Total Tagihan:{' '}
              <strong className="text-blue-700 dark:text-blue-400">
                {formatRupiah(sheetStats.totalTagihan)}
              </strong>
            </span>
          </div>
        </div>

        {/* Validation Warning Banner */}
        {validationBanner && (
          <div className="px-4 py-2.5 bg-rose-50 dark:bg-rose-950/50 border-b border-rose-200 dark:border-rose-800 flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{validationBanner}</span>
          </div>
        )}

        {/* Excel-style Grid */}
        <div
          ref={gridContainerRef}
          className="overflow-x-auto max-h-[62vh] overflow-y-auto relative select-none"
          onCopy={handleContainerCopy}
          onCut={handleContainerCut}
          onPaste={handleContainerPaste}
        >
          <table className="border-collapse text-xs w-max min-w-full">
            <thead className="sticky top-0 z-20">
              {/* Column Letters Row (A, B, C...) */}
              <tr className="bg-slate-200/90 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                <th className="sticky left-0 z-30 bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-2 py-1 w-10 text-center">
                  #
                </th>
                <th className="sticky left-10 z-30 bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-2 py-1 w-12 text-center">
                  NO
                </th>
                {COLUMNS.map((col, colIdx) => {
                  const isColActive = activeCell?.col === colIdx;
                  return (
                    <th
                      key={`letter-${col.key}`}
                      className={`border border-slate-300 dark:border-slate-700 px-2 py-1 text-center font-bold ${
                        isColActive
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                          : ''
                      }`}
                    >
                      {col.colLetter}
                    </th>
                  );
                })}
              </tr>
              {/* Column Headers Row (Matches sheet "data 1") */}
              <tr className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold">
                <th className="sticky left-0 z-30 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2 py-2 text-center">
                  <input
                    type="checkbox"
                    aria-label="Pilih semua baris sheet"
                    checked={allSelected}
                    onChange={toggleSelectAllRows}
                    className="w-3.5 h-3.5 rounded border-slate-400 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </th>
                <th className="sticky left-10 z-30 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2 py-2 text-center font-mono">
                  Row
                </th>
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`border border-slate-300 dark:border-slate-700 px-2.5 py-2 text-left whitespace-nowrap ${col.widthClass} ${
                      col.type === 'formula'
                        ? 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300'
                        : ''
                    }`}
                  >
                    <span>{col.label}</span>
                    {col.required && (
                      <span className="text-rose-500 ml-0.5">*</span>
                    )}
                    {col.type === 'dropdown' && (
                      <span className="ml-1 text-[10px] font-normal text-blue-600 dark:text-blue-400">
                        ▾
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-950">
              {rows.map((row, rowIdx) => {
                const isRowChecked = selectedRowIds.has(row.uid);
                const rowErrors = validationMap[row.uid] || {};
                const calc = computeRowTotals(row);
                const empty = isRowEmpty(row);
                const isRowActive = activeCell?.row === rowIdx;

                return (
                  <tr
                    key={row.uid}
                    className={
                      isRowChecked
                        ? 'bg-blue-50/70 dark:bg-blue-950/30'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-900/60'
                    }
                  >
                    {/* Checkbox */}
                    <td
                      className={`sticky left-0 z-10 border border-slate-300 dark:border-slate-800 px-2 py-0 text-center ${
                        isRowChecked
                          ? 'bg-blue-100 dark:bg-blue-950'
                          : 'bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Pilih baris ${rowIdx + 1}`}
                        checked={isRowChecked}
                        onChange={() => toggleSelectRow(row.uid)}
                        className="w-3.5 h-3.5 rounded border-slate-400 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                    </td>
                    {/* Row Index */}
                    <td
                      className={`sticky left-10 z-10 border border-slate-300 dark:border-slate-800 px-2 py-1 text-center font-mono font-bold ${
                        isRowActive
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isEditing && editingRow ? editingRow.NO : rowIdx + 1}
                    </td>

                    {COLUMNS.map((col, colIdx) => {
                      const isCellActive =
                        activeCell?.row === rowIdx && activeCell?.col === colIdx;
                      const isInSelectionRange =
                        normSelection !== null &&
                        rowIdx >= normSelection.startRow &&
                        rowIdx <= normSelection.endRow &&
                        colIdx >= normSelection.startCol &&
                        colIdx <= normSelection.endCol;
                      const hasError = Boolean(rowErrors[col.key]);

                      // Formula columns (TOTAL, Selisih)
                      if (col.type === 'formula') {
                        const val = col.key === 'TOTAL' ? calc.total : calc.selisih;
                        return (
                          <td
                            key={col.key}
                            ref={(el) => {
                              formulaCellRefs.current[`${rowIdx}:${colIdx}`] = el;
                            }}
                            tabIndex={0}
                            onFocus={() => {
                              setActiveCell({ row: rowIdx, col: colIdx });
                              setEditingCellKey(null);
                            }}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setIsDraggingSelection(true);
                              setDropdownMenu(null);
                              focusCell(rowIdx, colIdx, e.shiftKey);
                            }}
                            onMouseEnter={() => {
                              if (isDraggingSelection) {
                                window.getSelection()?.removeAllRanges();
                                setSelectionRange((prev) =>
                                  prev
                                    ? { ...prev, endRow: rowIdx, endCol: colIdx }
                                    : null
                                );
                              }
                            }}
                            onKeyDown={(e) =>
                              handleCellKeyDown(e, rowIdx, colIdx, col)
                            }
                            className={`border border-slate-300 dark:border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums font-bold whitespace-nowrap cursor-cell focus:outline-none ${
                              isInSelectionRange
                                ? 'bg-emerald-50/80 dark:bg-emerald-950/40'
                                : 'bg-slate-50 dark:bg-slate-900/70'
                            } ${
                              isCellActive
                                ? 'outline-2 -outline-offset-2 outline-emerald-600'
                                : ''
                            } ${
                              col.key === 'Selisih' && val > 0 && !empty
                                ? 'text-rose-600 dark:text-rose-400'
                                : col.key === 'Selisih' && val < 0 && !empty
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {empty ? '' : formatRupiah(val)}
                          </td>
                        );
                      }

                      const fieldKey = col.key as Exclude<
                        SheetFieldKey,
                        'TOTAL' | 'Selisih'
                      >;
                      const cellValue = row[fieldKey];
                      const currentCellKey = `${rowIdx}:${colIdx}`;

                      return (
                        <td
                          key={col.key}
                          onMouseEnter={() => {
                            if (isDraggingSelection) {
                              window.getSelection()?.removeAllRanges();
                              setSelectionRange((prev) =>
                                prev
                                  ? { ...prev, endRow: rowIdx, endCol: colIdx }
                                  : null
                              );
                            }
                          }}
                          className={`border p-0 relative ${
                            hasError
                              ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40'
                              : isInSelectionRange
                              ? 'border-slate-300 dark:border-slate-700 bg-emerald-50/50 dark:bg-emerald-950/30'
                              : 'border-slate-300 dark:border-slate-800'
                          } ${
                            isCellActive
                              ? 'outline-2 -outline-offset-2 outline-emerald-600 z-10'
                              : ''
                          }`}
                        >
                          <div className="flex items-center w-full h-full">
                            <input
                              ref={(el) => {
                                cellInputRefs.current[currentCellKey] = el;
                              }}
                              type="text"
                              value={cellValue}
                              placeholder={isCellActive ? col.placeholder : ''}
                              onMouseDown={(e) => {
                                setIsDraggingSelection(true);
                                const wasAlreadyActive =
                                  activeCell?.row === rowIdx &&
                                  activeCell?.col === colIdx;
                                if (e.shiftKey) {
                                  e.preventDefault();
                                  focusCell(rowIdx, colIdx, true);
                                } else {
                                  setEditingCellKey(
                                    wasAlreadyActive ? currentCellKey : null
                                  );
                                  setActiveCell({ row: rowIdx, col: colIdx });
                                  setSelectionRange({
                                    startRow: rowIdx,
                                    startCol: colIdx,
                                    endRow: rowIdx,
                                    endCol: colIdx,
                                  });
                                }
                              }}
                              onDoubleClick={() => {
                                setEditingCellKey(currentCellKey);
                              }}
                              onFocus={() => {
                                setActiveCell({ row: rowIdx, col: colIdx });
                              }}
                              onChange={(e) => {
                                setEditingCellKey(currentCellKey);
                                handleCellChange(rowIdx, col.key, e.target.value);
                                if (col.type === 'dropdown') {
                                  openDropdownForCell(rowIdx, colIdx, col.key, false);
                                }
                              }}
                              onBlur={() => {
                                setEditingCellKey((prev) =>
                                  prev === currentCellKey ? null : prev
                                );
                                handleCellBlur(rowIdx, col.key);
                              }}
                              onKeyDown={(e) =>
                                handleCellKeyDown(e, rowIdx, colIdx, col)
                              }
                              className={`w-full px-2 py-1.5 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none select-text ${
                                col.align === 'right'
                                  ? 'text-right font-mono tabular-nums'
                                  : col.type === 'date' ||
                                    col.key === 'mrn' ||
                                    col.key === 'noInvoice' ||
                                    col.key === 'noSts'
                                  ? 'font-mono'
                                  : ''
                              } ${col.uppercase ? 'uppercase' : ''}`}
                            />

                            {/* Date Picker Icon Overlay */}
                            {col.type === 'date' && (
                              <div className="relative shrink-0 pr-1.5 flex items-center">
                                <Calendar className="w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                                <input
                                  type="date"
                                  tabIndex={-1}
                                  aria-label={`Pilih tanggal ${col.label} baris ${rowIdx + 1}`}
                                  value={
                                    /^\d{4}-\d{2}-\d{2}$/.test(normalizeDateStr(cellValue))
                                      ? normalizeDateStr(cellValue)
                                      : ''
                                  }
                                  onChange={(e) =>
                                    handleCellChange(rowIdx, col.key, e.target.value)
                                  }
                                  className="absolute inset-0 opacity-0 w-5 h-5 cursor-pointer"
                                />
                              </div>
                            )}

                            {/* Dropdown Trigger Button */}
                            {col.type === 'dropdown' && (
                              <button
                                type="button"
                                tabIndex={-1}
                                data-dropdown-trigger="true"
                                aria-label={`Pilih ${col.label} baris ${rowIdx + 1}`}
                                onClick={() => {
                                  const isSame =
                                    dropdownMenu?.rowIdx === rowIdx &&
                                    dropdownMenu?.colIdx === colIdx;
                                  if (isSame) {
                                    setDropdownMenu(null);
                                  } else {
                                    focusCell(rowIdx, colIdx);
                                    openDropdownForCell(rowIdx, colIdx, col.key, true);
                                  }
                                }}
                                className="px-1.5 py-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 shrink-0"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Tips */}
        <div className="no-print px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <div>
            Navigasi Keyboard: <strong>↑↓←→</strong> / <strong>Tab</strong> / <strong>Enter</strong> pindah sel · <strong>Shift+Panah</strong> blok sel · <strong>Home/End</strong> &amp; <strong>PgUp/PgDn</strong> lompat sel · <strong>F2</strong> / klik 2× edit teks · <strong>Alt+↓</strong> buka dropdown (<strong>↑↓</strong> + <strong>Enter</strong> pilih) · <strong>Ctrl+C/X/V</strong> salin &amp; tempel Excel.
          </div>
          <div>
            Kolom bertanda <span className="text-rose-500 font-bold">*</span> wajib diisi. Setelah disimpan, sheet otomatis dikosongkan kembali.
          </div>
        </div>
      </div>

      {/* Floating Fixed Dropdown Menu for Active Cell */}
      {dropdownMenu && activeDropdownOptions.length > 0 && (
        <div
          ref={dropdownRef}
          style={{
            position: 'fixed',
            top:
              dropdownMenu.rect.bottom + 240 > window.innerHeight
                ? Math.max(8, dropdownMenu.rect.top - 236)
                : dropdownMenu.rect.bottom + 2,
            left: Math.min(
              dropdownMenu.rect.left,
              Math.max(8, window.innerWidth - Math.max(dropdownMenu.rect.width, 280) - 12)
            ),
            width: Math.max(dropdownMenu.rect.width, 280),
          }}
          className="z-50 max-h-60 overflow-y-auto rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-xl py-1 no-print"
        >
          <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <span>
              {hasSheetJaminanMaster &&
              (dropdownMenu.key === 'subData' || dropdownMenu.key === 'perusahaan')
                ? `Sheet JAMINAN_SUBPENDAPATAN (${activeDropdownOptions.length})`
                : `Pilihan Database (${activeDropdownOptions.length})`}
            </span>
          </div>
          {activeDropdownOptions.map((item, optIdx) => {
            const currentVal =
              rows[dropdownMenu.rowIdx]?.[
                dropdownMenu.key as Exclude<SheetFieldKey, 'TOTAL' | 'Selisih'>
              ] || '';
            const isSelected =
              currentVal.trim().toUpperCase() === item.value.trim().toUpperCase();
            const isHighlighted = optIdx === dropdownHighlightIdx;
            return (
              <button
                key={item.value}
                ref={(el) => {
                  dropdownOptionRefs.current[optIdx] = el;
                }}
                type="button"
                onMouseEnter={() => setDropdownHighlightIdx(optIdx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelectDropdownValue(
                    dropdownMenu.rowIdx,
                    dropdownMenu.colIdx,
                    dropdownMenu.key,
                    item.value
                  );
                }}
                className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${
                  isHighlighted
                    ? 'bg-emerald-100 dark:bg-emerald-900/70 text-emerald-900 dark:text-emerald-100 font-semibold'
                    : isSelected
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold'
                    : item.matched
                    ? 'bg-blue-50/70 dark:bg-blue-950/30 text-blue-900 dark:text-blue-200 hover:bg-blue-100/80 dark:hover:bg-blue-900/50'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">{item.value}</span>
                  {item.matched && (
                    <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300">
                      Cocok
                    </span>
                  )}
                </div>
                {item.hint && (
                  <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                    {item.hint}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Recent Manual Entries Table */}
      <div className="no-print bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Riwayat Transaksi Input Sheet / Manual
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan data baru yang telah disimpan ke database pada sesi ini.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-blue-700 dark:text-blue-400">
            {manualEntries.length} entri baru
          </span>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
              <tr>
                <th className="px-3 py-2.5 text-left">No</th>
                <th className="px-3 py-2.5 text-left">Pasien / MRN</th>
                <th className="px-3 py-2.5 text-left">Penjamin</th>
                <th className="px-3 py-2.5 text-center">Layanan</th>
                <th className="px-3 py-2.5 text-center">Inv / STS</th>
                <th className="px-3 py-2.5 text-right">Total Tagihan</th>
                <th className="px-3 py-2.5 text-right">Terbayar</th>
                <th className="px-3 py-2.5 text-center">Status</th>
                <th className="px-3 py-2.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {manualEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-6 text-center text-slate-400 text-xs"
                  >
                    Belum ada data baru yang disimpan dari sheet pada sesi ini.
                  </td>
                </tr>
              ) : (
                manualEntries.map((row, idx) => (
                  <tr
                    key={`${row.NO}-${row.MRN}-${idx}`}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-3 py-2.5 font-mono font-semibold text-slate-500">
                      {row.NO}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {row.NAMA}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        MRN {row.MRN} · {row.ADMISSION_DATE}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-700 dark:text-slate-300">
                      {row.perusahaan}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <PelayananLabel jenis={row['Jenis pelayanan']} />
                    </td>
                    <td className="px-3 py-2.5 text-center text-xs font-mono">
                      Inv #{row['no invoice'] || '-'} / STS{' '}
                      {hasFieldValue(row['no sts']) ? row['no sts'] : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {formatRupiah(row.TOTAL)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatRupiah(row['Total Pembayaran'])}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <StatusLabel ket={row.KET} />
                    </td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onStartEdit(row)}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 dark:bg-blue-950 hover:bg-blue-100 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition-colors mr-1"
                      >
                        Edit
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteManual(row)}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-50 dark:bg-rose-950 hover:bg-rose-100 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors"
                        >
                          Hapus
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
