import { useMemo } from 'react';
import {
  CategoryDefinition,
  fromBaseValue,
  getUnit,
  toBaseValue,
} from '../data/units';
import { formatResult } from '../utils/format';

interface ReferenceScaleProps {
  category: CategoryDefinition;
  fromUnitId: string;
  numericValue: number | null;
  onSelectBenchmark: (valueInFromUnit: number) => void;
}

function normalizePosition(category: CategoryDefinition, baseVal: number): number {
  const { scaleMode, scaleMinBase, scaleMaxBase } = category;
  if (scaleMode === 'linear') {
    const raw = (baseVal - scaleMinBase) / (scaleMaxBase - scaleMinBase);
    return Math.min(1, Math.max(0, raw));
  }
  const safeVal = Math.max(scaleMinBase, baseVal);
  const raw =
    (Math.log10(safeVal) - Math.log10(scaleMinBase)) /
    (Math.log10(scaleMaxBase) - Math.log10(scaleMinBase));
  return Math.min(1, Math.max(0, raw));
}

export function ReferenceScale({
  category,
  fromUnitId,
  numericValue,
  onSelectBenchmark,
}: ReferenceScaleProps) {
  const fromUnit = getUnit(category.id, fromUnitId);

  const markerInfo = useMemo(() => {
    if (numericValue === null) return null;
    const baseVal = toBaseValue(category.id, fromUnitId, numericValue);
    if (!Number.isFinite(baseVal)) return null;
    if (category.scaleMode === 'log' && baseVal <= 0) return null;
    const pct = normalizePosition(category, baseVal) * 100;
    const clampedLow =
      category.scaleMode === 'linear'
        ? baseVal < category.scaleMinBase
        : baseVal < category.scaleMinBase;
    const clampedHigh = baseVal > category.scaleMaxBase;
    return { baseVal, pct, clampedLow, clampedHigh };
  }, [category, fromUnitId, numericValue]);

  const ticks = useMemo(() => {
    return Array.from({ length: 41 }, (_, i) => ({
      pct: (i / 40) * 100,
      major: i % 10 === 0,
      mid: i % 5 === 0 && i % 10 !== 0,
    }));
  }, []);

  return (
    <div className="pt-6 border-t border-slate-100 dark:border-slate-800/80">
      <div className="flex items-baseline justify-between gap-4 mb-5">
        <h2 className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Reference scale
        </h2>
        <span className="text-xs text-slate-400 dark:text-slate-500">
          {category.scaleMode === 'log' ? 'Logarithmic' : 'Linear'} · Click a marker to load
        </span>
      </div>

      {/* Calibration ruler track */}
      <div className="relative pt-6 pb-2 select-none">
        {/* Pointer indicator */}
        {markerInfo && (
          <div
            className="absolute top-0 -translate-x-1/2 transition-[left] duration-200 ease-out pointer-events-none z-10"
            style={{ left: `${markerInfo.pct}%` }}
          >
            <div className="flex flex-col items-center">
              <div className="w-2.5 h-2.5 rotate-45 bg-blue-600 dark:bg-blue-500 rounded-[1px] shadow-sm" />
              <div className="w-[2px] h-7 bg-blue-600 dark:bg-blue-500 -mt-1" />
            </div>
          </div>
        )}

        {/* Base rail */}
        <div className="relative h-6 flex items-end">
          <div className="w-full h-px bg-slate-300 dark:bg-slate-700" />
          {ticks.map((tick) => (
            <div
              key={tick.pct}
              style={{ left: `${tick.pct}%` }}
              className={`absolute bottom-0 -translate-x-1/2 w-px ${
                tick.major
                  ? 'h-4 bg-slate-400 dark:bg-slate-500'
                  : tick.mid
                  ? 'h-2.5 bg-slate-300 dark:bg-slate-600'
                  : 'h-1.5 bg-slate-200 dark:bg-slate-700/80'
              }`}
            />
          ))}

          {/* Benchmark vertical pips on rail */}
          {category.benchmarks.map((bm) => {
            const pct = normalizePosition(category, bm.baseValue) * 100;
            return (
              <div
                key={bm.label}
                style={{ left: `${pct}%` }}
                className="absolute bottom-0 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-slate-500 dark:bg-slate-400 translate-y-[2.5px]"
              />
            );
          })}
        </div>
      </div>

      {/* Benchmark clickable strip */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2">
        {category.benchmarks.map((bm) => {
          const valInFrom = fromBaseValue(category.id, fromUnitId, bm.baseValue);
          const isActive =
            markerInfo !== null &&
            Math.abs(
              (markerInfo.baseVal - bm.baseValue) /
                Math.max(Math.abs(bm.baseValue), 1)
            ) < 0.03;

          return (
            <button
              key={bm.label}
              type="button"
              onClick={() => onSelectBenchmark(valInFrom)}
              title={`Load ${formatResult(valInFrom, 'auto')} ${fromUnit.symbol}`}
              className={`group text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                isActive
                  ? 'border-blue-300 dark:border-blue-500/60 bg-blue-50/70 dark:bg-blue-500/10'
                  : 'border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                {bm.label}
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {bm.display}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
