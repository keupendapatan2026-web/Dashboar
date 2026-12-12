import { useEffect, useMemo, useRef } from 'react';
import Chart from 'chart.js/auto';
import type {
  ChartConfigState,
  ClaimRecord,
  DateBasis,
  GlobalPeriodGrain,
} from '../types/claim';
import {
  classifyPiutang,
  formatCompactRupiah,
  formatPeriodBucket,
  formatPeriodLabelReadable,
  formatRupiah,
  getGlobalPeriodBucketInfo,
} from '../data/initialData';

interface ChartsSectionProps {
  filteredData: ClaimRecord[];
  chartConfig: ChartConfigState;
  onChangeConfig: (next: ChartConfigState) => void;
  isDark: boolean;
}

const GLOBAL_SLICER_OPTIONS: Array<{ id: GlobalPeriodGrain; label: string }> = [
  { id: 'day', label: 'Per Hari' },
  { id: 'week', label: 'Per Minggu' },
  { id: 'month', label: 'Per Bulan' },
  { id: 'quarter', label: 'Per Triwulan' },
  { id: 'semester', label: 'Per Semester' },
  { id: 'year', label: 'Per Tahun' },
];

export function ChartsSection({
  filteredData,
  chartConfig,
  onChangeConfig,
  isDark,
}: ChartsSectionProps) {
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const globalCanvasRef = useRef<HTMLCanvasElement>(null);

  const mainChartRef = useRef<Chart | null>(null);
  const globalChartRef = useRef<Chart | null>(null);

  const globalSeries = useMemo(() => {
    const bucketMap = new Map<
      string,
      {
        label: string;
        tooltipTitle: string;
        tagihan: number;
        terbayar: number;
        piutang: number;
        count: number;
      }
    >();

    let totalTagihan = 0;
    let totalTerbayar = 0;
    let totalPiutang = 0;

    filteredData.forEach((r) => {
      const info = getGlobalPeriodBucketInfo(
        r[chartConfig.globalDateBasis],
        chartConfig.globalGrain
      );
      const tagihan = Number(r.TOTAL) || 0;
      const terbayar = Number(r['Total Pembayaran']) || 0;
      const piutangInfo = classifyPiutang(r);
      const piutang = piutangInfo.isPiutang ? piutangInfo.piutangNominal : 0;

      totalTagihan += tagihan;
      totalTerbayar += terbayar;
      totalPiutang += piutang;

      const existing = bucketMap.get(info.key);
      if (existing) {
        existing.tagihan += tagihan;
        existing.terbayar += terbayar;
        existing.piutang += piutang;
        existing.count += 1;
      } else {
        bucketMap.set(info.key, {
          label: info.label,
          tooltipTitle: info.tooltipTitle,
          tagihan,
          terbayar,
          piutang,
          count: 1,
        });
      }
    });

    const sortedKeys = [...bucketMap.keys()].sort((a, b) => {
      if (a === '__NO_DATE__') return 1;
      if (b === '__NO_DATE__') return -1;
      return a.localeCompare(b);
    });

    const buckets = sortedKeys.map((k) => bucketMap.get(k)!);
    return {
      buckets,
      totalTagihan,
      totalTerbayar,
      totalPiutang,
    };
  }, [filteredData, chartConfig.globalDateBasis, chartConfig.globalGrain]);

  useEffect(() => {
    const tickColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? '#1e293b' : '#f1f5f9';
    const legendColor = isDark ? '#e2e8f0' : '#334155';
    Chart.defaults.color = isDark ? '#cbd5e1' : '#475569';

    // 1. Dynamic Main Chart (Pendapatan per Jaminan / Jenis Layanan)
    if (mainCanvasRef.current && filteredData.length > 0) {
      mainChartRef.current?.destroy();
      const ctx = mainCanvasRef.current.getContext('2d');
      if (ctx) {
        const groupField: keyof ClaimRecord =
          chartConfig.category === 'jaminan' ? 'perusahaan' : 'Jenis pelayanan';
        const palette = [
          '#2563eb',
          '#10b981',
          '#f59e0b',
          '#8b5cf6',
          '#ec4899',
          '#06b6d4',
          '#f97316',
        ];

        if (chartConfig.timeGrain === 'summary') {
          const aggMap: Record<string, { tagihan: number; bayar: number }> = {};
          filteredData.forEach((r) => {
            const key = String(r[groupField] || 'Lainnya').trim();
            if (!aggMap[key]) aggMap[key] = { tagihan: 0, bayar: 0 };
            aggMap[key].tagihan += Number(r.TOTAL) || 0;
            aggMap[key].bayar += Number(r['Total Pembayaran']) || 0;
          });
          const labels = Object.keys(aggMap);
          mainChartRef.current = new Chart(ctx, {
            type: 'bar',
            data: {
              labels: labels.map((l) => (l === 'TC' ? 'TC (Trauma Center)' : l)),
              datasets: [
                {
                  label: 'Total Tagihan',
                  data: labels.map((k) => aggMap[k].tagihan),
                  backgroundColor: '#3b82f6',
                  borderRadius: 6,
                  barPercentage: 0.75,
                },
                {
                  label: 'Total Terbayar',
                  data: labels.map((k) => aggMap[k].bayar),
                  backgroundColor: '#10b981',
                  borderRadius: 6,
                  barPercentage: 0.75,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: 'top',
                  labels: {
                    color: legendColor,
                    usePointStyle: true,
                    boxWidth: 8,
                    font: { size: 11, family: 'Plus Jakarta Sans' },
                  },
                },
                tooltip: {
                  callbacks: {
                    label: (c) => `${c.dataset.label}: ${formatRupiah(Number(c.raw))}`,
                  },
                },
              },
              scales: {
                x: {
                  grid: { display: false },
                  ticks: { color: tickColor, font: { size: 10, family: 'Plus Jakarta Sans' } },
                },
                y: {
                  border: { display: false },
                  grid: { color: gridColor },
                  ticks: {
                    color: tickColor,
                    font: { size: 10, family: 'JetBrains Mono' },
                    callback: (v) => formatCompactRupiah(Number(v)),
                  },
                },
              },
            },
          });
        } else {
          const periodSet = new Set<string>();
          const seriesKeysSet = new Set<string>();
          const matrix: Record<string, Record<string, number>> = {};

          filteredData.forEach((r) => {
            const bucket = formatPeriodBucket(r[chartConfig.dateBasis], chartConfig.timeGrain);
            const sKey = String(r[groupField] || 'Lainnya').trim();
            periodSet.add(bucket);
            seriesKeysSet.add(sKey);
            if (!matrix[bucket]) matrix[bucket] = {};
            matrix[bucket][sKey] = (matrix[bucket][sKey] || 0) + (Number(r.TOTAL) || 0);
          });

          const sortedPeriods = [...periodSet].sort((a, b) => a.localeCompare(b));
          const seriesKeys = [...seriesKeysSet];
          const datasets = seriesKeys.map((sKey, idx) => ({
            label: sKey === 'TC' ? 'TC (Trauma Center)' : sKey,
            data: sortedPeriods.map((p) => (matrix[p] && matrix[p][sKey]) || 0),
            backgroundColor: palette[idx % palette.length],
            borderColor: palette[idx % palette.length],
            borderRadius: 5,
          }));

          mainChartRef.current = new Chart(ctx, {
            type: 'bar',
            data: {
              labels: sortedPeriods.map((p) =>
                formatPeriodLabelReadable(p, chartConfig.timeGrain)
              ),
              datasets,
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: 'top',
                  labels: {
                    color: legendColor,
                    usePointStyle: true,
                    boxWidth: 8,
                    font: { size: 11, family: 'Plus Jakarta Sans' },
                  },
                },
                tooltip: {
                  callbacks: {
                    label: (c) => `${c.dataset.label}: ${formatRupiah(Number(c.raw))}`,
                  },
                },
              },
              scales: {
                x: {
                  stacked: true,
                  grid: { display: false },
                  ticks: { color: tickColor, font: { size: 10, family: 'Plus Jakarta Sans' } },
                },
                y: {
                  stacked: true,
                  border: { display: false },
                  grid: { color: gridColor },
                  ticks: {
                    color: tickColor,
                    font: { size: 10, family: 'JetBrains Mono' },
                    callback: (v) => formatCompactRupiah(Number(v)),
                  },
                },
              },
            },
          });
        }
      }
    } else {
      mainChartRef.current?.destroy();
      mainChartRef.current = null;
    }

    // 2. Global Pendapatan & Piutang Chart (with 6-grain period slicer)
    if (globalCanvasRef.current && globalSeries.buckets.length > 0) {
      globalChartRef.current?.destroy();
      const ctx = globalCanvasRef.current.getContext('2d');
      if (ctx) {
        const { buckets } = globalSeries;
        globalChartRef.current = new Chart(ctx, {
          type: 'bar',
          data: {
            labels: buckets.map((b) => b.label),
            datasets: [
              {
                label: 'Pendapatan (Tagihan)',
                data: buckets.map((b) => b.tagihan),
                backgroundColor: isDark ? '#3b82f6' : '#2563eb',
                borderRadius: 5,
                barPercentage: 0.78,
                categoryPercentage: 0.72,
              },
              {
                label: 'Terbayar (Realisasi)',
                data: buckets.map((b) => b.terbayar),
                backgroundColor: '#10b981',
                borderRadius: 5,
                barPercentage: 0.78,
                categoryPercentage: 0.72,
              },
              {
                label: 'Piutang Aktif',
                data: buckets.map((b) => b.piutang),
                backgroundColor: '#f43f5e',
                borderRadius: 5,
                barPercentage: 0.78,
                categoryPercentage: 0.72,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
              mode: 'index',
              intersect: false,
            },
            plugins: {
              legend: {
                position: 'top',
                labels: {
                  color: legendColor,
                  usePointStyle: true,
                  boxWidth: 8,
                  font: { size: 11, family: 'Plus Jakarta Sans' },
                },
              },
              tooltip: {
                callbacks: {
                  title: (items) => {
                    const idx = items[0]?.dataIndex ?? -1;
                    return idx >= 0 && buckets[idx]
                      ? `${buckets[idx].tooltipTitle} (${buckets[idx].count} transaksi)`
                      : '';
                  },
                  label: (c) => `${c.dataset.label}: ${formatRupiah(Number(c.raw))}`,
                  afterBody: (items) => {
                    const idx = items[0]?.dataIndex ?? -1;
                    const item = idx >= 0 ? buckets[idx] : undefined;
                    if (!item || item.tagihan <= 0) return [];
                    const kol = ((item.terbayar / item.tagihan) * 100).toFixed(1);
                    const piutangPct = ((item.piutang / item.tagihan) * 100).toFixed(1);
                    return [
                      `Kolektibilitas: ${kol}% · Rasio Piutang: ${piutangPct}%`,
                    ];
                  },
                },
              },
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: {
                  color: tickColor,
                  maxRotation: 40,
                  autoSkip: true,
                  font: { size: 10, family: 'Plus Jakarta Sans' },
                },
              },
              y: {
                border: { display: false },
                grid: { color: gridColor },
                ticks: {
                  color: tickColor,
                  font: { size: 10, family: 'JetBrains Mono' },
                  callback: (v) => formatCompactRupiah(Number(v)),
                },
              },
            },
          },
        });
      }
    } else {
      globalChartRef.current?.destroy();
      globalChartRef.current = null;
    }

    return () => {
      mainChartRef.current?.destroy();
      globalChartRef.current?.destroy();
    };
  }, [filteredData, chartConfig, globalSeries, isDark]);

  const basisText =
    chartConfig.dateBasis === 'ADMISSION_DATE' ? 'Tgl Pelayanan' : 'Tgl Rek. Koran';
  const subtitleMap = {
    summary: 'Agregat Total Tagihan vs Terbayar',
    day: `Tren Harian (Per Tanggal · ${basisText})`,
    month: `Tren Bulanan (Per Bulan · ${basisText})`,
    year: `Tren Tahunan (Per Tahun · ${basisText})`,
  };

  const globalBasisText =
    chartConfig.globalDateBasis === 'ADMISSION_DATE' ? 'Tgl Pelayanan' : 'Tgl Rek. Koran';
  const globalGrainLabelMap: Record<GlobalPeriodGrain, string> = {
    day: 'Per Hari',
    week: 'Per Minggu',
    month: 'Per Bulan',
    quarter: 'Per Triwulan',
    semester: 'Per Semester',
    year: 'Per Tahun',
  };

  const globalKolektibilitas =
    globalSeries.totalTagihan > 0
      ? ((globalSeries.totalTerbayar / globalSeries.totalTagihan) * 100).toFixed(1)
      : '0.0';
  const globalPiutangPct =
    globalSeries.totalTagihan > 0
      ? ((globalSeries.totalPiutang / globalSeries.totalTagihan) * 100).toFixed(1)
      : '0.0';

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 no-print">
      {/* Left Chart: Pendapatan Berdasarkan Jaminan / Jenis Layanan */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {chartConfig.category === 'jaminan'
                ? 'Total Pendapatan Berdasarkan Jaminan'
                : 'Total Pendapatan Berdasarkan Jenis Layanan'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {subtitleMap[chartConfig.timeGrain]}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Kategori Grafik"
              value={chartConfig.category}
              onChange={(e) =>
                onChangeConfig({
                  ...chartConfig,
                  category: e.target.value as ChartConfigState['category'],
                })
              }
              className="px-2.5 py-1.5 text-xs font-semibold bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="jaminan">Berdasarkan Jaminan</option>
              <option value="layanan">Berdasarkan Jenis Layanan</option>
            </select>
            <select
              aria-label="Interval Waktu Grafik"
              value={chartConfig.timeGrain}
              onChange={(e) =>
                onChangeConfig({
                  ...chartConfig,
                  timeGrain: e.target.value as ChartConfigState['timeGrain'],
                })
              }
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="summary">Total Agregat</option>
              <option value="day">Per Tanggal</option>
              <option value="month">Per Bulan</option>
              <option value="year">Per Tahun</option>
            </select>
            <select
              aria-label="Basis Tanggal Grafik"
              value={chartConfig.dateBasis}
              onChange={(e) =>
                onChangeConfig({
                  ...chartConfig,
                  dateBasis: e.target.value as DateBasis,
                })
              }
              className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ADMISSION_DATE">Tgl Pelayanan</option>
              <option value="tgl pembayaran/rekening koran">Tgl Rek. Koran</option>
            </select>
          </div>
        </div>
        <div className="relative flex-1 min-h-[290px] w-full flex items-center justify-center">
          {filteredData.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 text-center px-4">
              Tidak ada data transaksi pada filter aktif saat ini.
            </p>
          ) : (
            <canvas ref={mainCanvasRef} />
          )}
        </div>
      </div>

      {/* Right Chart: Pendapatan & Piutang Global with 6-period slicer */}
      <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Pendapatan &amp; Piutang Global
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {globalGrainLabelMap[chartConfig.globalGrain]} · {globalBasisText} ·{' '}
              {globalSeries.buckets.length} periode
            </p>
          </div>
          <select
            aria-label="Basis Tanggal Grafik Pendapatan dan Piutang Global"
            value={chartConfig.globalDateBasis}
            onChange={(e) =>
              onChangeConfig({
                ...chartConfig,
                globalDateBasis: e.target.value as DateBasis,
              })
            }
            className="self-start px-2.5 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shrink-0"
          >
            <option value="ADMISSION_DATE">Tgl Pelayanan</option>
            <option value="tgl pembayaran/rekening koran">Tgl Rek. Koran</option>
          </select>
        </div>

        {/* Slicer Periode: Per Hari, Per Minggu, Per Bulan, Per Triwulan, Per Semester, Per Tahun */}
        <div
          role="group"
          aria-label="Slicer Periode Pendapatan dan Piutang Global"
          className="flex flex-wrap items-center gap-1 p-1 mb-3 bg-slate-100 dark:bg-slate-800/90 rounded-lg border border-slate-200 dark:border-slate-700"
        >
          {GLOBAL_SLICER_OPTIONS.map((opt) => {
            const active = chartConfig.globalGrain === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChangeConfig({
                    ...chartConfig,
                    globalGrain: opt.id,
                  })
                }
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 min-h-[235px] w-full flex items-center justify-center">
          {globalSeries.buckets.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 text-center px-4">
              Tidak ada data pendapatan atau piutang pada filter aktif saat ini.
            </p>
          ) : (
            <canvas ref={globalCanvasRef} />
          )}
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-3 text-xs">
          <div className="min-w-0">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
              Pendapatan (Tagihan)
            </span>
            <span
              title={formatRupiah(globalSeries.totalTagihan)}
              className="font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400 block truncate"
            >
              {formatCompactRupiah(globalSeries.totalTagihan)}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
              Terbayar ({globalKolektibilitas}%)
            </span>
            <span
              title={formatRupiah(globalSeries.totalTerbayar)}
              className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 block truncate"
            >
              {formatCompactRupiah(globalSeries.totalTerbayar)}
            </span>
          </div>
          <div className="min-w-0">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
              Piutang Aktif ({globalPiutangPct}%)
            </span>
            <span
              title={formatRupiah(globalSeries.totalPiutang)}
              className="font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400 block truncate"
            >
              {formatCompactRupiah(globalSeries.totalPiutang)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
