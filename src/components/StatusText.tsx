import { CheckCircle2, Clock, ClockAlert, ArrowUpRight } from 'lucide-react';

export function StatusLabel({ ket }: { ket: string }) {
  const normalized = String(ket || '').trim().toLowerCase();
  if (normalized === 'lunas') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Lunas</span>
      </span>
    );
  }
  if (normalized === 'belum lunas') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Belum Lunas</span>
      </span>
    );
  }
  if (normalized === 'sudah bayar belum lunas') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <ClockAlert className="w-3.5 h-3.5 shrink-0" />
        <span>Sudah Bayar Belum Lunas</span>
      </span>
    );
  }
  if (normalized === 'belum bayar') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Belum Bayar</span>
      </span>
    );
  }
  if (normalized === 'lebih bayar') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400">
        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        <span>Lebih Bayar</span>
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
      {ket || '-'}
    </span>
  );
}

export function PelayananLabel({ jenis }: { jenis: string }) {
  const val = String(jenis || '').toUpperCase();
  const colorClass =
    val === 'RAJAL'
      ? 'text-sky-700 dark:text-sky-400'
      : val === 'RANAP'
      ? 'text-indigo-700 dark:text-indigo-400'
      : 'text-slate-600 dark:text-slate-400';

  return (
    <span className={`font-mono text-xs font-semibold tracking-tight ${colorClass}`}>
      {val || '-'}
    </span>
  );
}
