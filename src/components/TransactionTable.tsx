import type { ClaimRecord, SortState } from '../types/claim';
import { formatRupiah, hasFieldValue } from '../data/initialData';
import { PelayananLabel, StatusLabel } from './StatusText';

interface TransactionTableProps {
  data: ClaimRecord[];
  sortState: SortState;
  onSort: (col: keyof ClaimRecord) => void;
  currentPage: number;
  rowsPerPage: number;
  totalDatasetCount: number;
  onChangeRowsPerPage: (rows: number) => void;
  onChangePage: (page: number) => void;
  onSelectRow: (row: ClaimRecord) => void;
}

const COLUMNS: { key: keyof ClaimRecord; label: string; align: 'left' | 'center' | 'right' }[] = [
  { key: 'NO', label: 'No', align: 'left' },
  { key: 'NAMA', label: 'Nama Pasien / MRN', align: 'left' },
  { key: 'perusahaan', label: 'Penjamin', align: 'left' },
  { key: 'Jenis pelayanan', label: 'Layanan', align: 'center' },
  { key: 'no sts', label: 'Inv / STS', align: 'center' },
  { key: 'TOTAL', label: 'Total Tagihan', align: 'right' },
  { key: 'Total Pembayaran', label: 'Terbayar', align: 'right' },
  { key: 'Selisih', label: 'Selisih', align: 'right' },
  { key: 'KET', label: 'Status', align: 'center' },
];

export function TransactionTable({
  data,
  sortState,
  onSort,
  currentPage,
  rowsPerPage,
  totalDatasetCount,
  onChangeRowsPerPage,
  onChangePage,
  onSelectRow,
}: TransactionTableProps) {
  const totalRows = data.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * rowsPerPage;
  const endIdx = Math.min(startIdx + rowsPerPage, totalRows);
  const pageData = data.slice(startIdx, endIdx);

  const sumTagihan = data.reduce((s, r) => s + (Number(r.TOTAL) || 0), 0);
  const sumBayar = data.reduce((s, r) => s + (Number(r['Total Pembayaran']) || 0), 0);
  const sumSelisih = data.reduce((s, r) => s + (Number(r.Selisih) || 0), 0);

  const allRowsValue = Math.max(30, totalDatasetCount);

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Daftar Transaksi Pendapatan &amp; Klaim (Sheet: data 1)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Klik header kolom untuk mengurutkan data atau klik baris pasien untuk melihat rincian &amp; pengelolaan.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="rowsPerPageSelect"
            className="text-xs text-slate-600 dark:text-slate-400 font-medium whitespace-nowrap"
          >
            Tampilkan:
          </label>
          <select
            id="rowsPerPageSelect"
            value={rowsPerPage >= allRowsValue ? allRowsValue : rowsPerPage}
            onChange={(e) => onChangeRowsPerPage(Number(e.target.value))}
            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value={10}>10 baris</option>
            <option value={15}>15 baris</option>
            <option value={allRowsValue}>Semua ({totalDatasetCount} baris)</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold select-none">
            <tr>
              {COLUMNS.map((col) => {
                const isSorted = sortState.column === col.key;
                const alignClass =
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                    ? 'text-center'
                    : 'text-left';
                return (
                  <th
                    key={String(col.key)}
                    scope="col"
                    onClick={() => onSort(col.key)}
                    className={`px-3 py-2.5 ${alignClass} cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors whitespace-nowrap`}
                  >
                    {col.label}{' '}
                    <span
                      className={
                        isSorted
                          ? 'text-blue-600 dark:text-blue-400 font-bold'
                          : 'text-slate-400'
                      }
                    >
                      {isSorted ? (sortState.direction === 'asc' ? '↑' : '↓') : '↕'}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {pageData.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                >
                  Tidak ada data transaksi yang sesuai dengan filter aktif.
                </td>
              </tr>
            ) : (
              pageData.map((row, idx) => {
                const selisihVal = Number(row.Selisih) || 0;
                const selisihClass =
                  selisihVal > 0
                    ? 'text-rose-600 dark:text-rose-400 font-bold'
                    : selisihVal < 0
                    ? 'text-amber-600 dark:text-amber-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400';

                return (
                  <tr
                    key={`${row.NO}-${row.MRN}-${idx}`}
                    onClick={() => onSelectRow(row)}
                    className="hover:bg-blue-50/60 dark:hover:bg-slate-800/70 cursor-pointer transition-colors"
                  >
                    <td className="px-3 py-2.5 font-mono tabular-nums font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {row.NO}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {row.NAMA}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono tabular-nums">
                        <span>MRN {row.MRN}</span>
                        <span aria-hidden="true">·</span>
                        <span>{row.ADMISSION_DATE}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {row.perusahaan}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        Bank: {hasFieldValue(row['NAMA BANK']) ? row['NAMA BANK'] : '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap">
                      <PelayananLabel jenis={row['Jenis pelayanan']} />
                    </td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap font-mono tabular-nums">
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Inv #{row['no invoice'] || '-'}
                      </span>
                      <span className="block text-[11px] font-bold text-blue-600 dark:text-blue-400">
                        STS {hasFieldValue(row['no sts']) ? row['no sts'] : '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatRupiah(row.TOTAL)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {formatRupiah(row['Total Pembayaran'])}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap ${selisihClass}`}
                    >
                      {formatRupiah(selisihVal)}
                    </td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap">
                      <StatusLabel ket={row.KET} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {pageData.length > 0 && (
            <tfoot className="bg-slate-50 dark:bg-slate-800/80 font-bold text-slate-800 dark:text-slate-100 border-t-2 border-slate-200 dark:border-slate-700">
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-3 text-right text-xs tracking-wide text-slate-600 dark:text-slate-300"
                >
                  Total ({data.length} Transaksi Terfilter)
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                  {formatRupiah(sumTagihan)}
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                  {formatRupiah(sumBayar)}
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400 whitespace-nowrap">
                  {formatRupiah(sumSelisih)}
                </td>
                <td className="px-3 py-3" />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
        <div className="font-mono tabular-nums">
          {totalRows === 0
            ? 'Menampilkan 0 data'
            : `Menampilkan ${startIdx + 1} – ${endIdx} dari ${totalRows} data`}
        </div>
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
              if (
                totalPages > 8 &&
                p !== 1 &&
                p !== totalPages &&
                Math.abs(p - safePage) > 2
              ) {
                if (p === 2 || p === totalPages - 1) {
                  return (
                    <span key={`dots-${p}`} className="px-2 text-slate-400">
                      ...
                    </span>
                  );
                }
                return null;
              }
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => onChangePage(p)}
                  className={`px-3 py-1.5 rounded-lg font-mono tabular-nums transition-colors ${
                    p === safePage
                      ? 'bg-blue-600 text-white font-bold'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
