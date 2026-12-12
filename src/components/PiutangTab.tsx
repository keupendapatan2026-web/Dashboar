import { useMemo, useState } from 'react';
import { AlertTriangle, Calendar } from 'lucide-react';
import type { ClaimRecord, DateBasis } from '../types/claim';
import {
  classifyPiutang,
  formatRupiah,
  hasFieldValue,
  type PiutangStatus,
} from '../data/initialData';
import { PelayananLabel, StatusLabel } from './StatusText';

interface PiutangTabProps {
  filteredData: ClaimRecord[];
  dateBasis: DateBasis;
  dateStart: string;
  dateEnd: string;
  onSelectRow: (row: ClaimRecord) => void;
}

type PiutangFilterMode = 'all' | PiutangStatus;

export function PiutangTab({
  filteredData,
  dateBasis,
  dateStart,
  dateEnd,
  onSelectRow,
}: PiutangTabProps) {
  const [filterMode, setFilterMode] = useState<PiutangFilterMode>('all');

  const allPiutangItems = useMemo(
    () =>
      filteredData
        .map((row) => ({
          row,
          classification: classifyPiutang(row),
        }))
        .filter((item) => item.classification.isPiutang),
    [filteredData]
  );

  const belumLunasItems = useMemo(
    () =>
      allPiutangItems.filter(
        (item) => item.classification.statusPiutang === 'belum lunas'
      ),
    [allPiutangItems]
  );

  const sudahBayarBelumLunasItems = useMemo(
    () =>
      allPiutangItems.filter(
        (item) => item.classification.statusPiutang === 'sudah bayar belum lunas'
      ),
    [allPiutangItems]
  );

  const displayedItems = useMemo(() => {
    if (filterMode === 'belum lunas') return belumLunasItems;
    if (filterMode === 'sudah bayar belum lunas') return sudahBayarBelumLunasItems;
    return allPiutangItems;
  }, [allPiutangItems, belumLunasItems, filterMode, sudahBayarBelumLunasItems]);

  const totalPiutangAll = allPiutangItems.reduce(
    (s, item) => s + item.classification.piutangNominal,
    0
  );
  const totalBelumLunas = belumLunasItems.reduce(
    (s, item) => s + item.classification.piutangNominal,
    0
  );
  const totalSudahBayarBelumLunas = sudahBayarBelumLunasItems.reduce(
    (s, item) => s + item.classification.piutangNominal,
    0
  );

  const sumTagihanDisplayed = displayedItems.reduce(
    (s, item) => s + (Number(item.row.TOTAL) || 0),
    0
  );
  const sumTerbayarDisplayed = displayedItems.reduce(
    (s, item) => s + (Number(item.row['Total Pembayaran']) || 0),
    0
  );
  const sumPiutangDisplayed = displayedItems.reduce(
    (s, item) => s + item.classification.piutangNominal,
    0
  );

  const dateTypeLabel =
    dateBasis === 'ADMISSION_DATE' ? 'Tgl Pelayanan' : 'Tgl Rek. Koran';
  const periodeText =
    dateStart || dateEnd
      ? `${dateTypeLabel}: ${dateStart || 'Awal'} s/d ${dateEnd || 'Akhir'}`
      : 'Semua Tanggal';

  const kompList = [
    {
      label: 'Jasa RSU',
      val: displayedItems.reduce(
        (s, { row }) => s + (Number(row['JASA RSU']) || 0),
        0
      ),
      color: 'text-blue-700 dark:text-blue-400',
    },
    {
      label: 'Jasa Pelayanan',
      val: displayedItems.reduce(
        (s, { row }) => s + (Number(row['JASA PELAYANAN']) || 0),
        0
      ),
      color: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'RFS (Farmasi/Alkes)',
      val: displayedItems.reduce((s, { row }) => s + (Number(row.RFS) || 0), 0),
      color: 'text-indigo-700 dark:text-indigo-400',
    },
    {
      label: 'Gizi',
      val: displayedItems.reduce((s, { row }) => s + (Number(row.GIZI) || 0), 0),
      color: 'text-amber-700 dark:text-amber-400',
    },
    {
      label: 'DMK',
      val: displayedItems.reduce((s, { row }) => s + (Number(row.DMK) || 0), 0),
      color: 'text-slate-700 dark:text-slate-300',
    },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-lg bg-rose-600 text-white shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-rose-950 dark:text-rose-200">
              Monitoring Piutang Klaim &amp; Selisih Pembayaran
            </h3>
            <p className="text-xs sm:text-sm text-rose-800 dark:text-rose-300 mt-0.5 leading-relaxed">
              Mencakup transaksi tanpa No. STS, Tgl Pembayaran, dan Bank (
              <strong>Belum Lunas</strong>) serta transaksi yang sudah memiliki No. STS, Tgl Pembayaran, dan Bank namun masih berselisih (
              <strong>Sudah Bayar Belum Lunas</strong>).
            </p>
            <p className="text-xs font-medium text-rose-700 dark:text-rose-300 mt-1.5 inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Filter Aktif: {periodeText}</span>
            </p>
          </div>
        </div>
        <div className="text-left md:text-right shrink-0">
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            Total Piutang Aktif (Terfilter)
          </p>
          <p className="text-xl font-extrabold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-0.5">
            {formatRupiah(totalPiutangAll)}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            {allPiutangItems.length} berkas ({belumLunasItems.length} belum lunas ·{' '}
            {sudahBayarBelumLunasItems.length} selisih)
          </p>
        </div>
      </div>

      {/* Interactive Category Segmented Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              filterMode === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Semua Piutang{' '}
            <span className="font-mono tabular-nums ml-1">
              ({allPiutangItems.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('belum lunas')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              filterMode === 'belum lunas'
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-rose-50/70 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/50'
            }`}
          >
            Belum Lunas{' '}
            <span className="font-mono tabular-nums ml-1">
              ({belumLunasItems.length} · {formatRupiah(totalBelumLunas)})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('sudah bayar belum lunas')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              filterMode === 'sudah bayar belum lunas'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-amber-50/70 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50'
            }`}
          >
            Sudah Bayar Belum Lunas{' '}
            <span className="font-mono tabular-nums ml-1">
              ({sudahBayarBelumLunasItems.length} ·{' '}
              {formatRupiah(totalSudahBayarBelumLunas)})
            </span>
          </button>
        </div>

        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Menampilkan {displayedItems.length} transaksi piutang
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {kompList.map((k) => (
          <div
            key={k.label}
            className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-3"
          >
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {k.label}
            </p>
            <p className={`text-xs sm:text-sm font-bold font-mono tabular-nums mt-1 ${k.color}`}>
              {formatRupiah(k.val)}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
            <tr>
              <th className="px-3 py-2.5 text-left">No</th>
              <th className="px-3 py-2.5 text-left">Tgl Pelayanan</th>
              <th className="px-3 py-2.5 text-left">Nama Pasien &amp; MRN</th>
              <th className="px-3 py-2.5 text-center">Layanan</th>
              <th className="px-3 py-2.5 text-left">STS / Bank / Tgl Bayar</th>
              <th className="px-3 py-2.5 text-right">Total Tagihan</th>
              <th className="px-3 py-2.5 text-right">Terbayar</th>
              <th className="px-3 py-2.5 text-right text-rose-700 dark:text-rose-400">
                Piutang (Selisih)
              </th>
              <th className="px-3 py-2.5 text-center">Keterangan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {displayedItems.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                >
                  Tidak ada transaksi piutang pada kategori dan filter saat ini.
                </td>
              </tr>
            ) : (
              displayedItems.map(({ row: r, classification }, idx) => {
                const stsText = hasFieldValue(r['no sts'])
                  ? `STS ${r['no sts']}`
                  : 'Tanpa STS';
                const bankText = hasFieldValue(r['NAMA BANK'])
                  ? r['NAMA BANK']
                  : 'Tanpa Bank';
                const tglBayarText = hasFieldValue(r['tgl pembayaran/rekening koran'])
                  ? r['tgl pembayaran/rekening koran']
                  : 'Tanpa Tgl Bayar';
                const invText = hasFieldValue(r['no invoice'])
                  ? `Inv #${r['no invoice']}`
                  : 'Inv -';

                return (
                  <tr
                    key={`${r.NO}-${r.MRN}-${idx}`}
                    onClick={() => onSelectRow(r)}
                    className="hover:bg-rose-50/40 dark:hover:bg-rose-950/30 cursor-pointer transition-colors"
                  >
                    <td className="px-3 py-2.5 font-mono tabular-nums font-semibold text-slate-500 dark:text-slate-400">
                      {r.NO}
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {r.ADMISSION_DATE}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {r.NAMA}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        MRN {r.MRN} · {r.perusahaan}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <PelayananLabel jenis={r['Jenis pelayanan']} />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-xs font-mono">
                      <div className="text-slate-800 dark:text-slate-200 font-medium">
                        {invText} · {stsText}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {bankText} · {tglBayarText}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-800 dark:text-slate-200">
                      {formatRupiah(r.TOTAL)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap text-emerald-600 dark:text-emerald-400">
                      {formatRupiah(r['Total Pembayaran'])}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                      {formatRupiah(classification.piutangNominal)}
                    </td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap">
                      <StatusLabel ket={classification.statusPiutang || r.KET} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {displayedItems.length > 0 && (
            <tfoot className="bg-rose-50/60 dark:bg-rose-950/40 font-bold text-slate-900 dark:text-slate-100 border-t-2 border-rose-200 dark:border-rose-800">
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-3 text-right text-xs text-rose-900 dark:text-rose-200"
                >
                  Total Piutang ({displayedItems.length} Berkas)
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                  {formatRupiah(sumTagihanDisplayed)}
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                  {formatRupiah(sumTerbayarDisplayed)}
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400 whitespace-nowrap">
                  {formatRupiah(sumPiutangDisplayed)}
                </td>
                <td className="px-3 py-3" />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
