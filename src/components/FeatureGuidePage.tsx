import { useState } from 'react';
import { ArrowLeft, BookOpen, FileDown, Search } from 'lucide-react';
import { GUIDE_METADATA, GUIDE_SECTIONS } from '../data/featureGuideData';
import { downloadFeatureGuidePdf } from '../utils/featureGuidePdf';

interface FeatureGuidePageProps {
  onBackDashboard: () => void;
  onNotify: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export function FeatureGuidePage({
  onBackDashboard,
  onNotify,
}: FeatureGuidePageProps) {
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [query, setQuery] = useState('');

  const handleDownloadPdf = () => {
    try {
      const fileName = downloadFeatureGuidePdf();
      onNotify(`File PDF "${fileName}" berhasil dibuat dan diunduh.`, 'success');
    } catch {
      onNotify('Gagal membuat file PDF panduan fitur.', 'error');
    }
  };

  const q = query.trim().toLowerCase();
  const visibleSections = GUIDE_SECTIONS.filter((sec) => {
    if (selectedSectionId !== 'all' && sec.id !== selectedSectionId) {
      return false;
    }
    if (!q) return true;
    const inHeader =
      sec.judul.toLowerCase().includes(q) || sec.ringkasan.toLowerCase().includes(q);
    const inBullets = sec.poinUtama.some((p) => p.toLowerCase().includes(q));
    const inTable = sec.tabelBaris.some(
      (r) =>
        r.fitur.toLowerCase().includes(q) ||
        r.fungsi.toLowerCase().includes(q) ||
        r.caraPakai.toLowerCase().includes(q)
    );
    return inHeader || inBullets || inTable;
  });

  return (
    <div className="space-y-6 no-print">
      {/* Header Banner */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="bg-slate-900 dark:bg-slate-950 px-6 py-5 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-lg bg-blue-600/20 text-blue-300 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-300 font-medium">
                {GUIDE_METADATA.instansi} · {GUIDE_METADATA.versi}
              </p>
              <h2 className="text-lg sm:text-xl font-bold mt-0.5 text-balance">
                {GUIDE_METADATA.judulDokumen} — {GUIDE_METADATA.subJudul}
              </h2>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Dokumentasi resmi seluruh modul aplikasi termasuk logika Monitoring Piutang, filter Sub Pendapatan &amp; Penjamin, dokumen STS, target, serta sinkronisasi Google Sheets &amp; Excel.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4" />
              <span>Download Panduan Fitur (.pdf)</span>
            </button>
            <button
              type="button"
              onClick={onBackDashboard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Dashboard</span>
            </button>
          </div>
        </div>

        {/* Filter & Section Selector Bar */}
        <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/40">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedSectionId('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                selectedSectionId === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Semua Modul ({GUIDE_SECTIONS.length})
            </button>
            {GUIDE_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSectionId(sec.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  selectedSectionId === sec.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="font-mono mr-1">{sec.nomor}.</span>
                <span>{sec.judul.split(',')[0]}</span>
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari penjelasan fitur..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </section>

      {/* Guide Sections */}
      {visibleSections.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Tidak ditemukan penjelasan fitur yang cocok dengan pencarian &ldquo;{query}&rdquo;.
        </section>
      ) : (
        <div className="space-y-5">
          {visibleSections.map((sec) => (
            <section
              key={sec.id}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
            >
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3.5">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  <span className="font-mono text-blue-600 dark:text-blue-400 mr-2">
                    {sec.nomor}.
                  </span>
                  {sec.judul}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed max-w-4xl">
                  {sec.ringkasan}
                </p>
              </div>

              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
                {sec.poinUtama.map((poin) => (
                  <li key={poin} className="leading-relaxed">
                    {poin}
                  </li>
                ))}
              </ul>

              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold">
                    <tr>
                      <th className="px-4 py-2.5 text-left w-1/4">{sec.tabelHeader[0]}</th>
                      <th className="px-4 py-2.5 text-left w-3/8">{sec.tabelHeader[1]}</th>
                      <th className="px-4 py-2.5 text-left w-3/8">{sec.tabelHeader[2]}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                    {sec.tabelBaris.map((row) => (
                      <tr
                        key={row.fitur}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white align-top">
                          {row.fitur}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 align-top leading-relaxed">
                          {row.fungsi}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 align-top leading-relaxed">
                          {row.caraPakai}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
