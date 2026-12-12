import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileText,
  Layers,
  ListChecks,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import type { ClaimRecord } from '../types/claim';
import {
  classifyPiutang,
  deriveStatusKet,
  formatRupiah,
  hasFieldValue,
  normalizeDateStr,
  type PiutangClassification,
} from '../data/initialData';
import { PelayananLabel, StatusLabel } from './StatusText';

interface PelunasanPageProps {
  rawData: ClaimRecord[];
  penjaminOptions: string[];
  stsOptions: string[];
  bankOptions: string[];
  onSaveSettlement: (originalRow: ClaimRecord, updatedRow: ClaimRecord) => void;
  onSaveBatchSettlement?: (
    updates: Array<{ originalRow: ClaimRecord; updatedRow: ClaimRecord }>,
    summaryLabel?: string
  ) => void;
}

type SettlementFilter =
  | 'perlu_pelunasan'
  | 'belum_lunas'
  | 'selisih'
  | 'lunas'
  | 'all';

type SettlementViewMode = 'invoice' | 'transaksi';
type BatchPaymentMode = 'full' | 'custom_total';

const NO_INVOICE_KEY = '__NO_INVOICE__';

interface EnrichedClaim {
  row: ClaimRecord;
  piutang: PiutangClassification;
  invoiceKey: string;
  invoiceLabel: string;
}

interface InvoiceGroup {
  invoiceKey: string;
  invoiceLabel: string;
  items: EnrichedClaim[];
  allCountInInvoice: number;
  unpaidCount: number;
  lunasCount: number;
  penjamins: string[];
  totalTagihan: number;
  totalBayar: number;
  totalSelisih: number;
  totalPiutang: number;
  statusLabel: string;
}

function getInvoiceKey(row: ClaimRecord): string {
  return hasFieldValue(row['no invoice'])
    ? String(row['no invoice']).trim()
    : NO_INVOICE_KEY;
}

function formatInvoiceDisplay(key: string): string {
  return key === NO_INVOICE_KEY ? 'Tanpa No. Invoice' : `Inv #${key}`;
}

export function PelunasanPage({
  rawData,
  penjaminOptions,
  stsOptions,
  bankOptions,
  onSaveSettlement,
  onSaveBatchSettlement,
}: PelunasanPageProps) {
  const [viewMode, setViewMode] = useState<SettlementViewMode>('invoice');
  const [filterMode, setFilterMode] = useState<SettlementFilter>('perlu_pelunasan');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPenjamin, setSelectedPenjamin] = useState('');
  const [selectedInvoiceFilter, setSelectedInvoiceFilter] = useState('');

  // Multi-select state (stores ClaimRecord references from rawData)
  const [selectedRows, setSelectedRows] = useState<Set<ClaimRecord>>(new Set());
  const [expandedInvoices, setExpandedInvoices] = useState<Set<string>>(new Set());

  // Settlement modal state (supports 1 or N transactions)
  const [modalRows, setModalRows] = useState<ClaimRecord[]>([]);
  const [modalTitleContext, setModalTitleContext] = useState<string>('');
  const [noSts, setNoSts] = useState('');
  const [tglBayar, setTglBayar] = useState('');
  const [namaBank, setNamaBank] = useState('');
  const [totalBayar, setTotalBayar] = useState<number>(0);
  const [batchPaymentMode, setBatchPaymentMode] = useState<BatchPaymentMode>('full');

  const enriched = useMemo<EnrichedClaim[]>(() => {
    return rawData.map((row) => {
      const invoiceKey = getInvoiceKey(row);
      return {
        row,
        piutang: classifyPiutang(row),
        invoiceKey,
        invoiceLabel: formatInvoiceDisplay(invoiceKey),
      };
    });
  }, [rawData]);

  // Pruned selection so deleted/replaced rows never linger
  const validSelectedRows = useMemo(() => {
    if (selectedRows.size === 0) return new Set<ClaimRecord>();
    const rawSet = new Set(rawData);
    const next = new Set<ClaimRecord>();
    selectedRows.forEach((r) => {
      if (rawSet.has(r)) next.add(r);
    });
    return next;
  }, [rawData, selectedRows]);

  const counts = useMemo(() => {
    const belumLunas = enriched.filter(
      (x) => x.piutang.statusPiutang === 'belum lunas'
    );
    const selisih = enriched.filter(
      (x) => x.piutang.statusPiutang === 'sudah bayar belum lunas'
    );
    const perluPelunasan = enriched.filter((x) => x.piutang.isPiutang);
    const lunas = enriched.filter((x) => !x.piutang.isPiutang);
    const totalPiutang = perluPelunasan.reduce(
      (s, x) => s + x.piutang.piutangNominal,
      0
    );
    const unpaidInvoices = new Set(perluPelunasan.map((x) => x.invoiceKey)).size;
    return {
      belumLunasCount: belumLunas.length,
      selisihCount: selisih.length,
      perluPelunasanCount: perluPelunasan.length,
      lunasCount: lunas.length,
      totalPiutang,
      unpaidInvoices,
    };
  }, [enriched]);

  // All invoice options for the "Filter / Pilih No. Invoice" dropdown
  const invoiceFilterOptions = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        totalCount: number;
        unpaidCount: number;
        unpaidNominal: number;
        penjamins: Set<string>;
      }
    >();

    enriched.forEach((item) => {
      const existing = map.get(item.invoiceKey) || {
        key: item.invoiceKey,
        label: item.invoiceLabel,
        totalCount: 0,
        unpaidCount: 0,
        unpaidNominal: 0,
        penjamins: new Set<string>(),
      };
      existing.totalCount += 1;
      if (item.piutang.isPiutang) {
        existing.unpaidCount += 1;
        existing.unpaidNominal += item.piutang.piutangNominal;
      }
      if (item.row.perusahaan) existing.penjamins.add(item.row.perusahaan);
      map.set(item.invoiceKey, existing);
    });

    return [...map.values()].sort((a, b) => {
      if (a.key === NO_INVOICE_KEY) return 1;
      if (b.key === NO_INVOICE_KEY) return -1;
      return a.key.localeCompare(b.key, 'id', { numeric: true });
    });
  }, [enriched]);

  const invoiceTotalCounts = useMemo(() => {
    const map = new Map<string, number>();
    enriched.forEach((item) => {
      map.set(item.invoiceKey, (map.get(item.invoiceKey) || 0) + 1);
    });
    return map;
  }, [enriched]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const penjaminUpper = selectedPenjamin.trim().toUpperCase();

    return enriched.filter(({ row, piutang, invoiceKey }) => {
      if (filterMode === 'perlu_pelunasan' && !piutang.isPiutang) return false;
      if (filterMode === 'belum_lunas' && piutang.statusPiutang !== 'belum lunas')
        return false;
      if (
        filterMode === 'selisih' &&
        piutang.statusPiutang !== 'sudah bayar belum lunas'
      )
        return false;
      if (filterMode === 'lunas' && piutang.isPiutang) return false;

      if (
        penjaminUpper &&
        String(row.perusahaan || '').trim().toUpperCase() !== penjaminUpper
      ) {
        return false;
      }

      if (selectedInvoiceFilter && invoiceKey !== selectedInvoiceFilter) {
        return false;
      }

      if (q) {
        const hay = `${row.NAMA} ${row.MRN} ${row['no invoice']} ${row['no sts']} ${row.perusahaan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [enriched, filterMode, searchQuery, selectedPenjamin, selectedInvoiceFilter]);

  const invoiceGroups = useMemo<InvoiceGroup[]>(() => {
    const groupMap = new Map<string, EnrichedClaim[]>();
    filteredList.forEach((item) => {
      const list = groupMap.get(item.invoiceKey) || [];
      list.push(item);
      groupMap.set(item.invoiceKey, list);
    });

    const groups: InvoiceGroup[] = [];
    groupMap.forEach((items, invoiceKey) => {
      const penjaminSet = new Set<string>();
      let totalTagihan = 0;
      let totalBayar = 0;
      let totalSelisih = 0;
      let totalPiutang = 0;
      let unpaidCount = 0;
      let lunasCount = 0;
      let hasSelisihStatus = false;

      items.forEach(({ row, piutang }) => {
        if (row.perusahaan) penjaminSet.add(row.perusahaan);
        totalTagihan += Number(row.TOTAL) || 0;
        totalBayar += Number(row['Total Pembayaran']) || 0;
        totalSelisih += Number(row.Selisih) || 0;
        if (piutang.isPiutang) {
          unpaidCount += 1;
          totalPiutang += piutang.piutangNominal;
          if (piutang.statusPiutang === 'sudah bayar belum lunas') {
            hasSelisihStatus = true;
          }
        } else {
          lunasCount += 1;
        }
      });

      let statusLabel = 'Lunas';
      if (unpaidCount === items.length) {
        statusLabel = hasSelisihStatus ? 'sudah bayar belum lunas' : 'belum lunas';
      } else if (unpaidCount > 0) {
        statusLabel = 'Sebagian Lunas';
      } else if (totalSelisih < 0) {
        statusLabel = 'lebih bayar';
      }

      groups.push({
        invoiceKey,
        invoiceLabel: formatInvoiceDisplay(invoiceKey),
        items,
        allCountInInvoice: invoiceTotalCounts.get(invoiceKey) || items.length,
        unpaidCount,
        lunasCount,
        penjamins: [...penjaminSet],
        totalTagihan,
        totalBayar,
        totalSelisih,
        totalPiutang,
        statusLabel,
      });
    });

    return groups.sort((a, b) => {
      if (a.invoiceKey === NO_INVOICE_KEY) return 1;
      if (b.invoiceKey === NO_INVOICE_KEY) return -1;
      return a.invoiceKey.localeCompare(b.invoiceKey, 'id', { numeric: true });
    });
  }, [filteredList, invoiceTotalCounts]);

  // Selection summary for floating/sticky batch action bar
  const selectionSummary = useMemo(() => {
    const list = [...validSelectedRows];
    const totalTagihan = list.reduce((s, r) => s + (Number(r.TOTAL) || 0), 0);
    const totalBayar = list.reduce(
      (s, r) => s + (Number(r['Total Pembayaran']) || 0),
      0
    );
    const totalSelisih = list.reduce((s, r) => s + (Number(r.Selisih) || 0), 0);
    const invoices = new Set(list.map((r) => getInvoiceKey(r)));
    return {
      list,
      count: list.length,
      invoiceCount: invoices.size,
      totalTagihan,
      totalBayar,
      totalSelisih,
    };
  }, [validSelectedRows]);

  const toggleRowSelection = (row: ClaimRecord) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(row)) next.delete(row);
      else next.add(row);
      return next;
    });
  };

  const toggleGroupSelection = (rows: ClaimRecord[]) => {
    if (rows.length === 0) return;
    setSelectedRows((prev) => {
      const next = new Set(prev);
      const allSelected = rows.every((r) => next.has(r));
      if (allSelected) {
        rows.forEach((r) => next.delete(r));
      } else {
        rows.forEach((r) => next.add(r));
      }
      return next;
    });
  };

  const toggleExpandInvoice = (invoiceKey: string) => {
    setExpandedInvoices((prev) => {
      const next = new Set(prev);
      if (next.has(invoiceKey)) next.delete(invoiceKey);
      else next.add(invoiceKey);
      return next;
    });
  };

  const openSettlementModal = (rows: ClaimRecord[], contextLabel = '') => {
    if (rows.length === 0) return;
    const first = rows[0];
    setModalRows(rows);
    setModalTitleContext(contextLabel);

    // Pre-fill common STS/Bank/Date if shared or from first record
    const existingSts = rows
      .map((r) => (hasFieldValue(r['no sts']) ? String(r['no sts']).trim() : ''))
      .find(Boolean);
    const existingBank = rows
      .map((r) => (hasFieldValue(r['NAMA BANK']) ? String(r['NAMA BANK']).trim() : ''))
      .find(Boolean);
    const existingDate = rows
      .map((r) =>
        hasFieldValue(r['tgl pembayaran/rekening koran'])
          ? normalizeDateStr(r['tgl pembayaran/rekening koran'])
          : ''
      )
      .find(Boolean);

    setNoSts(existingSts || '');
    setNamaBank(existingBank || '');
    setTglBayar(existingDate || new Date().toISOString().slice(0, 10));

    if (rows.length === 1) {
      setTotalBayar(Number(first['Total Pembayaran']) || 0);
      setBatchPaymentMode('full');
    } else {
      const sumTagihan = rows.reduce((s, r) => s + (Number(r.TOTAL) || 0), 0);
      setBatchPaymentMode('full');
      setTotalBayar(sumTagihan);
    }
  };

  const openInvoiceSettlement = (group: InvoiceGroup) => {
    // Prefer unpaid/piutang transactions in the invoice; if all are settled, open all for editing
    const unpaidItems = group.items.filter((x) => x.piutang.isPiutang);
    const targetRows = (
      unpaidItems.length > 0 ? unpaidItems : group.items
    ).map((x) => x.row);
    openSettlementModal(targetRows, group.invoiceLabel);
  };

  // Compute live allocation preview for modalRows
  const modalPreview = useMemo(() => {
    if (modalRows.length === 0) {
      return {
        totalTagihan: 0,
        totalBayarPlanned: 0,
        totalSelisihPlanned: 0,
        allocations: [] as Array<{
          originalRow: ClaimRecord;
          updatedRow: ClaimRecord;
        }>,
        invoiceSummary: '',
      };
    }

    const cleanSts = noSts.trim();
    const cleanTgl = tglBayar.trim();
    const cleanBank = namaBank.trim().toUpperCase();
    const totalTagihan = modalRows.reduce((s, r) => s + (Number(r.TOTAL) || 0), 0);

    const distinctInvoices = [
      ...new Set(modalRows.map((r) => formatInvoiceDisplay(getInvoiceKey(r)))),
    ];
    const invoiceSummary =
      distinctInvoices.length <= 3
        ? distinctInvoices.join(', ')
        : `${distinctInvoices.slice(0, 2).join(', ')} +${distinctInvoices.length - 2} lainnya`;

    if (modalRows.length === 1) {
      const row = modalRows[0];
      const numBayar = Math.max(0, Number(totalBayar) || 0);
      const tagihan = Number(row.TOTAL) || 0;
      const selisih = tagihan - numBayar;
      const nextKet = deriveStatusKet({
        TOTAL: tagihan,
        'Total Pembayaran': numBayar,
        Selisih: selisih,
        'no sts': cleanSts,
        'tgl pembayaran/rekening koran': cleanTgl,
        'NAMA BANK': cleanBank,
      });
      return {
        totalTagihan: tagihan,
        totalBayarPlanned: numBayar,
        totalSelisihPlanned: selisih,
        invoiceSummary,
        allocations: [
          {
            originalRow: row,
            updatedRow: {
              ...row,
              'no sts': cleanSts,
              'tgl pembayaran/rekening koran': cleanTgl,
              'NAMA BANK': cleanBank,
              'Total Pembayaran': numBayar,
              Selisih: selisih,
              KET: nextKet,
            },
          },
        ],
      };
    }

    // Batch mode (> 1 rows)
    let remainingBudget = Math.max(0, Number(totalBayar) || 0);
    const allocations = modalRows.map((row, idx) => {
      const tagihan = Number(row.TOTAL) || 0;
      let allocatedBayar = tagihan;

      if (batchPaymentMode === 'custom_total') {
        if (idx === modalRows.length - 1) {
          allocatedBayar = remainingBudget;
        } else {
          allocatedBayar = Math.min(tagihan, remainingBudget);
          remainingBudget = Math.max(0, remainingBudget - allocatedBayar);
        }
      }

      const selisih = tagihan - allocatedBayar;
      const nextKet = deriveStatusKet({
        TOTAL: tagihan,
        'Total Pembayaran': allocatedBayar,
        Selisih: selisih,
        'no sts': cleanSts,
        'tgl pembayaran/rekening koran': cleanTgl,
        'NAMA BANK': cleanBank,
      });

      return {
        originalRow: row,
        updatedRow: {
          ...row,
          'no sts': cleanSts,
          'tgl pembayaran/rekening koran': cleanTgl,
          'NAMA BANK': cleanBank,
          'Total Pembayaran': allocatedBayar,
          Selisih: selisih,
          KET: nextKet,
        },
      };
    });

    const totalBayarPlanned = allocations.reduce(
      (s, a) => s + (Number(a.updatedRow['Total Pembayaran']) || 0),
      0
    );
    const totalSelisihPlanned = totalTagihan - totalBayarPlanned;

    return {
      totalTagihan,
      totalBayarPlanned,
      totalSelisihPlanned,
      invoiceSummary,
      allocations,
    };
  }, [modalRows, noSts, tglBayar, namaBank, totalBayar, batchPaymentMode]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (modalPreview.allocations.length === 0) return;

    if (modalPreview.allocations.length === 1) {
      const single = modalPreview.allocations[0];
      onSaveSettlement(single.originalRow, single.updatedRow);
    } else if (onSaveBatchSettlement) {
      onSaveBatchSettlement(
        modalPreview.allocations,
        modalTitleContext || modalPreview.invoiceSummary
      );
    } else {
      modalPreview.allocations.forEach((item) =>
        onSaveSettlement(item.originalRow, item.updatedRow)
      );
    }

    setModalRows([]);
    setSelectedRows(new Set());
  };

  const allVisibleRows = useMemo(
    () => filteredList.map((item) => item.row),
    [filteredList]
  );
  const allVisibleSelected =
    allVisibleRows.length > 0 &&
    allVisibleRows.every((r) => validSelectedRows.has(r));

  const selectedInvoiceOption = useMemo(
    () => invoiceFilterOptions.find((opt) => opt.key === selectedInvoiceFilter),
    [invoiceFilterOptions, selectedInvoiceFilter]
  );

  return (
    <div className="space-y-6 no-print">
      {/* Header & Summary */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="bg-slate-900 dark:bg-slate-950 px-6 py-5 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-500/20 text-emerald-300">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                Halaman Pelunasan &amp; Rekonsiliasi Rekening Koran
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Proses pelunasan berdasarkan Nomor Invoice atau pilih transaksi tertentu by Nomor Invoice untuk update STS, Bank, dan status pelunasan sekaligus.
              </p>
            </div>
          </div>
          <div className="text-left md:text-right shrink-0">
            <p className="text-xs text-slate-400">
              Total Piutang Belum Lunas ({counts.unpaidInvoices} Invoice)
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-rose-300">
              {formatRupiah(counts.totalPiutang)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Perlu Diproses (Piutang)
            </p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
              {counts.perluPelunasanCount} berkas
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Belum Lunas (Tanpa STS/Bank)
            </p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
              {counts.belumLunasCount} berkas
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sudah Bayar Belum Lunas
            </p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
              {counts.selisihCount} berkas
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sudah Lunas / Terverifikasi
            </p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {counts.lunasCount} berkas
            </p>
          </div>
        </div>
      </section>

      {/* Main Workspace: Mode Switcher, Filter & Tables */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        {/* View Mode + Status Tabs */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start">
            <button
              type="button"
              onClick={() => setViewMode('invoice')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                viewMode === 'invoice'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Per Nomor Invoice ({invoiceGroups.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('transaksi')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                viewMode === 'transaksi'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Per Transaksi by Invoice ({filteredList.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  id: 'perlu_pelunasan',
                  label: `Perlu Pelunasan (${counts.perluPelunasanCount})`,
                },
                {
                  id: 'belum_lunas',
                  label: `Belum Lunas (${counts.belumLunasCount})`,
                },
                {
                  id: 'selisih',
                  label: `Sudah Bayar Belum Lunas (${counts.selisihCount})`,
                },
                { id: 'lunas', label: `Lunas (${counts.lunasCount})` },
                { id: 'all', label: `Semua (${rawData.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  filterMode === tab.id
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Controls: No. Invoice Selector + Penjamin + Search */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <div className="md:col-span-5">
            <div className="relative">
              <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Filter Berdasarkan Nomor Invoice"
                value={selectedInvoiceFilter}
                onChange={(e) => {
                  const nextInv = e.target.value;
                  setSelectedInvoiceFilter(nextInv);
                  if (nextInv) {
                    setExpandedInvoices((prev) => new Set(prev).add(nextInv));
                  }
                }}
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">
                  Semua Nomor Invoice ({invoiceFilterOptions.length} Invoice)
                </option>
                {invoiceFilterOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label} — {[...opt.penjamins].join(', ') || '-'} ({opt.unpaidCount}/{opt.totalCount} belum lunas
                    {opt.unpaidNominal > 0 ? ` · ${formatRupiah(opt.unpaidNominal)}` : ''})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter Penjamin Pelunasan"
              value={selectedPenjamin}
              onChange={(e) => setSelectedPenjamin(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Semua Penjamin</option>
              {penjaminOptions.map((p) => (
                <option key={p} value={p}>
                  {p === 'TC' ? 'TC (Trauma Center)' : p}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari No. Invoice, pasien, MRN, STS..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Quick Invoice Bar when a specific invoice is selected */}
        {selectedInvoiceFilter && selectedInvoiceOption && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-blue-900 dark:text-blue-200">
              <span className="font-bold font-mono">{selectedInvoiceOption.label}</span>
              <span>·</span>
              <span>
                Penjamin:{' '}
                <strong>{[...selectedInvoiceOption.penjamins].join(', ') || '-'}</strong>
              </span>
              <span>·</span>
              <span>
                Menampilkan <strong>{filteredList.length}</strong> transaksi
              </span>
            </div>
            <div className="flex items-center gap-2">
              {allVisibleRows.length > 0 && (
                <button
                  type="button"
                  onClick={() => toggleGroupSelection(allVisibleRows)}
                  className="px-2.5 py-1 rounded-md font-semibold bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                >
                  {allVisibleSelected
                    ? 'Batal Pilih Invoice Ini'
                    : `Select Semua di ${selectedInvoiceOption.label} (${allVisibleRows.length})`}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedInvoiceFilter('')}
                className="px-2.5 py-1 rounded-md font-semibold text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 transition-colors"
              >
                Reset Invoice
              </button>
            </div>
          </div>
        )}

        {/* Batch Selection Action Bar */}
        {selectionSummary.count > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm">
              <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>
                  {selectionSummary.count} transaksi terpilih ({selectionSummary.invoiceCount} No. Invoice)
                </span>
              </div>
              <span className="text-slate-600 dark:text-slate-300 font-mono text-xs">
                Total Tagihan:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {formatRupiah(selectionSummary.totalTagihan)}
                </strong>
              </span>
              <span className="text-slate-600 dark:text-slate-300 font-mono text-xs">
                Sisa / Selisih:{' '}
                <strong className="text-rose-600 dark:text-rose-400">
                  {formatRupiah(selectionSummary.totalSelisih)}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedRows(new Set())}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Batal Pilih
              </button>
              <button
                type="button"
                onClick={() =>
                  openSettlementModal(
                    selectionSummary.list,
                    `${selectionSummary.count} Transaksi Terpilih`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Proses Pelunasan Terpilih ({selectionSummary.count})</span>
              </button>
            </div>
          </div>
        )}

        {/* VIEW 1: GROUPED BY NOMOR INVOICE */}
        {viewMode === 'invoice' && (
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                <tr>
                  <th className="px-3 py-2.5 w-10 text-center">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua invoice yang tampil"
                      checked={allVisibleSelected}
                      onChange={() => toggleGroupSelection(allVisibleRows)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </th>
                  <th className="px-3 py-2.5 text-left">No. Invoice &amp; Penjamin</th>
                  <th className="px-3 py-2.5 text-center">Jumlah Berkas</th>
                  <th className="px-3 py-2.5 text-right">Total Tagihan</th>
                  <th className="px-3 py-2.5 text-right">Sudah Terbayar</th>
                  <th className="px-3 py-2.5 text-right">Sisa / Selisih</th>
                  <th className="px-3 py-2.5 text-center">Status Invoice</th>
                  <th className="px-3 py-2.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {invoiceGroups.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                    >
                      Tidak ada Nomor Invoice pada filter pelunasan saat ini.
                    </td>
                  </tr>
                ) : (
                  invoiceGroups.map((group) => {
                    const groupRows = group.items.map((x) => x.row);
                    const selectedInGroup = groupRows.filter((r) =>
                      validSelectedRows.has(r)
                    ).length;
                    const isAllGroupSelected =
                      groupRows.length > 0 && selectedInGroup === groupRows.length;
                    const isPartialSelected =
                      selectedInGroup > 0 && selectedInGroup < groupRows.length;
                    const isExpanded = expandedInvoices.has(group.invoiceKey);

                    return (
                      <InvoiceGroupRows
                        key={group.invoiceKey}
                        group={group}
                        isExpanded={isExpanded}
                        isAllSelected={isAllGroupSelected}
                        isPartialSelected={isPartialSelected}
                        selectedInGroup={selectedInGroup}
                        selectedRows={validSelectedRows}
                        onToggleExpand={() => toggleExpandInvoice(group.invoiceKey)}
                        onToggleSelectGroup={() => toggleGroupSelection(groupRows)}
                        onToggleSelectRow={toggleRowSelection}
                        onSettleInvoice={() => openInvoiceSettlement(group)}
                        onSettleSingleRow={(row) =>
                          openSettlementModal([row], `${group.invoiceLabel} · ${row.NAMA}`)
                        }
                      />
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 2: FLAT TRANSACTIONS BY NOMOR INVOICE WITH MULTI-SELECT */}
        {viewMode === 'transaksi' && (
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                <tr>
                  <th className="px-3 py-2.5 w-10 text-center">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua transaksi yang tampil"
                      checked={allVisibleSelected}
                      onChange={() => toggleGroupSelection(allVisibleRows)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </th>
                  <th className="px-3 py-2.5 text-left">No. Invoice</th>
                  <th className="px-3 py-2.5 text-left">Pasien / MRN</th>
                  <th className="px-3 py-2.5 text-left">Penjamin &amp; Layanan</th>
                  <th className="px-3 py-2.5 text-left">STS / Bank / Tgl Bayar</th>
                  <th className="px-3 py-2.5 text-right">Total Tagihan</th>
                  <th className="px-3 py-2.5 text-right">Terbayar</th>
                  <th className="px-3 py-2.5 text-right">Selisih</th>
                  <th className="px-3 py-2.5 text-center">Status</th>
                  <th className="px-3 py-2.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {filteredList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                    >
                      Tidak ada transaksi pada filter pelunasan saat ini.
                    </td>
                  </tr>
                ) : (
                  filteredList.map(({ row, piutang, invoiceKey, invoiceLabel }, idx) => {
                    const selisihVal = Number(row.Selisih) || 0;
                    const statusDisplay = piutang.statusPiutang || row.KET;
                    const isChecked = validSelectedRows.has(row);
                    return (
                      <tr
                        key={`${row.NO}-${row.MRN}-${idx}`}
                        className={`transition-colors ${
                          isChecked
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Pilih transaksi ${row.NAMA}`}
                            checked={isChecked}
                            onChange={() => toggleRowSelection(row)}
                            className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedInvoiceFilter(invoiceKey)}
                            title="Filter transaksi pada nomor invoice ini"
                            className="font-mono font-bold text-xs text-blue-700 dark:text-blue-400 hover:underline text-left"
                          >
                            {invoiceLabel}
                          </button>
                          <div className="text-[11px] font-mono text-slate-400">
                            No. {row.NO}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {row.NAMA}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            MRN {row.MRN} · {row.ADMISSION_DATE}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {row.perusahaan}
                          </div>
                          <div className="mt-0.5">
                            <PelayananLabel jenis={row['Jenis pelayanan']} />
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs whitespace-nowrap">
                          <div className="text-slate-800 dark:text-slate-200 font-semibold">
                            STS {hasFieldValue(row['no sts']) ? row['no sts'] : '-'}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {hasFieldValue(row['NAMA BANK']) ? row['NAMA BANK'] : '-'} ·{' '}
                            {hasFieldValue(row['tgl pembayaran/rekening koran'])
                              ? row['tgl pembayaran/rekening koran']
                              : '-'}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatRupiah(row.TOTAL)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {formatRupiah(row['Total Pembayaran'])}
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                            selisihVal > 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : selisihVal < 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {formatRupiah(selisihVal)}
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          <StatusLabel ket={statusDisplay} />
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openSettlementModal([row], invoiceLabel)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>
                              {piutang.isPiutang ? 'Proses Pelunasan' : 'Ubah Bayar'}
                            </span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Settlement Modal (Single & Batch / Invoice) */}
      {modalRows.length > 0 && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settlementModalTitle"
        >
          <div className="flex items-end sm:items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div
              onClick={() => setModalRows([])}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            />
            <span
              className="hidden sm:inline-block sm:align-middle sm:h-screen"
              aria-hidden="true"
            >
              &#8203;
            </span>

            <div className="relative inline-block align-bottom bg-white dark:bg-slate-900 rounded-xl text-left overflow-hidden shadow-2xl sm:my-8 sm:align-middle sm:max-w-2xl w-full border border-slate-200 dark:border-slate-800">
              <div className="bg-slate-900 dark:bg-slate-950 px-6 py-4 flex items-center justify-between text-white border-b border-slate-800">
                <div>
                  <h3 id="settlementModalTitle" className="text-base font-bold">
                    {modalRows.length === 1
                      ? `Proses Pelunasan — ${modalRows[0].NAMA}`
                      : `Pelunasan ${modalRows.length} Transaksi (${modalTitleContext || modalPreview.invoiceSummary})`}
                  </h3>
                  <p className="text-xs text-slate-300 font-mono mt-0.5">
                    {modalRows.length === 1
                      ? `MRN ${modalRows[0].MRN} · Inv #${modalRows[0]['no invoice'] || '-'} · ${modalRows[0].perusahaan}`
                      : `Invoice: ${modalPreview.invoiceSummary} · ${modalRows.length} berkas terpilih`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalRows([])}
                  aria-label="Tutup"
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Total Tagihan
                    </span>
                    <span className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 block">
                      {formatRupiah(modalPreview.totalTagihan)}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Selisih Baru
                    </span>
                    <span
                      className={`text-sm font-extrabold font-mono tabular-nums mt-0.5 block ${
                        modalPreview.totalSelisihPlanned > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : modalPreview.totalSelisihPlanned < 0
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {formatRupiah(modalPreview.totalSelisihPlanned)}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Status Otomatis
                    </span>
                    <div className="mt-1">
                      {modalRows.length === 1 ? (
                        <StatusLabel
                          ket={modalPreview.allocations[0]?.updatedRow.KET || ''}
                        />
                      ) : (
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {
                            modalPreview.allocations.filter(
                              (a) => a.updatedRow.KET === 'Lunas'
                            ).length
                          }{' '}
                          Lunas / {modalRows.length} Berkas
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="settleNoSts"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Nomor STS
                    </label>
                    <input
                      id="settleNoSts"
                      type="text"
                      list="settleStsList"
                      value={noSts}
                      onChange={(e) => setNoSts(e.target.value)}
                      placeholder="Contoh: 315"
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <datalist id="settleStsList">
                      {stsOptions.map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label
                      htmlFor="settleBank"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Nama Bank Penerima
                    </label>
                    <input
                      id="settleBank"
                      type="text"
                      list="settleBankList"
                      value={namaBank}
                      onChange={(e) => setNamaBank(e.target.value)}
                      placeholder="Contoh: BRI / BPD"
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <datalist id="settleBankList">
                      {bankOptions.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label
                      htmlFor="settleTglBayar"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Tanggal Pembayaran / Rekening Koran
                    </label>
                    <input
                      id="settleTglBayar"
                      type="date"
                      value={tglBayar}
                      onChange={(e) => setTglBayar(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {modalRows.length === 1 ? (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor="settleNominal"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Total Pembayaran Diterima (Rp)
                        </label>
                        <button
                          type="button"
                          onClick={() => setTotalBayar(modalPreview.totalTagihan)}
                          className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
                        >
                          Lunaskan Penuh
                        </button>
                      </div>
                      <input
                        id="settleNominal"
                        type="number"
                        min={0}
                        step={1}
                        value={totalBayar}
                        onChange={(e) => setTotalBayar(Number(e.target.value) || 0)}
                        className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg font-mono text-right font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  ) : (
                    <div>
                      <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Skema Nominal Pembayaran Massal
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setBatchPaymentMode('full');
                            setTotalBayar(modalPreview.totalTagihan);
                          }}
                          className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                            batchPaymentMode === 'full'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          Lunaskan Penuh (100%)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBatchPaymentMode('custom_total');
                            setTotalBayar(modalPreview.totalTagihan);
                          }}
                          className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                            batchPaymentMode === 'custom_total'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          Nominal Gabungan
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {modalRows.length > 1 && batchPaymentMode === 'custom_total' && (
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="settleBatchNominal"
                        className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Total Nominal Masuk Rekening Koran (Rp) — Dialokasikan Otomatis Berurutan
                      </label>
                      <button
                        type="button"
                        onClick={() => setTotalBayar(modalPreview.totalTagihan)}
                        className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
                      >
                        Sesuai Total Tagihan
                      </button>
                    </div>
                    <input
                      id="settleBatchNominal"
                      type="number"
                      min={0}
                      step={1}
                      value={totalBayar}
                      onChange={(e) => setTotalBayar(Number(e.target.value) || 0)}
                      className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg font-mono text-right font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                )}

                {modalRows.length > 1 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Pratinjau Alokasi per Transaksi ({modalPreview.allocations.length} berkas):
                    </p>
                    <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700">
                      <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-[11px]">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 sticky top-0">
                          <tr>
                            <th className="px-2.5 py-1.5 text-left">Inv / Pasien</th>
                            <th className="px-2.5 py-1.5 text-right">Tagihan</th>
                            <th className="px-2.5 py-1.5 text-right">Alokasi Bayar</th>
                            <th className="px-2.5 py-1.5 text-right">Selisih</th>
                            <th className="px-2.5 py-1.5 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                          {modalPreview.allocations.map(({ originalRow, updatedRow }, i) => (
                            <tr key={`${originalRow.NO}-${originalRow.MRN}-${i}`}>
                              <td className="px-2.5 py-1.5">
                                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                                  {formatInvoiceDisplay(getInvoiceKey(originalRow))}
                                </span>{' '}
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  · {originalRow.NAMA}
                                </span>
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono tabular-nums whitespace-nowrap">
                                {formatRupiah(updatedRow.TOTAL)}
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                {formatRupiah(updatedRow['Total Pembayaran'])}
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono tabular-nums whitespace-nowrap">
                                {formatRupiah(updatedRow.Selisih)}
                              </td>
                              <td className="px-2.5 py-1.5 text-center whitespace-nowrap">
                                <StatusLabel ket={updatedRow.KET} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalRows([])}
                    className="px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {modalRows.length === 1
                        ? 'Simpan Pelunasan'
                        : `Simpan Pelunasan (${modalRows.length} Transaksi)`}
                    </span>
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

interface InvoiceGroupRowsProps {
  group: InvoiceGroup;
  isExpanded: boolean;
  isAllSelected: boolean;
  isPartialSelected: boolean;
  selectedInGroup: number;
  selectedRows: Set<ClaimRecord>;
  onToggleExpand: () => void;
  onToggleSelectGroup: () => void;
  onToggleSelectRow: (row: ClaimRecord) => void;
  onSettleInvoice: () => void;
  onSettleSingleRow: (row: ClaimRecord) => void;
}

function InvoiceGroupRows({
  group,
  isExpanded,
  isAllSelected,
  isPartialSelected,
  selectedInGroup,
  selectedRows,
  onToggleExpand,
  onToggleSelectGroup,
  onToggleSelectRow,
  onSettleInvoice,
  onSettleSingleRow,
}: InvoiceGroupRowsProps) {
  return (
    <>
      <tr
        className={`transition-colors ${
          isAllSelected || isPartialSelected
            ? 'bg-emerald-50/60 dark:bg-emerald-950/25'
            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
        }`}
      >
        <td className="px-3 py-3 text-center">
          <input
            type="checkbox"
            aria-label={`Pilih semua transaksi pada ${group.invoiceLabel}`}
            checked={isAllSelected}
            ref={(el) => {
              if (el) el.indeterminate = isPartialSelected;
            }}
            onChange={onToggleSelectGroup}
            className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
          />
        </td>
        <td className="px-3 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={
                isExpanded
                  ? `Tutup rincian ${group.invoiceLabel}`
                  : `Buka rincian ${group.invoiceLabel}`
              }
              className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
            <div>
              <button
                type="button"
                onClick={onToggleExpand}
                className="font-mono font-bold text-sm text-blue-700 dark:text-blue-400 hover:underline text-left"
              >
                {group.invoiceLabel}
              </button>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Penjamin:{' '}
                <strong className="text-slate-700 dark:text-slate-300">
                  {group.penjamins.join(', ') || '-'}
                </strong>
                {selectedInGroup > 0 && (
                  <span className="ml-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                    ({selectedInGroup} dipilih)
                  </span>
                )}
              </div>
            </div>
          </div>
        </td>
        <td className="px-3 py-3 text-center whitespace-nowrap">
          <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
            {group.items.length} berkas
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {group.unpaidCount > 0
              ? `${group.unpaidCount} belum lunas`
              : 'Semua terverifikasi'}
            {group.allCountInInvoice > group.items.length
              ? ` · total ${group.allCountInInvoice}`
              : ''}
          </div>
        </td>
        <td className="px-3 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
          {formatRupiah(group.totalTagihan)}
        </td>
        <td className="px-3 py-3 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
          {formatRupiah(group.totalBayar)}
        </td>
        <td
          className={`px-3 py-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
            group.totalSelisih > 0
              ? 'text-rose-600 dark:text-rose-400'
              : group.totalSelisih < 0
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {formatRupiah(group.totalSelisih)}
        </td>
        <td className="px-3 py-3 text-center whitespace-nowrap">
          <StatusLabel ket={group.statusLabel} />
        </td>
        <td className="px-3 py-3 text-center whitespace-nowrap">
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleExpand}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              {isExpanded ? 'Tutup' : `Transaksi (${group.items.length})`}
            </button>
            <button
              type="button"
              onClick={onSettleInvoice}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>
                {group.unpaidCount > 0 ? 'Lunaskan Invoice' : 'Ubah Bayar'}
              </span>
            </button>
          </div>
        </td>
      </tr>

      {isExpanded && (
        <tr className="bg-slate-50/80 dark:bg-slate-950/60">
          <td colSpan={8} className="px-4 py-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <div className="px-3.5 py-2 bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Rincian Transaksi pada {group.invoiceLabel} ({group.items.length} berkas)
                </span>
                <button
                  type="button"
                  onClick={onToggleSelectGroup}
                  className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {isAllSelected
                    ? 'Batal Pilih Semua Transaksi Invoice Ini'
                    : 'Pilih Semua Transaksi pada Invoice Ini'}
                </button>
              </div>
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 font-semibold">
                  <tr>
                    <th className="px-3 py-2 w-10 text-center">Pilih</th>
                    <th className="px-3 py-2 text-left">No</th>
                    <th className="px-3 py-2 text-left">Pasien / MRN</th>
                    <th className="px-3 py-2 text-left">Penjamin &amp; Layanan</th>
                    <th className="px-3 py-2 text-left">STS / Bank / Tgl</th>
                    <th className="px-3 py-2 text-right">Tagihan</th>
                    <th className="px-3 py-2 text-right">Terbayar</th>
                    <th className="px-3 py-2 text-right">Selisih</th>
                    <th className="px-3 py-2 text-center">Status</th>
                    <th className="px-3 py-2 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {group.items.map(({ row, piutang }, idx) => {
                    const isChecked = selectedRows.has(row);
                    const selisihVal = Number(row.Selisih) || 0;
                    const statusDisplay = piutang.statusPiutang || row.KET;
                    return (
                      <tr
                        key={`${row.NO}-${row.MRN}-${idx}`}
                        className={
                          isChecked
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }
                      >
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Pilih transaksi ${row.NAMA}`}
                            checked={isChecked}
                            onChange={() => onToggleSelectRow(row)}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-500 dark:text-slate-400">
                          {row.NO}
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {row.NAMA}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            MRN {row.MRN} · {row.ADMISSION_DATE}
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <span className="font-semibold text-slate-700 dark:text-slate-300 mr-1.5">
                            {row.perusahaan}
                          </span>
                          <PelayananLabel jenis={row['Jenis pelayanan']} />
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] whitespace-nowrap">
                          <div>
                            STS {hasFieldValue(row['no sts']) ? row['no sts'] : '-'}
                          </div>
                          <div className="text-slate-400">
                            {hasFieldValue(row['NAMA BANK']) ? row['NAMA BANK'] : '-'} ·{' '}
                            {hasFieldValue(row['tgl pembayaran/rekening koran'])
                              ? row['tgl pembayaran/rekening koran']
                              : '-'}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                          {formatRupiah(row.TOTAL)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {formatRupiah(row['Total Pembayaran'])}
                        </td>
                        <td
                          className={`px-3 py-2 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                            selisihVal > 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : selisihVal < 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {formatRupiah(selisihVal)}
                        </td>
                        <td className="px-3 py-2 text-center whitespace-nowrap">
                          <StatusLabel ket={statusDisplay} />
                        </td>
                        <td className="px-3 py-2 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSettleSingleRow(row)}
                            className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                          >
                            {piutang.isPiutang ? 'Proses' : 'Ubah'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
