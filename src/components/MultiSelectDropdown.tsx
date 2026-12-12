import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface MultiSelectDropdownProps {
  label: string;
  defaultLabel: string;
  unitLabel: string;
  options: string[];
  selected: Set<string>;
  formatter?: (val: string) => string;
  onToggle: (value: string) => void;
  onSelectAll: () => void;
  onClear: () => void;
  alignRight?: boolean;
  dropdownWidthClass?: string;
}

export function MultiSelectDropdown({
  label,
  defaultLabel,
  unitLabel,
  options,
  selected,
  formatter = (v) => v,
  onToggle,
  onSelectAll,
  onClear,
  alignRight = false,
  dropdownWidthClass = 'w-60',
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  let displayLabel = defaultLabel;
  if (selected.size === 1) {
    displayLabel = formatter([...selected][0]);
  } else if (selected.size > 1) {
    displayLabel = `${selected.size} ${unitLabel} dipilih`;
  }

  const isActive = selected.size > 0;

  return (
    <div ref={wrapperRef} className="relative">
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3 py-2 text-sm rounded-lg border flex items-center justify-between gap-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
          isActive
            ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 font-medium'
            : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
        }`}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div
          className={`absolute ${
            alignRight ? 'right-0' : 'left-0'
          } mt-1.5 ${dropdownWidthClass} max-w-[90vw] bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 z-40 p-2`}
        >
          <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 dark:border-slate-700 mb-1 text-xs">
            <button
              type="button"
              onClick={onSelectAll}
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Pilih Semua
            </button>
            <button
              type="button"
              onClick={onClear}
              className="font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
            >
              Hapus Pilihan
            </button>
          </div>
          <div className="max-h-52 overflow-y-auto space-y-0.5 p-1">
            {options.length === 0 ? (
              <p className="text-xs text-slate-400 px-2 py-2">Tidak ada opsi</p>
            ) : (
              options.map((opt) => (
                <label
                  key={opt}
                  title={formatter(opt)}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/60 cursor-pointer text-xs text-slate-700 dark:text-slate-200"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(opt)}
                    onChange={() => onToggle(opt)}
                    className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 shrink-0"
                  />
                  <span className="truncate">{formatter(opt)}</span>
                </label>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
