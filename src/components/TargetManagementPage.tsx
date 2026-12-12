import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Target,
  ArrowLeft,
  PlusCircle,
  Building2,
  Plus,
  Trash2,
  FileDown,
  UploadCloud,
} from 'lucide-react';
import type { ClaimRecord, PenjaminTarget } from '../types/claim';
import { formatRupiah } from '../data/initialData';
import {
  downloadClaimAndPenjaminTemplate,
  parseUploadedWorkbook,
  type ParsedPenjaminImport,
} from '../utils/excelTemplate';

interface TargetManagementPageProps {
  rawData: ClaimRecord[];
  targets: PenjaminTarget[];
  penjaminOptions: string[];
  customPenjamins: string[];
  onAddPenjamin: (name: string) => void;
  onDeleteCustomPenjamin: (name: string) => void;
  onImportPenjamins: (entries: ParsedPenjaminImport[], fileName: string) => void;
  onImportSubKategoris: (entries: string[], fileName: string) => void;
  onSaveTarget: (penjamin: string, nominal: number, periode: string) => void;
  onDeleteTarget: (index: number) => void;
  onBackDashboard: () => void;
  onNotify: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export function TargetManagementPage({
  rawData,
  targets,
  penjaminOptions,
  customPenjamins,
  onAddPenjamin,
  onDeleteCustomPenjamin,
  onImportPenjamins,
  onImportSubKategoris,
  onSaveTarget,
  onDeleteTarget,
  onBackDashboard,
  onNotify,
}: TargetManagementPageProps) {
  const [newPenjaminName, setNewPenjaminName] = useState('');
  const [penjamin, setPenjamin] = useState('');
  const [nominal, setNominal] = useState('');
  const [periode, setPeriode] = useState('Target Tahun 2026');

  const handleAddMasterPenjamin = (e: FormEvent) => {
    e.preventDefault();
    const clean = newPenjaminName.trim().toUpperCase();
    if (!clean) {
      onNotify('Masukkan nama penjamin / perusahaan terlebih dahulu.', 'error');
      return;
    }
    const alreadyExists = penjaminOptions.some(
      (p) => p.trim().toUpperCase() === clean
    );
    if (alreadyExists) {
      onNotify(`Penjamin "${clean}" sudah terdaftar dalam daftar.`, 'info');
      setPenjamin(clean);
      setNewPenjaminName('');
      return;
    }
    onAddPenjamin(clean);
    setPenjamin(clean);
    setNewPenjaminName('');
  };

  const handleSubmitTarget = (e: FormEvent) => {
    e.preventDefault();
    const cleanPenjamin = penjamin.trim().toUpperCase();
    const numNominal = Number(nominal) || 0;
    const cleanPeriode = periode.trim() || 'Target Klaim 2026';

    if (!cleanPenjamin || numNominal <= 0) {
      onNotify('Isi nama penjamin dan nominal target dengan benar.', 'error');
      return;
    }

    onSaveTarget(cleanPenjamin, numNominal, cleanPeriode);
    setPenjamin('');
    setNominal('');
  };

  const handlePenjaminExcelUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result;
        if (!(buffer instanceof ArrayBuffer)) return;
        const { claimRows, penjaminEntries, subKategoriEntries } =
          parseUploadedWorkbook(buffer);
        const derivedFromClaims: ParsedPenjaminImport[] = claimRows
          .map((r) => String(r.perusahaan || '').trim().toUpperCase())
          .filter((p) => p && p !== '-')
          .map((p) => ({
            penjamin: p,
            nominal: 0,
            periode: 'Target Tahun 2026',
          }));
        const combined = [...penjaminEntries, ...derivedFromClaims];
        if (combined.length === 0 && subKategoriEntries.length === 0) {
          onNotify(
            'Tidak ditemukan data Penjamin atau Sub Kategori yang valid pada file Excel tersebut.',
            'error'
          );
          return;
        }
        if (combined.length > 0) {
          onImportPenjamins(combined, file.name);
        }
        if (subKategoriEntries.length > 0) {
          onImportSubKategoris(subKategoriEntries, file.name);
        }
      } catch {
        onNotify(
          'Gagal membaca file Excel. Gunakan template resmi yang disediakan.',
          'error'
        );
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const totalTargetAll = targets.reduce((s, t) => s + (Number(t.nominal) || 0), 0);

  return (
    <div className="space-y-6 no-print">
      {/* Master Daftar Penjamin / Perusahaan */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="bg-slate-900 dark:bg-slate-950 px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-500/20 text-blue-300">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                Master Daftar Penjamin / Perusahaan
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Tambahkan nama penjamin atau perusahaan baru agar langsung muncul pada Input Data, Target, dan Filter Dashboard.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                downloadClaimAndPenjaminTemplate(penjaminOptions, targets);
                onNotify('Template Excel (.xlsx) berhasil diunduh.', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
            >
              <FileDown className="w-4 h-4" />
              <span>Unduh Template Excel</span>
            </button>
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap">
              <UploadCloud className="w-4 h-4" />
              <span>Impor Penjamin Excel</span>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handlePenjaminExcelUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={onBackDashboard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Dashboard</span>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <form
            onSubmit={handleAddMasterPenjamin}
            className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
          >
            <div className="flex-1">
              <label
                htmlFor="masterPenjaminInput"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Tambah Nama Penjamin / Perusahaan Baru <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                id="masterPenjaminInput"
                value={newPenjaminName}
                onChange={(e) => setNewPenjaminName(e.target.value)}
                placeholder="Contoh: MANDIRI INHEALTH, PRUDENTIAL, BPJS KETENAGAKERJAAN, UMUM..."
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Penjamin</span>
            </button>
          </form>

          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                <tr>
                  <th className="px-4 py-2.5 text-left">Nama Penjamin / Perusahaan</th>
                  <th className="px-4 py-2.5 text-center">Jumlah Transaksi</th>
                  <th className="px-4 py-2.5 text-right">Total Tagihan Masuk</th>
                  <th className="px-4 py-2.5 text-center">Sumber</th>
                  <th className="px-4 py-2.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {penjaminOptions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                      Belum ada daftar penjamin terdaftar.
                    </td>
                  </tr>
                ) : (
                  penjaminOptions.map((name) => {
                    const matchingRows = rawData.filter(
                      (r) =>
                        String(r.perusahaan || '').trim().toUpperCase() ===
                        name.trim().toUpperCase()
                    );
                    const totalTagihan = matchingRows.reduce(
                      (s, r) => s + (Number(r.TOTAL) || 0),
                      0
                    );
                    const isCustom = customPenjamins.some(
                      (c) => c.trim().toUpperCase() === name.trim().toUpperCase()
                    );

                    return (
                      <tr
                        key={name}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-white">
                          {name === 'TC' ? 'TC (Trauma Center)' : name}
                        </td>
                        <td className="px-4 py-2.5 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {matchingRows.length} berkas
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {formatRupiah(totalTagihan)}
                        </td>
                        <td className="px-4 py-2.5 text-center text-xs text-slate-500 dark:text-slate-400">
                          {isCustom && matchingRows.length === 0
                            ? 'Tambahan Manual'
                            : isCustom
                            ? 'Manual & Transaksi'
                            : 'Data Transaksi'}
                        </td>
                        <td className="px-4 py-2.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPenjamin(name)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition-colors"
                            >
                              Atur Target
                            </button>
                            {isCustom && (
                              <button
                                type="button"
                                onClick={() => onDeleteCustomPenjamin(name)}
                                title="Hapus dari daftar penjamin manual"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950 hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors"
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
        </div>
      </div>

      {/* Pengaturan Target Pendapatan */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Pengaturan Target Pendapatan per Penjamin / Perusahaan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tetapkan target klaim berdasarkan perusahaan/penjamin dan pantau realisasinya secara real-time.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <form
            onSubmit={handleSubmitTarget}
            className="bg-slate-50 dark:bg-slate-800/60 p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end"
          >
            <div className="lg:col-span-4">
              <label
                htmlFor="targetPenjaminInput"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Penjamin / Perusahaan <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                id="targetPenjaminInput"
                list="listTargetPenjamin"
                value={penjamin}
                onChange={(e) => setPenjamin(e.target.value)}
                required
                placeholder="Pilih atau ketik nama penjamin (misal: BPJS, TC)"
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 uppercase"
              />
              <datalist id="listTargetPenjamin">
                {penjaminOptions.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
            <div className="lg:col-span-3">
              <label
                htmlFor="targetNominalInput"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Nominal Target (Rp) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                id="targetNominalInput"
                min={1}
                step={1}
                value={nominal}
                onChange={(e) => setNominal(e.target.value)}
                required
                placeholder="Contoh: 400000000"
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 text-right font-mono font-bold"
              />
            </div>
            <div className="lg:col-span-3">
              <label
                htmlFor="targetPeriodeLabelInput"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Keterangan / Periode Target
              </label>
              <input
                type="text"
                id="targetPeriodeLabelInput"
                value={periode}
                onChange={(e) => setPeriode(e.target.value)}
                placeholder="Misal: Triwulan I 2026"
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Simpan Target</span>
              </button>
            </div>
          </form>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Daftar Target Penjamin &amp; Evaluasi Realisasi
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Realisasi dihitung dari seluruh tagihan masuk pada masing-masing penjamin.
                </p>
              </div>
              <span className="text-xs font-bold font-mono tabular-nums text-amber-800 dark:text-amber-300">
                Total Seluruh Target: {formatRupiah(totalTargetAll)}
              </span>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                  <tr>
                    <th className="px-4 py-3 text-left">Penjamin / Perusahaan</th>
                    <th className="px-4 py-3 text-left">Keterangan Periode</th>
                    <th className="px-4 py-3 text-right">Target (Rp)</th>
                    <th className="px-4 py-3 text-right">Realisasi Tagihan (Rp)</th>
                    <th className="px-4 py-3 text-right">Selisih Target</th>
                    <th className="px-4 py-3 text-center">Capaian (%)</th>
                    <th className="px-4 py-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {targets.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-400"
                      >
                        Belum ada target penjamin yang disimpan.
                      </td>
                    </tr>
                  ) : (
                    targets.map((t, idx) => {
                      const realisasi = rawData
                        .filter(
                          (r) =>
                            String(r.perusahaan || '').trim().toUpperCase() ===
                            String(t.penjamin).trim().toUpperCase()
                        )
                        .reduce((s, r) => s + (Number(r.TOTAL) || 0), 0);
                      const targetVal = Number(t.nominal) || 0;
                      const selisih = realisasi - targetVal;
                      const pct =
                        targetVal > 0 ? ((realisasi / targetVal) * 100).toFixed(1) : '0.0';

                      return (
                        <tr
                          key={t.id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        >
                          <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                            {t.penjamin}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {t.periode || '-'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            {formatRupiah(targetVal)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                            {formatRupiah(realisasi)}
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                              selisih >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {formatRupiah(selisih)}
                          </td>
                          <td className="px-4 py-3 text-center font-mono tabular-nums">
                            <span
                              className={`font-bold ${
                                Number(pct) >= 100
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {pct}%
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onDeleteTarget(idx)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950 hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
