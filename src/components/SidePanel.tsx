import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  History,
  Search,
  Star,
  Trash2,
  ArrowUpRight,
} from 'lucide-react';
import {
  CATEGORY_MAP,
  CategoryDefinition,
  CategoryId,
  convertValue,
  getUnit,
} from '../data/units';
import { formatRelativeTime, formatResult, PrecisionMode } from '../utils/format';

export interface HistoryEntry {
  id: string;
  categoryId: CategoryId;
  fromUnitId: string;
  toUnitId: string;
  inputValue: number;
  resultValue: number;
  timestamp: number;
  pinned?: boolean;
}

interface SidePanelProps {
  category: CategoryDefinition;
  fromUnitId: string;
  toUnitId: string;
  numericValue: number | null;
  precision: PrecisionMode;
  history: HistoryEntry[];
  onSelectTargetUnit: (unitId: string) => void;
  onRestoreHistory: (entry: HistoryEntry) => void;
  onTogglePinHistory: (id: string) => void;
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
}

type SideTab = 'all' | 'history';

export function SidePanel({
  category,
  fromUnitId,
  toUnitId,
  numericValue,
  precision,
  history,
  onSelectTargetUnit,
  onRestoreHistory,
  onTogglePinHistory,
  onDeleteHistory,
  onClearHistory,
}: SidePanelProps) {
  const [activeTab, setActiveTab] = useState<SideTab>('all');
  const [filterText, setFilterText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fromUnit = getUnit(category.id, fromUnitId);

  const comparisonRows = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return category.units
      .filter((unit) => {
        if (!q) return true;
        return (
          unit.name.toLowerCase().includes(q) ||
          unit.plural.toLowerCase().includes(q) ||
          unit.symbol.toLowerCase().includes(q) ||
          unit.system.toLowerCase().includes(q)
        );
      })
      .map((unit) => {
        const converted =
          numericValue === null
            ? null
            : convertValue(category.id, fromUnitId, unit.id, numericValue);
        return { unit, converted };
      });
  }, [category, fromUnitId, numericValue, filterText]);

  const sortedHistory = useMemo(() => {
    return [...history].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return b.timestamp - a.timestamp;
    });
  }, [history]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1400);
  };

  return (
    <aside className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111722] flex flex-col overflow-hidden">
      {/* Segmented header switch */}
      <div className="p-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Reference views"
          className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/70 rounded-lg w-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span>All {category.label}</span>
            <span className="text-slate-400 dark:text-slate-500 font-mono">
              {category.units.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Saved</span>
            {history.length > 0 && (
              <span className="text-slate-400 dark:text-slate-500 font-mono">
                {history.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'all' ? (
        <div className="flex flex-col flex-1 min-h-0">
          {/* Sub-header & search */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 space-y-2.5">
            <div className="flex items-baseline justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                {numericValue !== null ? (
                  <>
                    <span className="font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatResult(numericValue, 'auto')}
                    </span>{' '}
                    {fromUnit.symbol} converted across all units
                  </>
                ) : (
                  'Enter a value to compare every unit'
                )}
              </span>
            </div>
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder={`Search ${category.label.toLowerCase()} units...`}
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 dark:focus:border-blue-500 transition-colors"
              />
            </div>
          </div>

          {/* Comparison list */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[460px] overflow-y-auto thin-scroll">
            {comparisonRows.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                No units match “{filterText}”.
              </div>
            ) : (
              comparisonRows.map(({ unit, converted }) => {
                const isTarget = unit.id === toUnitId;
                const isSource = unit.id === fromUnitId;
                const formatted =
                  converted === null ? '—' : formatResult(converted, precision);
                const copyText =
                  converted === null ? '' : `${formatResult(converted, precision, false)}`;

                return (
                  <div
                    key={unit.id}
                    className={`group flex items-center justify-between gap-3 px-4 py-2.5 transition-colors ${
                      isTarget
                        ? 'bg-blue-50/60 dark:bg-blue-500/10'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTargetUnit(unit.id)}
                      className="flex-1 min-w-0 text-left flex items-center justify-between gap-3 cursor-pointer"
                      title={`Set target unit to ${unit.name}`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-1.5">
                          <span
                            className={`text-sm truncate ${
                              isTarget
                                ? 'font-semibold text-blue-700 dark:text-blue-300'
                                : isSource
                                ? 'font-medium text-slate-900 dark:text-slate-100'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {unit.name}
                          </span>
                          <span className="text-xs font-mono text-slate-400 dark:text-slate-500 shrink-0">
                            {unit.symbol}
                          </span>
                        </div>
                        {(isTarget || isSource) && (
                          <div className="text-[11px] text-slate-400 dark:text-slate-500">
                            {isSource ? 'Input unit' : 'Selected output'}
                          </div>
                        )}
                      </div>

                      <div
                        className={`font-mono text-sm tabular-nums text-right shrink-0 max-w-[140px] truncate ${
                          isTarget
                            ? 'font-semibold text-blue-700 dark:text-blue-300'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {formatted}
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={converted === null}
                      onClick={() => handleCopy(unit.id, copyText)}
                      aria-label={`Copy ${unit.name} value`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 opacity-70 group-hover:opacity-100 transition-all disabled:opacity-30 cursor-pointer shrink-0"
                    >
                      {copiedId === unit.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col flex-1 min-h-0">
          {sortedHistory.length > 0 && (
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Click any entry to reload
              </span>
              <button
                type="button"
                onClick={onClearHistory}
                className="text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors cursor-pointer"
              >
                Clear unpinned
              </button>
            </div>
          )}

          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[500px] overflow-y-auto thin-scroll">
            {sortedHistory.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <Bookmark className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-3 stroke-[1.5]" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No saved conversions yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[210px] mx-auto">
                  Press Save or hit Enter in the input box to keep frequent conversions here.
                </p>
              </div>
            ) : (
              sortedHistory.map((entry) => {
                const cat = CATEGORY_MAP[entry.categoryId];
                const fUnit = getUnit(entry.categoryId, entry.fromUnitId);
                const tUnit = getUnit(entry.categoryId, entry.toUnitId);

                return (
                  <div
                    key={entry.id}
                    className="group px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-start justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onRestoreHistory(entry)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 mb-1">
                        <span>{cat.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTime(entry.timestamp)}</span>
                      </div>
                      <div className="font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 flex items-baseline flex-wrap gap-x-1.5">
                        <span className="font-medium">
                          {formatResult(entry.inputValue, 'auto')} {fUnit.symbol}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500">=</span>
                        <span className="font-semibold text-blue-700 dark:text-blue-400">
                          {formatResult(entry.resultValue, 'auto')} {tUnit.symbol}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onRestoreHistory(entry)}
                        aria-label="Restore conversion"
                        className="p-1.5 rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-200/50 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePinHistory(entry.id)}
                        aria-label={entry.pinned ? 'Unpin conversion' : 'Pin conversion'}
                        className={`p-1.5 rounded-md transition-colors cursor-pointer hover:bg-slate-200/50 dark:hover:bg-slate-700/60 ${
                          entry.pinned
                            ? 'text-amber-500 dark:text-amber-400'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <Star
                          className="w-3.5 h-3.5"
                          fill={entry.pinned ? 'currentColor' : 'none'}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHistory(entry.id)}
                        aria-label="Delete conversion"
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200/50 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
