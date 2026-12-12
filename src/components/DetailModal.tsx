import { useEffect } from 'react';
import { UserCheck, X, Edit3, Trash2 } from 'lucide-react';
import type { ClaimRecord } from '../types/claim';
import { classifyPiutang, formatRupiah, hasFieldValue } from '../data/initialData';
import { StatusLabel } from './StatusText';

interface DetailModalProps {
  row: ClaimRecord | null;
  canEdit?: boolean;
  canDelete?: boolean;
  onClose: () => void;
  onEdit: (row: ClaimRecord) => void;
  onDelete: (row: ClaimRecord) => void;
}

export function DetailModal({
  row,
  canEdit = false,
  canDelete = false,
  onClose,
  onEdit,
  onDelete,
}: DetailModalProps) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && row) onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [row, onClose]);

  if (!row) return null;

  const totalTagihan = Number(row.TOTAL) || 0;
  const komponenItems = [
    { nama: 'JASA RSU (Sarana Rumah Sakit)', nilai: Number(row['JASA RSU']) || 0 },
    {
      nama: 'JASA PELAYANAN (Tenaga Medis & Paramedis)',
      nilai: Number(row['JASA PELAYANAN']) || 0,
    },
    { nama: 'RFS (Farmasi, Laboratorium, Radiologi)', nilai: Number(row.RFS) || 0 },
    { nama: 'GIZI (Pelayanan Nutrisi Pasien)', nilai: Number(row.GIZI) || 0 },
    { nama: 'DMK (Dokumen Medik / Administrasi)', nilai: Number(row.DMK) || 0 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalPatientName"
    >
      <div className="flex items-end sm:items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        />
        <span
          className="hidden sm:inline-block sm:align-middle sm:h-screen"
          aria-hidden="true"
        >
          &#8203;
        </span>

        <div className="relative inline-block align-bottom bg-white dark:bg-slate-900 rounded-xl text-left overflow-hidden shadow-2xl sm:my-8 sm:align-middle sm:max-w-2xl w-full border border-slate-200 dark:border-slate-800">
          <div className="bg-slate-900 dark:bg-slate-950 px-6 py-4 flex items-center justify-between text-white border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-600/20 text-blue-300">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold" id="modalPatientName">
                  {row.NAMA}
                </h3>
                <p className="text-xs text-slate-300 font-mono">
                  MRN {row.MRN} · No. #{row.NO} · Bulan {row['Bulan tagihan']}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Kategori Pendapatan (SUB DATA)
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                  {row['SUB DATA']}
                </p>
              </div>
              <StatusLabel
                ket={classifyPiutang(row).statusPiutang || row.KET}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Penjamin / Perusahaan
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-0.5 block">
                  {row.perusahaan}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Jenis Pelayanan
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-0.5 block">
                  {row['Jenis pelayanan']}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Tgl Masuk / Keluar
                </span>
                <span className="font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5 block">
                  {row.ADMISSION_DATE} s/d {row.DISCHARGE_DATE}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400 block">
                  No. Invoice / No. STS
                </span>
                <span className="font-bold font-mono text-blue-700 dark:text-blue-400 text-sm mt-0.5 block">
                  Inv #{row['no invoice'] || '-'} / STS{' '}
                  {hasFieldValue(row['no sts']) ? row['no sts'] : '-'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Bank Penerima
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-0.5 block">
                  {hasFieldValue(row['NAMA BANK']) ? row['NAMA BANK'] : '-'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Tgl Rekening Koran
                </span>
                <span className="font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5 block">
                  {hasFieldValue(row['tgl pembayaran/rekening koran'])
                    ? row['tgl pembayaran/rekening koran']
                    : '-'}
                </span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                Rincian Komponen Tarif Layanan
              </h4>
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-xs sm:text-sm">
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {komponenItems.map((item) => {
                      const pct =
                        totalTagihan > 0
                          ? ((item.nilai / totalTagihan) * 100).toFixed(1)
                          : '0.0';
                      return (
                        <tr key={item.nama}>
                          <td className="px-3.5 py-2 text-slate-700 dark:text-slate-300 font-medium">
                            {item.nama}
                          </td>
                          <td className="px-3.5 py-2 text-right font-mono tabular-nums text-xs text-slate-400">
                            {pct}%
                          </td>
                          <td className="px-3.5 py-2 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white whitespace-nowrap">
                            {formatRupiah(item.nilai)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-800">
                <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300 block">
                  Total Tagihan
                </span>
                <span className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-blue-900 dark:text-blue-200 mt-0.5 block">
                  {formatRupiah(row.TOTAL)}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-800">
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 block">
                  Total Terbayar
                </span>
                <span className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-emerald-900 dark:text-emerald-200 mt-0.5 block">
                  {formatRupiah(row['Total Pembayaran'])}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-100 dark:border-amber-800">
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 block">
                  Selisih
                </span>
                <span className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-amber-900 dark:text-amber-200 mt-0.5 block">
                  {formatRupiah(row.Selisih)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800 px-6 py-3.5 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(row)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Transaksi</span>
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(row)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950 hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-slate-800 hover:bg-slate-900 text-white transition-colors"
            >
              Tutup Rincian
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
