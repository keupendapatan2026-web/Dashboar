import { Printer } from 'lucide-react';
import type { ClaimRecord } from '../types/claim';
import { formatRupiah, hasFieldValue, terbilangRupiah } from '../data/initialData';

interface StsGroup {
  sts: string;
  banks: Set<string>;
  penjamins: Set<string>;
  tglBayar: Set<string>;
  count: number;
  tagihan: number;
  bayar: number;
  jasaRsu: number;
  jasaPelayanan: number;
  rfs: number;
  gizi: number;
  dmk: number;
  byLayanan: Record<string, { count: number; tagihan: number; bayar: number }>;
}

interface StsDocumentSectionProps {
  filteredData: ClaimRecord[];
  selectedSts: string;
  onSelectSts: (sts: string) => void;
}

export function buildStsGroups(filteredData: ClaimRecord[]): StsGroup[] {
  const stsGroups: Record<string, StsGroup> = {};
  filteredData.forEach((r) => {
    if (!hasFieldValue(r['no sts'])) return;
    const sts = String(r['no sts']).trim();
    if (!stsGroups[sts]) {
      stsGroups[sts] = {
        sts,
        banks: new Set(),
        penjamins: new Set(),
        tglBayar: new Set(),
        count: 0,
        tagihan: 0,
        bayar: 0,
        jasaRsu: 0,
        jasaPelayanan: 0,
        rfs: 0,
        gizi: 0,
        dmk: 0,
        byLayanan: {},
      };
    }
    const g = stsGroups[sts];
    if (r['NAMA BANK']) g.banks.add(r['NAMA BANK']);
    if (r.perusahaan) g.penjamins.add(r.perusahaan);
    if (r['tgl pembayaran/rekening koran']) g.tglBayar.add(r['tgl pembayaran/rekening koran']);
    g.count += 1;
    g.tagihan += Number(r.TOTAL) || 0;
    g.bayar += Number(r['Total Pembayaran']) || 0;
    g.jasaRsu += Number(r['JASA RSU']) || 0;
    g.jasaPelayanan += Number(r['JASA PELAYANAN']) || 0;
    g.rfs += Number(r.RFS) || 0;
    g.gizi += Number(r.GIZI) || 0;
    g.dmk += Number(r.DMK) || 0;

    const lyn = String(r['Jenis pelayanan'] || 'LAIN LAIN').toUpperCase();
    if (!g.byLayanan[lyn]) g.byLayanan[lyn] = { count: 0, tagihan: 0, bayar: 0 };
    g.byLayanan[lyn].count += 1;
    g.byLayanan[lyn].tagihan += Number(r.TOTAL) || 0;
    g.byLayanan[lyn].bayar += Number(r['Total Pembayaran']) || 0;
  });

  return Object.values(stsGroups).sort((a, b) => Number(a.sts) - Number(b.sts));
}

export function StsDocumentSection({
  filteredData,
  selectedSts,
  onSelectSts,
}: StsDocumentSectionProps) {
  const stsList = buildStsGroups(filteredData);
  const activeGroup =
    stsList.find((g) => g.sts === selectedSts) || stsList[0] || null;

  const stsAccountRows = activeGroup
    ? [
        {
          kode: '4.1.04.16.01.0001',
          uraian: 'Pendapatan Jasa Layanan RSUD (Jasa RSU)',
          val: activeGroup.jasaRsu,
        },
        {
          kode: '4.1.04.16.01.0002',
          uraian: 'Pendapatan Jasa Pelayanan Medis & Keperawatan',
          val: activeGroup.jasaPelayanan,
        },
        {
          kode: '4.1.04.16.01.0003',
          uraian: 'Pendapatan Farmasi, Alkes & Penunjang (RFS)',
          val: activeGroup.rfs,
        },
        {
          kode: '4.1.04.16.01.0004',
          uraian: 'Pendapatan Instalasi Gizi Pasien',
          val: activeGroup.gizi,
        },
        {
          kode: '4.1.04.16.01.0005',
          uraian: 'Pendapatan Administrasi Rekam Medik (DMK)',
          val: activeGroup.dmk,
        },
      ]
    : [];

  return (
    <div className="p-4 sm:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4 no-print">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Rekapitulasi per Nomor STS
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pilih salah satu Nomor STS untuk menampilkan pratinjau dokumen Surat Tanda Setoran (STS) beserta rincian per layanan.
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                <tr>
                  <th className="px-3 py-2.5 text-left">No. STS</th>
                  <th className="px-3 py-2.5 text-center">Bank</th>
                  <th className="px-3 py-2.5 text-center">Jml</th>
                  <th className="px-3 py-2.5 text-right">Total Tagihan</th>
                  <th className="px-3 py-2.5 text-right">Total Setor (Bayar)</th>
                  <th className="px-3 py-2.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {stsList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Tidak ada data STS pada filter saat ini.
                    </td>
                  </tr>
                ) : (
                  stsList.map((g) => {
                    const isSelected = activeGroup?.sts === g.sts;
                    return (
                      <tr
                        key={g.sts}
                        className={
                          isSelected
                            ? 'bg-blue-50/80 dark:bg-blue-950/50 transition-colors'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors'
                        }
                      >
                        <td className="px-3 py-2.5 font-mono font-bold text-blue-700 dark:text-blue-400 whitespace-nowrap">
                          STS {g.sts}
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap font-mono text-xs text-slate-700 dark:text-slate-300">
                          {[...g.banks].join('/')}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono tabular-nums font-medium text-slate-600 dark:text-slate-300">
                          {g.count}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatRupiah(g.tagihan)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {formatRupiah(g.bayar)}
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectSts(g.sts)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                              isSelected
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-950 text-blue-700 dark:text-blue-300'
                            }`}
                          >
                            Lihat STS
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

        <div className="lg:col-span-6">
          <div className="bg-slate-100 dark:bg-slate-800 p-3 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 no-print">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="stsDocumentSelector"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Pilih No. STS:
                </label>
                <select
                  id="stsDocumentSelector"
                  value={activeGroup?.sts || ''}
                  onChange={(e) => onSelectSts(e.target.value)}
                  className="px-3 py-1.5 text-xs font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {stsList.map((g) => (
                    <option key={g.sts} value={g.sts}>
                      No. STS {g.sts} ({[...g.penjamins].join(', ')})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={!activeGroup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak STS</span>
              </button>
            </div>

            {activeGroup ? (
              <div
                id="stsDocumentPreview"
                className="bg-white p-5 sm:p-6 rounded-lg border border-slate-300 text-slate-900 text-xs leading-relaxed"
              >
                <div className="text-center border-b-2 border-slate-800 pb-3 mb-4">
                  <p className="font-bold text-xs tracking-wide uppercase text-slate-600">
                    Pemerintah Provinsi Kalimantan Utara
                  </p>
                  <h4 className="font-extrabold text-base uppercase tracking-tight text-slate-900">
                    RSUD dr. H. JUSUF SK
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Jl. Pulau Irian No. 1, Kampung Satu Skip, Kota Tarakan
                  </p>
                  <div className="mt-2 inline-block px-3 py-1 bg-slate-900 text-white font-bold text-xs tracking-widest uppercase rounded-sm">
                    Surat Tanda Setoran (STS)
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div>
                    <p className="text-[11px] text-slate-500">Nomor STS:</p>
                    <p className="font-bold text-sm font-mono text-blue-700">
                      STS / {activeGroup.sts} / RSUD-JSK / 2026
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">
                      Bank / No. Rekening Tujuan:
                    </p>
                    <p className="font-bold text-slate-800">
                      Bank Kaltimtara · <span className="font-mono">0551505161</span>
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Kanal Kliring / Rek. Koran: {[...activeGroup.banks].join(', ') || '-'}
                    </p>
                  </div>
                </div>

                <div className="mb-3 text-slate-700 space-y-1.5">
                  <p>
                    Harap diterima uang sebesar{' '}
                    <span className="font-bold font-mono tabular-nums text-slate-900 underline">
                      {formatRupiah(activeGroup.bayar)}
                    </span>
                  </p>
                  <p className="text-[11px] italic bg-amber-50/70 border border-amber-200/80 px-2.5 py-1.5 rounded-md text-slate-700">
                    <span className="font-semibold not-italic text-slate-800">
                      Terbilang:
                    </span>{' '}
                    {terbilangRupiah(activeGroup.bayar)}
                  </p>
                  <p className="pt-1">
                    Dengan rincian penerimaan pendapatan BLUD sebagai berikut:
                  </p>
                </div>

                <div className="overflow-x-auto border border-slate-300 rounded-md mb-4">
                  <table className="min-w-full divide-y divide-slate-300 text-[11px]">
                    <thead className="bg-slate-100 font-bold text-slate-800">
                      <tr>
                        <th className="px-2.5 py-2 text-left border-r border-slate-300">
                          Kode / Komponen Tarif
                        </th>
                        <th className="px-2.5 py-2 text-left border-r border-slate-300">
                          Uraian Pendapatan
                        </th>
                        <th className="px-2.5 py-2 text-right">Jumlah (Rp)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {stsAccountRows.map((row) => (
                        <tr key={row.kode}>
                          <td className="px-2.5 py-1.5 font-mono text-[10px] text-slate-600 border-r border-slate-300 whitespace-nowrap">
                            {row.kode}
                          </td>
                          <td className="px-2.5 py-1.5 text-slate-800 border-r border-slate-300">
                            {row.uraian}
                          </td>
                          <td className="px-2.5 py-1.5 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                            {formatRupiah(row.val)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-100 font-bold text-slate-900 border-t border-slate-300">
                      <tr>
                        <td
                          colSpan={2}
                          className="px-2.5 py-2 text-right border-r border-slate-300"
                        >
                          TOTAL NILAI TAGIHAN STS
                        </td>
                        <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                          {formatRupiah(activeGroup.tagihan)}
                        </td>
                      </tr>
                      <tr className="bg-emerald-50 text-emerald-900">
                        <td
                          colSpan={2}
                          className="px-2.5 py-2 text-right border-r border-slate-300"
                        >
                          TOTAL UANG DITERIMA / DISETOR
                        </td>
                        <td className="px-2.5 py-2 text-right font-mono tabular-nums">
                          {formatRupiah(activeGroup.bayar)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="mb-4">
                  <p className="text-[11px] font-bold text-slate-700 mb-1.5">
                    Rincian Tagihan vs Setoran Berdasarkan Jenis Pelayanan:
                  </p>
                  <div className="overflow-x-auto border border-slate-200 rounded-md">
                    <table className="min-w-full divide-y divide-slate-200 text-[10px]">
                      <thead className="bg-slate-50 font-semibold text-slate-700">
                        <tr>
                          <th className="px-2.5 py-1.5 text-left">Jenis Pelayanan</th>
                          <th className="px-2.5 py-1.5 text-center">Berkas</th>
                          <th className="px-2.5 py-1.5 text-right">Tagihan (Rp)</th>
                          <th className="px-2.5 py-1.5 text-right">
                            Terbayar / Setor (Rp)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {Object.entries(activeGroup.byLayanan).map(([lyn, info]) => (
                          <tr key={lyn}>
                            <td className="px-2.5 py-1.5 font-semibold text-slate-700">
                              {lyn}
                            </td>
                            <td className="px-2.5 py-1.5 text-center font-mono tabular-nums text-slate-600">
                              {info.count}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                              {formatRupiah(info.tagihan)}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                              {formatRupiah(info.bayar)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-between gap-4 text-[11px] text-slate-600 pt-2 border-t border-dashed border-slate-300">
                  <div>
                    <p>
                      <span className="font-semibold">Penjamin:</span>{' '}
                      {[...activeGroup.penjamins].join(', ') || '-'}
                    </p>
                    <p>
                      <span className="font-semibold">Tgl Rek. Koran:</span>{' '}
                      {[...activeGroup.tglBayar].join(', ') || '-'}
                    </p>
                    <p>
                      <span className="font-semibold">Jumlah Transaksi:</span>{' '}
                      {activeGroup.count} berkas
                    </p>
                  </div>
                  <div className="text-center sm:text-right">
                    <p>Tarakan, {[...activeGroup.tglBayar][0] || '2026'}</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      Bendahara Penerimaan BLUD
                    </p>
                    <div className="h-10" />
                    <p className="font-bold underline text-slate-900">
                      RSUD dr. H. Jusuf SK
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white p-8 rounded-lg border border-slate-300 text-center text-xs text-slate-500">
                Tidak ada dokumen STS yang dapat ditampilkan pada filter aktif.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
