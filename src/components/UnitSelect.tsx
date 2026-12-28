import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { UnitDefinition } from '../data/units';

interface UnitSelectProps {
  id: string;
  label: string;
  units: UnitDefinition[];
  value: string;
  onChange: (unitId: string) => void;
}

const SYSTEM_ORDER: Record<UnitDefinition['system'], string> = {
  metric: 'Metric',
  si: 'SI Standard',
  imperial: 'Imperial / US',
  other: 'Other',
};

export function UnitSelect({ id, label, units, value, onChange }: UnitSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === value) ?? units[0],
    [units, value]
  );

  const filteredUnits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return units;
    return units.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.plural.toLowerCase().includes(q) ||
        u.symbol.toLowerCase().includes(q) ||
        u.system.toLowerCase().includes(q) ||
        (u.note && u.note.toLowerCase().includes(q))
    );
  }, [units, query]);

  const groupedUnits = useMemo(() => {
    const groups: Array<{ title: string; items: UnitDefinition[] }> = [];
    const seen = new Map<string, UnitDefinition[]>();
    for (const unit of filteredUnits) {
      const title = SYSTEM_ORDER[unit.system];
      if (!seen.has(title)) {
        const arr: UnitDefinition[] = [];
        seen.set(title, arr);
        groups.push({ title, items: arr });
      }
      seen.get(title)!.push(unit);
    }
    return groups;
  }, [filteredUnits]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (unitId: string) => {
    onChange(unitId);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="group flex items-center justify-between gap-2.5 h-11 min-w-[148px] sm:min-w-[172px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-800/70 hover:bg-slate-100/90 dark:hover:bg-slate-800 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span className="flex items-baseline gap-2 min-w-0 truncate">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {selectedUnit.name}
          </span>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
            {selectedUnit.symbol}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={`${label} options`}
          className="absolute right-0 mt-2 w-64 sm:w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl shadow-slate-900/10 dark:shadow-black/40 z-40 overflow-hidden"
        >
          {units.length > 5 && (
            <div className="flex items-center gap-2 px-3 py-2.5 border-b border-slate-100 dark:border-slate-800">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredUnits.length > 0) {
                    handleSelect(filteredUnits[0].id);
                  }
                }}
                placeholder="Filter units..."
                className="w-full text-sm bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          )}

          <div className="max-h-72 overflow-y-auto thin-scroll py-1.5">
            {groupedUnits.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No matching units
              </div>
            ) : (
              groupedUnits.map((group) => (
                <div key={group.title} className="mb-1 last:mb-0">
                  <div className="px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-slate-400 dark:text-slate-500">
                    {group.title}
                  </div>
                  {group.items.map((unit) => {
                    const active = unit.id === value;
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => handleSelect(unit.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-medium'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                        }`}
                      >
                        <span className="flex items-baseline gap-1.5 min-w-0 truncate">
                          <span className="truncate">{unit.name}</span>
                          {unit.note && (
                            <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                              · {unit.note}
                            </span>
                          )}
                        </span>
                        <span className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-xs font-mono ${
                              active
                                ? 'text-blue-600 dark:text-blue-300'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {unit.symbol}
                          </span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
