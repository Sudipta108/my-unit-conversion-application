export type PrecisionMode = 'auto' | '2' | '4' | '6' | '8' | 'sci';

/**
 * Formats a numeric conversion result without floating-point noise
 * (e.g. 0.30000000000000004 -> 0.3) while keeping tabular legibility.
 */
export function formatResult(
  value: number,
  mode: PrecisionMode = 'auto',
  addGrouping = true
): string {
  if (!Number.isFinite(value)) return '—';

  // Eliminate IEEE-754 negative zero
  const normalized = Math.abs(value) < 1e-15 ? 0 : value;

  if (normalized === 0) {
    if (mode === '2' || mode === '4' || mode === '6' || mode === '8') {
      return (0).toFixed(Number(mode));
    }
    return '0';
  }

  if (mode === 'sci') {
    return normalized.toExponential(4).replace('e+', ' × 10^').replace('e-', ' × 10^-');
  }

  if (mode !== 'auto') {
    const decimals = Number(mode);
    const abs = Math.abs(normalized);
    if (abs >= 1e14 || (abs < 1e-8 && abs > 0)) {
      return normalized.toExponential(Math.min(decimals, 6)).replace('e+', ' × 10^').replace('e-', ' × 10^-');
    }
    return addGrouping
      ? normalized.toLocaleString('en-US', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : normalized.toFixed(decimals);
  }

  // Auto mode: clean significant precision
  const abs = Math.abs(normalized);
  if (abs >= 1e12 || abs < 1e-6) {
    return normalized.toExponential(4).replace(/\.?0+e/, 'e').replace('e+', ' × 10^').replace('e-', ' × 10^-');
  }

  // Round to 10 significant digits to remove floating-point artifacts
  const cleaned = Number(normalized.toPrecision(10));
  const maxFractionDigits = abs >= 1000 ? 4 : abs >= 1 ? 6 : 8;

  if (!addGrouping) {
    return String(Number(cleaned.toFixed(maxFractionDigits)));
  }

  return cleaned.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  });
}

/**
 * Formats a number for placement back inside an <input type="text"> field.
 */
export function formatEditableValue(value: number): string {
  if (!Number.isFinite(value)) return '';
  const normalized = Math.abs(value) < 1e-15 ? 0 : value;
  if (normalized === 0) return '0';
  const abs = Math.abs(normalized);
  if (abs >= 1e12 || abs < 1e-7) {
    return normalized.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return String(Number(normalized.toPrecision(10)));
}

/**
 * Parses a loose user-typed numeric string (allowing commas, leading minus/plus, scientific notation).
 */
export function parseNumericInput(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').trim();
  if (cleaned === '' || cleaned === '-' || cleaned === '+' || cleaned === '.' || cleaned === '-.') {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
