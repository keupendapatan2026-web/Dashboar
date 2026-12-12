import { useEffect, useState, type ChangeEvent, type DragEvent } from 'react';
import * as XLSX from 'xlsx';
import {
  RefreshCw,
  CloudDownload,
  CloudUpload,
  UploadCloud,
  FileSpreadsheet,
  FolderOpen,
  FileDown,
  DownloadCloud,
  CheckCircle2,
  FileText,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import type {
  ClaimRecord,
  JaminanSubpendapatanItem,
  PenjaminTarget,
  SignatoryItem,
} from '../types/claim';
import { formatRupiah } from '../data/initialData';
import {
  downloadClaimAndPenjaminTemplate,
  parseUploadedWorkbook,
  type ParsedPenjaminImport,
} from '../utils/excelTemplate';

interface DataTransferPageProps {
  rawData: ClaimRecord[];
  filteredData: ClaimRecord[];
  targets: PenjaminTarget[];
  penjaminOptions: string[];
  gasUrl: string;
  sheetUrl: string;
  autoSyncEnabled: boolean;
  syncStatusText: string;
  syncStateType: 'connected' | 'syncing' | 'local';
  onChangeGasUrl: (url: string) => void;
  onChangeSheetUrl: (url: string) => void;
  onToggleAutoSync: (enabled: boolean) => void;
  onPullFromGas: () => void;
  onPushToGas: () => void;
  onImportRows: (rows: ClaimRecord[], mode: 'replace' | 'append', fileName: string) => void;
  onImportPenjamins: (entries: ParsedPenjaminImport[], fileName: string) => void;
  onImportSubKategoris: (entries: string[], fileName: string) => void;
  onImportJaminanSubpendapatan?: (entries: JaminanSubpendapatanItem[], fileName: string) => void;
  onImportTandaTangan?: (entries: SignatoryItem[], fileName: string) => void;
  onRestoreDefault: () => void;
  onNotify: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const GAS_JAMINAN_SNIPPET = `function sheetToObjects_(sheet) {
  if (!sheet) return [];
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headerIdx = 0;
  for (var r = 0; r < Math.min(4, values.length - 1); r++) {
    var nonEmpty = values[r].filter(function (c) { return String(c).trim() !== ''; }).length;
    if (nonEmpty >= 2) { headerIdx = r; break; }
  }
  var headers = values[headerIdx].map(function (h) { return String(h).trim(); });
  return values.slice(headerIdx + 1).map(function (row) {
    var obj = {};
    headers.forEach(function (h, i) { if (h) obj[h] = row[i]; });
    return obj;
  });
}

function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var action = (e && e.parameter && e.parameter.action) || 'getAll';
  var props = PropertiesService.getScriptProperties();
  var lastUpdated = props.getProperty('LAST_UPDATED') || new Date().toISOString();

  if (action === 'checkVersion') {
    return ContentService.createTextOutput(
      JSON.stringify({ status: 'success', lastUpdated: lastUpdated })
    ).setMimeType(ContentService.MimeType.JSON);
  }

  var dataSheet = ss.getSheetByName('data 1') || ss.getSheets()[0];
  var targetSheet = ss.getSheetByName('targets');
  var jaminanSheet = ss.getSheetByName('JAMINAN_SUBPENDAPATAN');
  var tandaTanganSheet = ss.getSheetByName('TANDA TANGAN');

  return ContentService.createTextOutput(
    JSON.stringify({
      status: 'success',
      lastUpdated: lastUpdated,
      spreadsheetUrl: ss.getUrl(),
      data: sheetToObjects_(dataSheet),
      targets: sheetToObjects_(targetSheet),
      jaminanSubpendapatan: sheetToObjects_(jaminanSheet),
      tandaTangan: sheetToObjects_(tandaTanganSheet)
    })
  ).setMimeType(ContentService.MimeType.JSON);
}`;

export function DataTransferPage({
  rawData,
  filteredData,
  targets,
  penjaminOptions,
  gasUrl,
  sheetUrl,
  autoSyncEnabled,
  syncStatusText,
  syncStateType,
  onChangeGasUrl,
  onChangeSheetUrl,
  onToggleAutoSync,
  onPullFromGas,
  onPushToGas,
  onImportRows,
  onImportPenjamins,
  onImportSubKategoris,
  onImportJaminanSubpendapatan,
  onImportTandaTangan,
  onRestoreDefault,
  onNotify,
}: DataTransferPageProps) {
  const [uploadMode, setUploadMode] = useState<'replace' | 'append'>('replace');
  const [exportScope, setExportScope] = useState<'filtered' | 'all'>('filtered');
  const [urlDraft, setUrlDraft] = useState(gasUrl);
  const [sheetUrlDraft, setSheetUrlDraft] = useState(sheetUrl);
  const [settingsOpen, setSettingsOpen] = useState(!sheetUrl);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useEffect(() => {
    setUrlDraft(gasUrl);
  }, [gasUrl]);

  useEffect(() => {
    setSheetUrlDraft(sheetUrl);
    if (sheetUrl) setSettingsOpen(false);
  }, [sheetUrl]);

  const validSheetHref = /^https?:\/\//i.test(sheetUrl.trim())
    ? sheetUrl.trim()
    : '';

  const exportTargetList = exportScope === 'all' ? rawData : filteredData;
  const exportTotalNominal = exportTargetList.reduce(
    (s, r) => s + (Number(r.TOTAL) || 0),
    0
  );

  const processExcelFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result;
        if (!(buffer instanceof ArrayBuffer)) return;

        const {
          claimRows,
          penjaminEntries,
          subKategoriEntries,
          jaminanSubpendapatanEntries,
          tandaTanganEntries,
        } = parseUploadedWorkbook(buffer);

        if (
          claimRows.length === 0 &&
          penjaminEntries.length === 0 &&
          subKategoriEntries.length === 0 &&
          jaminanSubpendapatanEntries.length === 0 &&
          tandaTanganEntries.length === 0
        ) {
          onNotify(
            'Tidak ditemukan baris transaksi, daftar penjamin, sub pendapatan, atau tanda tangan yang valid pada file Excel tersebut.',
            'error'
          );
          return;
        }

        if (penjaminEntries.length > 0) {
          onImportPenjamins(penjaminEntries, file.name);
        }

        if (subKategoriEntries.length > 0) {
          onImportSubKategoris(subKategoriEntries, file.name);
        }

        if (jaminanSubpendapatanEntries.length > 0 && onImportJaminanSubpendapatan) {
          onImportJaminanSubpendapatan(jaminanSubpendapatanEntries, file.name);
        }

        if (tandaTanganEntries.length > 0 && onImportTandaTangan) {
          onImportTandaTangan(tandaTanganEntries, file.name);
        }

        if (claimRows.length > 0) {
          onImportRows(claimRows, uploadMode, file.name);
        }
      } catch {
        onNotify(
          'Gagal membaca file Excel. Pastikan format kolom sesuai template.',
          'error'
        );
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processExcelFile(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processExcelFile(file);
  };

  const downloadTemplate = () => {
    downloadClaimAndPenjaminTemplate(penjaminOptions, targets);
    onNotify(
      'Template Excel (.xlsx) dengan sheet data 1, penjamin, JAMINAN_SUBPENDAPATAN, dan panduan berhasil diunduh.',
      'success'
    );
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(GAS_JAMINAN_SNIPPET);
      setCopiedSnippet(true);
      onNotify('Kode Apps Script untuk sheet JAMINAN_SUBPENDAPATAN berhasil disalin.', 'success');
      setTimeout(() => setCopiedSnippet(false), 2500);
    } catch {
      onNotify('Gagal menyalin otomatis. Pilih teks kode secara manual.', 'info');
    }
  };

  const exportToExcel = () => {
    if (exportTargetList.length === 0) {
      onNotify('Tidak ada data untuk diunduh pada cakupan terpilih.', 'error');
      return;
    }
    const ws = XLSX.utils.json_to_sheet(exportTargetList);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'data 1');
    XLSX.writeFile(
      wb,
      `Laporan_Klaim_RSUD_JusufSK_${
        exportScope === 'all' ? 'Semua' : 'Terfilter'
      }_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
    onNotify(
      `File Excel (${exportTargetList.length} transaksi) berhasil diunduh.`,
      'success'
    );
  };

  const exportToCSV = () => {
    if (exportTargetList.length === 0) {
      onNotify('Tidak ada data untuk diunduh pada cakupan terpilih.', 'error');
      return;
    }
    const headers = Object.keys(exportTargetList[0]) as (keyof ClaimRecord)[];
    const csvRows = [
      headers.join(','),
      ...exportTargetList.map((row) =>
        headers
          .map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Klaim_RSUD_JusufSK_${
      exportScope === 'all' ? 'Semua' : 'Terfilter'
    }_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(
      `File CSV (${exportTargetList.length} transaksi) berhasil diunduh.`,
      'success'
    );
  };

  const syncStateLabel =
    syncStateType === 'syncing'
      ? 'Menyinkronkan...'
      : syncStateType === 'connected'
      ? 'Tersinkron Otomatis'
      : 'Mode Lokal';

  return (
    <div className="space-y-6 no-print">
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400">
              <RefreshCw
                className={`w-5 h-5 ${syncStateType === 'syncing' ? 'animate-spin' : ''}`}
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Sinkronisasi Google Sheets (Apps Script Web App)
                </h3>
                <span className="text-xs text-slate-400" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`text-xs font-semibold ${
                    syncStateType === 'connected'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : syncStateType === 'syncing'
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {syncStateLabel}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Perubahan data pada Google Sheets dideteksi otomatis saat URL Web App aktif terhubung.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer bg-slate-50 dark:bg-slate-800 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
            <input
              type="checkbox"
              checked={autoSyncEnabled}
              onChange={(e) => onToggleAutoSync(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
            />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Auto-Sync Real-Time (5 dtk)
            </span>
          </label>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-lg border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <p className="text-slate-600 dark:text-slate-300">
              <span className="font-semibold">Mode Koneksi:</span>{' '}
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {gasUrl ? 'Web App URL Apps Script' : 'Mode Penyimpanan Lokal Browser'}
              </span>
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              <span className="font-semibold">Status Terakhir:</span> {syncStatusText}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {validSheetHref ? (
              <a
                href={validSheetHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Buka Google Sheet</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(true);
                  onNotify(
                    'Tempel tautan Google Sheet Anda pada kolom di bawah, lalu klik Simpan Link Sheet.',
                    'info'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Buka Google Sheet</span>
              </button>
            )}
            <button
              type="button"
              onClick={onPullFromGas}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap"
            >
              <CloudDownload className="w-4 h-4" />
              <span>Sinkronkan Sekarang</span>
            </button>
            <button
              type="button"
              onClick={onPushToGas}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
            >
              <CloudUpload className="w-4 h-4" />
              <span>Dorong Data Lokal ke Sheets</span>
            </button>
          </div>
        </div>

        <details
          open={settingsOpen}
          onToggle={(e) => setSettingsOpen((e.currentTarget as HTMLDetailsElement).open)}
          className="text-xs text-slate-500 dark:text-slate-400"
        >
          <summary className="cursor-pointer font-semibold hover:text-indigo-600 dark:hover:text-indigo-400 select-none">
            Pengaturan Tautan Google Sheet &amp; URL Web App Google Apps Script
          </summary>
          <div className="mt-3 space-y-3 bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="googleSheetUrlInput"
                  className="font-semibold text-slate-700 dark:text-slate-300"
                >
                  Tautan File Google Sheet (Tempat Data Tersimpan)
                </label>
                <a
                  href="https://docs.google.com/spreadsheets/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <span>Cari di Google Sheets</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="googleSheetUrlInput"
                  type="url"
                  value={sheetUrlDraft}
                  onChange={(e) => setSheetUrlDraft(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = sheetUrlDraft.trim();
                    if (clean && !/^https?:\/\//i.test(clean)) {
                      onNotify(
                        'Gunakan URL lengkap yang diawali https://docs.google.com/spreadsheets/...',
                        'error'
                      );
                      return;
                    }
                    onChangeSheetUrl(clean);
                  }}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap"
                >
                  Simpan Link Sheet
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="gasWebAppUrlInput"
                className="block font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                URL Web App Google Apps Script
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="gasWebAppUrlInput"
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg font-mono"
                />
                <button
                  type="button"
                  onClick={() => onChangeGasUrl(urlDraft.trim())}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white whitespace-nowrap"
                >
                  Simpan &amp; Sinkronkan
                </button>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    Sinkronisasi Otomatis Sheet <span className="font-mono">JAMINAN_SUBPENDAPATAN</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Agar kolom <span className="font-mono font-semibold">PENJAMIN</span> dan{' '}
                    <span className="font-mono font-semibold">SUB KATAGORI</span> ditarik otomatis saat sinkronisasi, pastikan fungsi{' '}
                    <span className="font-mono">doGet</span> pada Google Apps Script Anda menyertakan kode berikut:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopySnippet}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white whitespace-nowrap"
                >
                  {copiedSnippet ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Kode Apps Script</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto leading-relaxed">
                {GAS_JAMINAN_SNIPPET}
              </pre>
            </div>
          </div>
        </details>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Unggah File Excel (.xlsx / .xls)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sistem otomatis membaca sheet{' '}
                  <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-700 dark:text-slate-300 font-mono">
                    data 1
                  </code>
                  ,{' '}
                  <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-700 dark:text-slate-300 font-mono">
                    penjamin
                  </code>
                  , dan{' '}
                  <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-700 dark:text-slate-300 font-mono">
                    JAMINAN_SUBPENDAPATAN
                  </code>
                  , dan{' '}
                  <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-700 dark:text-slate-300 font-mono">
                    TANDA TANGAN
                  </code>
                  .
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Mode Pemrosesan Data Unggahan:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-blue-400">
                  <input
                    type="radio"
                    name="uploadMode"
                    value="replace"
                    checked={uploadMode === 'replace'}
                    onChange={() => setUploadMode('replace')}
                    className="mt-0.5 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block">
                      Ganti Seluruh Data
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Menimpa dataset aktif dengan file Excel baru.
                    </span>
                  </div>
                </label>
                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-blue-400">
                  <input
                    type="radio"
                    name="uploadMode"
                    value="append"
                    checked={uploadMode === 'append'}
                    onChange={() => setUploadMode('append')}
                    className="mt-0.5 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block">
                      Gabungkan (Append)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Menambahkan baris baru ke data yang sudah ada.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            <label
              htmlFor="excelUploadInput"
              onDragEnter={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={handleDrop}
              className={`cursor-pointer border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition-colors ${
                isDragging
                  ? 'border-blue-600 bg-blue-100/70 dark:bg-blue-950/60'
                  : 'border-blue-300 dark:border-blue-800 hover:border-blue-500 bg-blue-50/40 dark:bg-blue-950/20 hover:bg-blue-50/80 dark:hover:bg-blue-950/40'
              }`}
            >
              <div className="w-11 h-11 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-slate-800 dark:text-white">
                Klik untuk memilih file atau seret file ke sini
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Mendukung format <span className="font-semibold">.xlsx</span> dan{' '}
                <span className="font-semibold">.xls</span> (Maks. 50MB)
              </p>
              <span className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white">
                <FolderOpen className="w-4 h-4" />
                <span>Pilih Berkas Excel</span>
              </span>
              <input
                type="file"
                id="excelUploadInput"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={downloadTemplate}
              className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:text-blue-800 font-semibold"
            >
              <FileDown className="w-4 h-4" />
              <span>Unduh Template Excel Lengkap (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={onRestoreDefault}
              className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset ke 30 Data Bawaan</span>
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400">
                <DownloadCloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Download &amp; Ekspor Laporan Data
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Unduh rekonsiliasi data klaim &amp; pendapatan ke dalam format Excel atau CSV.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <p className="font-bold text-slate-700 dark:text-slate-300">
                Pilih Cakupan Data yang Akan Diunduh:
              </p>
              <label className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-emerald-400">
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="exportScope"
                    value="filtered"
                    checked={exportScope === 'filtered'}
                    onChange={() => setExportScope('filtered')}
                    className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block">
                      Sesuai Filter Dashboard Aktif
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Hanya mengekspor transaksi yang lolos penyaringan saat ini.
                    </span>
                  </div>
                </div>
                <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-300 font-bold shrink-0">
                  {filteredData.length} baris
                </span>
              </label>

              <label className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-emerald-400">
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="exportScope"
                    value="all"
                    checked={exportScope === 'all'}
                    onChange={() => setExportScope('all')}
                    className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100 block">
                      Seluruh Dataset Aktif
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Mengekspor seluruh data termasuk entri input manual.
                    </span>
                  </div>
                </div>
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 font-bold shrink-0">
                  {rawData.length} baris
                </span>
              </label>
            </div>

            <div className="p-4 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 flex items-center justify-between">
              <div>
                <p className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                  Estimasi Total Tagihan pada File Unduhan:
                </p>
                <p className="text-lg font-extrabold font-mono tabular-nums text-emerald-900 dark:text-emerald-200 mt-0.5">
                  {formatRupiah(exportTotalNominal)}
                </p>
              </div>
              <CheckCircle2 className="w-6 h-6 text-emerald-600/70" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={exportToExcel}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Download Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={exportToCSV}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold bg-slate-800 hover:bg-slate-900 text-white transition-colors whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>Download CSV (.csv)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
