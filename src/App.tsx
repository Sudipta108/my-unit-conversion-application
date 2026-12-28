import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Bookmark,
  Check,
  Copy,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_MAP,
  CategoryId,
  convertValue,
  getLinearFactor,
  getTemperatureFormula,
  getUnit,
  isBelowAbsoluteZero,
} from './data/units';
import {
  formatEditableValue,
  formatResult,
  parseNumericInput,
  PrecisionMode,
} from './utils/format';
import { UnitSelect } from './components/UnitSelect';
import { ReferenceScale } from './components/ReferenceScale';
import { HistoryEntry, SidePanel } from './components/SidePanel';

const STORAGE_KEYS = {
  theme: 'calibre_theme',
  history: 'calibre_history',
  precision: 'calibre_precision',
  lastUnits: 'calibre_last_units',
};

const PRECISION_OPTIONS: Array<{ id: PrecisionMode; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: '2', label: '2 dec' },
  { id: '4', label: '4 dec' },
  { id: '6', label: '6 dec' },
  { id: '8', label: '8 dec' },
  { id: 'sci', label: 'Sci' },
];

type UnitPairMap = Record<CategoryId, { from: string; to: string; value: string }>;

function buildDefaultPairs(): UnitPairMap {
  return CATEGORIES.reduce((acc, cat) => {
    acc[cat.id] = {
      from: cat.defaultFrom,
      to: cat.defaultTo,
      value: cat.defaultValue,
    };
    return acc;
  }, {} as UnitPairMap);
}

function loadStoredPairs(): UnitPairMap {
  const defaults = buildDefaultPairs();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.lastUnits);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UnitPairMap>;
    for (const cat of CATEGORIES) {
      const saved = parsed[cat.id];
      if (saved && typeof saved.from === 'string' && typeof saved.to === 'string') {
        const hasFrom = cat.units.some((u) => u.id === saved.from);
        const hasTo = cat.units.some((u) => u.id === saved.to);
        if (hasFrom && hasTo) {
          defaults[cat.id] = {
            from: saved.from,
            to: saved.to,
            value: typeof saved.value === 'string' ? saved.value : cat.defaultValue,
          };
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return defaults;
}

function loadStoredHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HistoryEntry =>
        item &&
        typeof item.id === 'string' &&
        item.categoryId in CATEGORY_MAP &&
        typeof item.inputValue === 'number' &&
        typeof item.resultValue === 'number'
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [categoryId, setCategoryId] = useState<CategoryId>('length');
  const [pairsByCategory, setPairsByCategory] = useState<UnitPairMap>(loadStoredPairs);
  const [precision, setPrecision] = useState<PrecisionMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.precision) as PrecisionMode | null;
      if (saved && PRECISION_OPTIONS.some((p) => p.id === saved)) return saved;
    } catch {
      // Ignore
    }
    return 'auto';
  });

  const [history, setHistory] = useState<HistoryEntry[]>(loadStoredHistory);
  const [swapRotation, setSwapRotation] = useState(0);
  const [copiedState, setCopiedState] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  // Track which input is actively being edited to allow smooth bidirectional typing
  const [activeField, setActiveField] = useState<'from' | 'to'>('from');
  const [toDraft, setToDraft] = useState<string>('');
  const fromInputRef = useRef<HTMLInputElement>(null);

  const category = CATEGORY_MAP[categoryId];
  const current = pairsByCategory[categoryId];
  const fromUnit = getUnit(categoryId, current.from);
  const toUnit = getUnit(categoryId, current.to);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode]);

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.lastUnits, JSON.stringify(pairsByCategory));
    } catch {
      // Ignore
    }
  }, [pairsByCategory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.precision, precision);
    } catch {
      // Ignore
    }
  }, [precision]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch {
      // Ignore
    }
  }, [history]);

  const numericFrom = useMemo(() => parseNumericInput(current.value), [current.value]);

  const convertedValue = useMemo(() => {
    if (numericFrom === null) return null;
    const res = convertValue(categoryId, current.from, current.to, numericFrom);
    return Number.isFinite(res) ? res : null;
  }, [categoryId, current.from, current.to, numericFrom]);

  const displayedToValue = useMemo(() => {
    if (activeField === 'to') return toDraft;
    if (convertedValue === null) return '';
    return formatResult(convertedValue, precision, true);
  }, [activeField, toDraft, convertedValue, precision]);

  const belowAbsZero = useMemo(() => {
    if (categoryId !== 'temperature' || numericFrom === null) return false;
    return isBelowAbsoluteZero(current.from, numericFrom);
  }, [categoryId, current.from, numericFrom]);

  const formulaInfo = useMemo(() => {
    if (categoryId === 'temperature') {
      const symbolic = getTemperatureFormula(current.from, current.to);
      return {
        primary: symbolic,
        secondary:
          numericFrom !== null && convertedValue !== null
            ? `${formatResult(numericFrom, 'auto')} ${fromUnit.symbol} = ${formatResult(
                convertedValue,
                precision
              )} ${toUnit.symbol}`
            : `Select a temperature value to evaluate`,
      };
    }

    const factor = getLinearFactor(categoryId, current.from, current.to);
    const inverseFactor = factor && factor !== 0 ? 1 / factor : null;
    if (factor === null || inverseFactor === null) {
      return { primary: '', secondary: '' };
    }
    return {
      primary: `1 ${fromUnit.symbol} = ${formatResult(factor, 'auto')} ${toUnit.symbol}`,
      secondary: `1 ${toUnit.symbol} = ${formatResult(inverseFactor, 'auto')} ${fromUnit.symbol}`,
    };
  }, [categoryId, current.from, current.to, fromUnit.symbol, toUnit.symbol, numericFrom, convertedValue, precision]);

  const updateCurrentPair = useCallback(
    (patch: Partial<{ from: string; to: string; value: string }>) => {
      setPairsByCategory((prev) => ({
        ...prev,
        [categoryId]: {
          ...prev[categoryId],
          ...patch,
        },
      }));
    },
    [categoryId]
  );

  const handleCategoryChange = (nextId: CategoryId) => {
    setCategoryId(nextId);
    setActiveField('from');
    setToDraft('');
  };

  const handleFromInputChange = (raw: string) => {
    setActiveField('from');
    updateCurrentPair({ value: raw });
  };

  const handleToInputChange = (raw: string) => {
    setActiveField('to');
    setToDraft(raw);
    const parsedTo = parseNumericInput(raw);
    if (parsedTo === null) {
      updateCurrentPair({ value: '' });
      return;
    }
    const back = convertValue(categoryId, current.to, current.from, parsedTo);
    updateCurrentPair({ value: formatEditableValue(back) });
  };

  const handleSwap = () => {
    setSwapRotation((deg) => deg + 180);
    setActiveField('from');
    const nextValue =
      convertedValue !== null ? formatEditableValue(convertedValue) : current.value;
    updateCurrentPair({
      from: current.to,
      to: current.from,
      value: nextValue,
    });
  };

  const handleApplyQuickPair = (from: string, to: string, sampleValue: number) => {
    setActiveField('from');
    updateCurrentPair({ from, to, value: String(sampleValue) });
    fromInputRef.current?.focus();
  };

  const handleCopyResult = () => {
    if (convertedValue === null) return;
    const text = formatResult(convertedValue, precision, false);
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedState(true);
    window.setTimeout(() => setCopiedState(false), 1600);
  };

  const handleSaveToHistory = useCallback(() => {
    if (numericFrom === null || convertedValue === null) return;
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      categoryId,
      fromUnitId: current.from,
      toUnitId: current.to,
      inputValue: numericFrom,
      resultValue: convertedValue,
      timestamp: Date.now(),
      pinned: false,
    };

    setHistory((prev) => {
      // Avoid duplicating identical consecutive entry
      const existing = prev.find(
        (h) =>
          h.categoryId === entry.categoryId &&
          h.fromUnitId === entry.fromUnitId &&
          h.toUnitId === entry.toUnitId &&
          Math.abs(h.inputValue - entry.inputValue) < 1e-12
      );
      if (existing) {
        return [
          { ...existing, timestamp: Date.now(), resultValue: entry.resultValue },
          ...prev.filter((h) => h.id !== existing.id),
        ];
      }
      return [entry, ...prev].slice(0, 40);
    });

    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1200);
  }, [categoryId, current.from, current.to, numericFrom, convertedValue]);

  const handleRestoreHistory = (entry: HistoryEntry) => {
    setCategoryId(entry.categoryId);
    setActiveField('from');
    setPairsByCategory((prev) => ({
      ...prev,
      [entry.categoryId]: {
        from: entry.fromUnitId,
        to: entry.toUnitId,
        value: formatEditableValue(entry.inputValue),
      },
    }));
  };

  const handleTogglePin = (id: string) => {
    setHistory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item))
    );
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearUnpinned = () => {
    setHistory((prev) => prev.filter((item) => item.pinned));
  };

  const handleFromKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSaveToHistory();
      return;
    }
    if (e.key === 'Escape') {
      updateCurrentPair({ value: '' });
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const base = numericFrom ?? 0;
      const step = e.shiftKey ? 10 : 1;
      const next = e.key === 'ArrowUp' ? base + step : base - step;
      updateCurrentPair({ value: formatEditableValue(next) });
    }
  };

  const handleToKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSaveToHistory();
      setActiveField('from');
      return;
    }
    if (e.key === 'Escape') {
      setActiveField('from');
      updateCurrentPair({ value: '' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] dark:bg-[#0B0F17] text-[#111827] dark:text-[#F1F5F9] transition-colors duration-200">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0D131D]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleCategoryChange('length');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Calibre
          </a>

          {/* Zone 2: 5 concise single-line category navigation links */}
          <nav
            aria-label="Measurement categories"
            className="hidden md:flex items-center gap-7"
          >
            {CATEGORIES.map((cat) => {
              const active = cat.id === categoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {cat.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-blue-600 dark:bg-blue-500 rounded-t-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single theme action */}
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {darkMode ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>

        {/* Mobile category strip */}
        <div className="md:hidden border-t border-slate-100 dark:border-slate-800/80 overflow-x-auto thin-scroll">
          <div className="flex items-center gap-1 px-4 py-2 min-w-max">
            {CATEGORIES.map((cat) => {
              const active = cat.id === categoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {/* Category Header & Quick Pair Shortcuts */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
              {category.label} converter
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
              {category.description}
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-1.5">
            {category.quickPairs.map((qp) => {
              const isSelected = current.from === qp.from && current.to === qp.to;
              return (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => handleApplyQuickPair(qp.from, qp.to, qp.sampleValue)}
                  className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'border-blue-600/30 dark:border-blue-500/50 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {qp.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2-Column Precision Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Primary Converter Card */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111722] p-5 sm:p-7">
            {/* FROM BLOCK */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="from-value"
                  className="text-xs font-medium text-slate-500 dark:text-slate-400"
                >
                  From · {fromUnit.plural}
                </label>
                {current.value !== '' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveField('from');
                      updateCurrentPair({ value: '' });
                      fromInputRef.current?.focus();
                    }}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative flex-1 min-w-0">
                  <input
                    ref={fromInputRef}
                    id="from-value"
                    type="text"
                    inputMode="decimal"
                    value={current.value}
                    onChange={(e) => handleFromInputChange(e.target.value)}
                    onFocus={() => setActiveField('from')}
                    onKeyDown={handleFromKeyDown}
                    placeholder="0"
                    aria-label={`Enter value in ${fromUnit.plural}`}
                    className="w-full h-14 px-4 pr-14 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-900/60 font-mono text-2xl sm:text-3xl font-medium tabular-nums text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none focus:border-blue-600 dark:focus:border-blue-500 focus:ring-3 focus:ring-blue-600/10 dark:focus:ring-blue-500/15 transition-all"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-400 dark:text-slate-500 pointer-events-none select-none">
                    {fromUnit.symbol}
                  </span>
                </div>

                <UnitSelect
                  id="from-unit-select"
                  label="Select input unit"
                  units={category.units}
                  value={current.from}
                  onChange={(unitId) => {
                    setActiveField('from');
                    updateCurrentPair({ from: unitId });
                  }}
                />
              </div>
            </div>

            {/* DIVIDER WITH TACTILE SWAP BUTTON */}
            <div className="relative my-6 flex items-center">
              <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800" />
              <button
                type="button"
                onClick={handleSwap}
                aria-label="Swap input and output units"
                title="Swap units"
                className="mx-3 inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-blue-500 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer shrink-0"
              >
                <ArrowUpDown
                  className="w-4 h-4 transition-transform duration-200 ease-out"
                  style={{ transform: `rotate(${swapRotation}deg)` }}
                />
              </button>
              <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800" />
            </div>

            {/* TO BLOCK */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="to-value"
                  className="text-xs font-medium text-slate-500 dark:text-slate-400"
                >
                  To · {toUnit.plural}
                </label>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={convertedValue === null}
                    onClick={handleSaveToHistory}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-700 dark:text-slate-400 dark:hover:text-blue-400 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {savedFlash ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-600 dark:text-emerald-400">Saved</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={convertedValue === null}
                    onClick={handleCopyResult}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {copiedState ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy result</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative flex-1 min-w-0">
                  <input
                    id="to-value"
                    type="text"
                    inputMode="decimal"
                    value={displayedToValue}
                    onChange={(e) => handleToInputChange(e.target.value)}
                    onFocus={() => {
                      setActiveField('to');
                      setToDraft(
                        convertedValue !== null ? formatEditableValue(convertedValue) : ''
                      );
                    }}
                    onBlur={() => setActiveField('from')}
                    onKeyDown={handleToKeyDown}
                    placeholder="0"
                    aria-label={`Converted value in ${toUnit.plural}`}
                    className="w-full h-14 px-4 pr-14 rounded-xl border border-blue-200/90 dark:border-blue-500/35 bg-blue-50/40 dark:bg-blue-500/[0.06] font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-blue-700 dark:text-blue-300 placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none focus:border-blue-600 dark:focus:border-blue-500 focus:ring-3 focus:ring-blue-600/10 dark:focus:ring-blue-500/15 transition-all"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-sm text-blue-600/70 dark:text-blue-400/70 pointer-events-none select-none">
                    {toUnit.symbol}
                  </span>
                </div>

                <UnitSelect
                  id="to-unit-select"
                  label="Select output unit"
                  units={category.units}
                  value={current.to}
                  onChange={(unitId) => {
                    setActiveField('from');
                    updateCurrentPair({ to: unitId });
                  }}
                />
              </div>

              {belowAbsZero && (
                <div className="flex items-center gap-2 pt-1 text-xs text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Below absolute zero (0 K / −273.15 °C / −459.67 °F), not physically reachable.
                  </span>
                </div>
              )}
            </div>

            {/* FORMULA & PRECISION STRIP */}
            <div className="mt-7 pt-5 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-0.5 min-w-0">
                <div className="font-mono text-xs font-medium text-slate-800 dark:text-slate-200 tabular-nums truncate">
                  {formulaInfo.primary}
                </div>
                <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {formulaInfo.secondary}
                </div>
              </div>

              <div
                role="group"
                aria-label="Decimal precision"
                className="flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-slate-800/70 rounded-lg self-start sm:self-auto shrink-0"
              >
                {PRECISION_OPTIONS.map((opt) => {
                  const active = precision === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPrecision(opt.id)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* REFERENCE CALIBRATION SCALE */}
            <div className="mt-6">
              <ReferenceScale
                category={category}
                fromUnitId={current.from}
                numericValue={numericFrom}
                onSelectBenchmark={(valInFrom) => {
                  setActiveField('from');
                  updateCurrentPair({ value: formatEditableValue(valInFrom) });
                }}
              />
            </div>
          </section>

          {/* Right: Live All-Units Comparison Table & History */}
          <div className="lg:col-span-5">
            <SidePanel
              category={category}
              fromUnitId={current.from}
              toUnitId={current.to}
              numericValue={numericFrom}
              precision={precision}
              history={history}
              onSelectTargetUnit={(unitId) => {
                setActiveField('from');
                updateCurrentPair({ to: unitId });
              }}
              onRestoreHistory={handleRestoreHistory}
              onTogglePinHistory={handleTogglePin}
              onDeleteHistory={handleDeleteHistory}
              onClearHistory={handleClearUnpinned}
            />
          </div>
        </div>
      </main>

      {/* Quiet minimal footer */}
      <footer className="border-t border-slate-200/70 dark:border-slate-800/70 mt-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Calibre · Exact SI and NIST conversion factors</span>
          <span>Tip: Edit either box to convert both ways, or press Enter to save.</span>
        </div>
      </footer>
    </div>
  );
}
