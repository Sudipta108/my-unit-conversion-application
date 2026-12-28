export type CategoryId = 'length' | 'weight' | 'volume' | 'time' | 'temperature';

export type UnitSystem = 'metric' | 'imperial' | 'si' | 'other';

export interface UnitDefinition {
  id: string;
  name: string;
  plural: string;
  symbol: string;
  system: UnitSystem;
  /** Conversion factor to the category's base unit (unused for temperature). */
  toBase?: number;
  /** Custom conversion to base unit (used for temperature -> Kelvin). */
  fromUnitToBase?: (value: number) => number;
  /** Custom conversion from base unit (used for Kelvin -> temperature). */
  fromBaseToUnit?: (value: number) => number;
  /** Optional short note for disambiguation (e.g., "US liquid", "365.2425 d"). */
  note?: string;
}

export interface QuickPair {
  from: string;
  to: string;
  label: string;
  sampleValue: number;
}

export interface ReferenceBenchmark {
  label: string;
  /** Value expressed in the category's base unit (m, kg, L, s, K). */
  baseValue: number;
  display: string;
}

export interface CategoryDefinition {
  id: CategoryId;
  label: string;
  baseUnitId: string;
  defaultFrom: string;
  defaultTo: string;
  defaultValue: string;
  description: string;
  units: UnitDefinition[];
  quickPairs: QuickPair[];
  scaleMode: 'log' | 'linear';
  scaleMinBase: number;
  scaleMaxBase: number;
  benchmarks: ReferenceBenchmark[];
}

export const CATEGORIES: CategoryDefinition[] = [
  {
    id: 'length',
    label: 'Length',
    baseUnitId: 'm',
    defaultFrom: 'm',
    defaultTo: 'km',
    defaultValue: '1500',
    description: 'Distance, height, and metric or imperial lengths including meters and kilometers.',
    scaleMode: 'log',
    scaleMinBase: 0.01,
    scaleMaxBase: 100000,
    units: [
      { id: 'nm', name: 'Nanometer', plural: 'Nanometers', symbol: 'nm', system: 'metric', toBase: 1e-9 },
      { id: 'um', name: 'Micrometer', plural: 'Micrometers', symbol: 'µm', system: 'metric', toBase: 1e-6 },
      { id: 'mm', name: 'Millimeter', plural: 'Millimeters', symbol: 'mm', system: 'metric', toBase: 0.001 },
      { id: 'cm', name: 'Centimeter', plural: 'Centimeters', symbol: 'cm', system: 'metric', toBase: 0.01 },
      { id: 'm', name: 'Meter', plural: 'Meters', symbol: 'm', system: 'metric', toBase: 1 },
      { id: 'km', name: 'Kilometer', plural: 'Kilometers', symbol: 'km', system: 'metric', toBase: 1000 },
      { id: 'in', name: 'Inch', plural: 'Inches', symbol: 'in', system: 'imperial', toBase: 0.0254 },
      { id: 'ft', name: 'Foot', plural: 'Feet', symbol: 'ft', system: 'imperial', toBase: 0.3048 },
      { id: 'yd', name: 'Yard', plural: 'Yards', symbol: 'yd', system: 'imperial', toBase: 0.9144 },
      { id: 'mi', name: 'Mile', plural: 'Miles', symbol: 'mi', system: 'imperial', toBase: 1609.344 },
      { id: 'nmi', name: 'Nautical Mile', plural: 'Nautical Miles', symbol: 'nmi', system: 'other', toBase: 1852 },
    ],
    quickPairs: [
      { from: 'm', to: 'km', label: 'm → km', sampleValue: 1500 },
      { from: 'km', to: 'm', label: 'km → m', sampleValue: 5 },
      { from: 'km', to: 'mi', label: 'km → mi', sampleValue: 10 },
      { from: 'm', to: 'ft', label: 'm → ft', sampleValue: 1.8 },
      { from: 'cm', to: 'in', label: 'cm → in', sampleValue: 30 },
    ],
    benchmarks: [
      { label: 'Credit card', baseValue: 0.0856, display: '8.6 cm' },
      { label: 'Doorway', baseValue: 2.03, display: '2 m' },
      { label: 'Soccer pitch', baseValue: 105, display: '105 m' },
      { label: '1 kilometer', baseValue: 1000, display: '1 km' },
      { label: 'Marathon', baseValue: 42195, display: '42.2 km' },
    ],
  },
  {
    id: 'weight',
    label: 'Weight',
    baseUnitId: 'kg',
    defaultFrom: 'kg',
    defaultTo: 'lb',
    defaultValue: '10',
    description: 'Mass and everyday weight across metric grams, kilograms, tons, ounces, and pounds.',
    scaleMode: 'log',
    scaleMinBase: 0.001,
    scaleMaxBase: 10000,
    units: [
      { id: 'mg', name: 'Milligram', plural: 'Milligrams', symbol: 'mg', system: 'metric', toBase: 1e-6 },
      { id: 'g', name: 'Gram', plural: 'Grams', symbol: 'g', system: 'metric', toBase: 0.001 },
      { id: 'kg', name: 'Kilogram', plural: 'Kilograms', symbol: 'kg', system: 'metric', toBase: 1 },
      { id: 't', name: 'Metric Ton', plural: 'Metric Tons', symbol: 't', system: 'metric', toBase: 1000, note: '1,000 kg' },
      { id: 'oz', name: 'Ounce', plural: 'Ounces', symbol: 'oz', system: 'imperial', toBase: 0.028349523125 },
      { id: 'lb', name: 'Pound', plural: 'Pounds', symbol: 'lb', system: 'imperial', toBase: 0.45359237 },
      { id: 'st', name: 'Stone', plural: 'Stones', symbol: 'st', system: 'imperial', toBase: 6.35029318, note: '14 lb' },
      { id: 'us_ton', name: 'US Ton', plural: 'US Tons', symbol: 'ton', system: 'imperial', toBase: 907.18474, note: 'Short ton' },
    ],
    quickPairs: [
      { from: 'kg', to: 'lb', label: 'kg → lb', sampleValue: 10 },
      { from: 'lb', to: 'kg', label: 'lb → kg', sampleValue: 150 },
      { from: 'g', to: 'oz', label: 'g → oz', sampleValue: 250 },
      { from: 'kg', to: 'g', label: 'kg → g', sampleValue: 2.5 },
      { from: 't', to: 'lb', label: 't → lb', sampleValue: 1 },
    ],
    benchmarks: [
      { label: 'Paperclip', baseValue: 0.001, display: '1 g' },
      { label: 'Apple', baseValue: 0.18, display: '180 g' },
      { label: 'Laptop', baseValue: 1.5, display: '1.5 kg' },
      { label: 'Average adult', baseValue: 70, display: '70 kg' },
      { label: 'Compact car', baseValue: 1300, display: '1.3 t' },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    baseUnitId: 'L',
    defaultFrom: 'L',
    defaultTo: 'gal',
    defaultValue: '5',
    description: 'Liquid and cubic capacity for cooking, engineering, and shipping measurements.',
    scaleMode: 'log',
    scaleMinBase: 0.005,
    scaleMaxBase: 1000,
    units: [
      { id: 'mL', name: 'Milliliter', plural: 'Milliliters', symbol: 'mL', system: 'metric', toBase: 0.001 },
      { id: 'cL', name: 'Centiliter', plural: 'Centiliters', symbol: 'cL', system: 'metric', toBase: 0.01 },
      { id: 'L', name: 'Liter', plural: 'Liters', symbol: 'L', system: 'metric', toBase: 1 },
      { id: 'm3', name: 'Cubic Meter', plural: 'Cubic Meters', symbol: 'm³', system: 'metric', toBase: 1000 },
      { id: 'tsp', name: 'Teaspoon', plural: 'Teaspoons', symbol: 'tsp', system: 'imperial', toBase: 0.00492892159375, note: 'US' },
      { id: 'tbsp', name: 'Tablespoon', plural: 'Tablespoons', symbol: 'tbsp', system: 'imperial', toBase: 0.01478676478125, note: 'US' },
      { id: 'fl_oz', name: 'Fluid Ounce', plural: 'Fluid Ounces', symbol: 'fl oz', system: 'imperial', toBase: 0.0295735295625, note: 'US' },
      { id: 'cup', name: 'Cup', plural: 'Cups', symbol: 'cup', system: 'imperial', toBase: 0.2365882365, note: 'US' },
      { id: 'pt', name: 'Pint', plural: 'Pints', symbol: 'pt', system: 'imperial', toBase: 0.473176473, note: 'US liquid' },
      { id: 'qt', name: 'Quart', plural: 'Quarts', symbol: 'qt', system: 'imperial', toBase: 0.946352946, note: 'US liquid' },
      { id: 'gal', name: 'Gallon', plural: 'Gallons', symbol: 'gal', system: 'imperial', toBase: 3.785411784, note: 'US liquid' },
      { id: 'imp_gal', name: 'Imperial Gallon', plural: 'Imperial Gallons', symbol: 'imp gal', system: 'imperial', toBase: 4.54609, note: 'UK' },
      { id: 'in3', name: 'Cubic Inch', plural: 'Cubic Inches', symbol: 'in³', system: 'imperial', toBase: 0.016387064 },
      { id: 'ft3', name: 'Cubic Foot', plural: 'Cubic Feet', symbol: 'ft³', system: 'imperial', toBase: 28.316846592 },
    ],
    quickPairs: [
      { from: 'L', to: 'gal', label: 'L → gal', sampleValue: 5 },
      { from: 'mL', to: 'fl_oz', label: 'mL → fl oz', sampleValue: 500 },
      { from: 'cup', to: 'mL', label: 'cup → mL', sampleValue: 2 },
      { from: 'm3', to: 'L', label: 'm³ → L', sampleValue: 1 },
      { from: 'gal', to: 'L', label: 'gal → L', sampleValue: 1 },
    ],
    benchmarks: [
      { label: 'Teaspoon', baseValue: 0.005, display: '5 mL' },
      { label: 'Espresso', baseValue: 0.03, display: '30 mL' },
      { label: 'Water bottle', baseValue: 0.5, display: '500 mL' },
      { label: 'US gallon', baseValue: 3.785, display: '3.79 L' },
      { label: 'Bathtub', baseValue: 150, display: '150 L' },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    baseUnitId: 's',
    defaultFrom: 'h',
    defaultTo: 'min',
    defaultValue: '2.5',
    description: 'Durations from nanoseconds to decades for scheduling, physics, and everyday planning.',
    scaleMode: 'log',
    scaleMinBase: 1,
    scaleMaxBase: 31556952,
    units: [
      { id: 'ns', name: 'Nanosecond', plural: 'Nanoseconds', symbol: 'ns', system: 'si', toBase: 1e-9 },
      { id: 'us', name: 'Microsecond', plural: 'Microseconds', symbol: 'µs', system: 'si', toBase: 1e-6 },
      { id: 'ms', name: 'Millisecond', plural: 'Milliseconds', symbol: 'ms', system: 'si', toBase: 0.001 },
      { id: 's', name: 'Second', plural: 'Seconds', symbol: 's', system: 'si', toBase: 1 },
      { id: 'min', name: 'Minute', plural: 'Minutes', symbol: 'min', system: 'other', toBase: 60 },
      { id: 'h', name: 'Hour', plural: 'Hours', symbol: 'h', system: 'other', toBase: 3600 },
      { id: 'd', name: 'Day', plural: 'Days', symbol: 'd', system: 'other', toBase: 86400 },
      { id: 'wk', name: 'Week', plural: 'Weeks', symbol: 'wk', system: 'other', toBase: 604800 },
      { id: 'mo', name: 'Month', plural: 'Months', symbol: 'mo', system: 'other', toBase: 2629746, note: 'Avg 30.44 d' },
      { id: 'yr', name: 'Year', plural: 'Years', symbol: 'yr', system: 'other', toBase: 31556952, note: 'Avg 365.24 d' },
      { id: 'dec', name: 'Decade', plural: 'Decades', symbol: 'dec', system: 'other', toBase: 315569520 },
    ],
    quickPairs: [
      { from: 'h', to: 'min', label: 'h → min', sampleValue: 2.5 },
      { from: 'd', to: 'h', label: 'd → h', sampleValue: 3 },
      { from: 's', to: 'ms', label: 's → ms', sampleValue: 1.2 },
      { from: 'wk', to: 'd', label: 'wk → d', sampleValue: 4 },
      { from: 'yr', to: 'd', label: 'yr → d', sampleValue: 1 },
    ],
    benchmarks: [
      { label: 'Heartbeat', baseValue: 1, display: '1 s' },
      { label: 'Song', baseValue: 210, display: '3.5 min' },
      { label: 'Workday', baseValue: 28800, display: '8 h' },
      { label: 'Week', baseValue: 604800, display: '7 d' },
      { label: 'Year', baseValue: 31556952, display: '365 d' },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    baseUnitId: 'K',
    defaultFrom: 'C',
    defaultTo: 'F',
    defaultValue: '25',
    description: 'Thermodynamic and everyday temperature scales with exact affine conversions.',
    scaleMode: 'linear',
    scaleMinBase: 0,
    scaleMaxBase: 400,
    units: [
      {
        id: 'C',
        name: 'Celsius',
        plural: 'Celsius',
        symbol: '°C',
        system: 'metric',
        fromUnitToBase: (v) => v + 273.15,
        fromBaseToUnit: (k) => k - 273.15,
      },
      {
        id: 'F',
        name: 'Fahrenheit',
        plural: 'Fahrenheit',
        symbol: '°F',
        system: 'imperial',
        fromUnitToBase: (v) => (v + 459.67) * (5 / 9),
        fromBaseToUnit: (k) => k * (9 / 5) - 459.67,
      },
      {
        id: 'K',
        name: 'Kelvin',
        plural: 'Kelvin',
        symbol: 'K',
        system: 'si',
        fromUnitToBase: (v) => v,
        fromBaseToUnit: (k) => k,
      },
      {
        id: 'R',
        name: 'Rankine',
        plural: 'Rankine',
        symbol: '°R',
        system: 'other',
        fromUnitToBase: (v) => v * (5 / 9),
        fromBaseToUnit: (k) => k * (9 / 5),
      },
    ],
    quickPairs: [
      { from: 'C', to: 'F', label: '°C → °F', sampleValue: 25 },
      { from: 'F', to: 'C', label: '°F → °C', sampleValue: 98.6 },
      { from: 'C', to: 'K', label: '°C → K', sampleValue: 20 },
      { from: 'F', to: 'K', label: '°F → K', sampleValue: 32 },
    ],
    benchmarks: [
      { label: 'Abs. zero', baseValue: 0, display: '0 K' },
      { label: 'Freezing', baseValue: 273.15, display: '0 °C' },
      { label: 'Room temp', baseValue: 295.15, display: '22 °C' },
      { label: 'Body temp', baseValue: 310.15, display: '37 °C' },
      { label: 'Boiling', baseValue: 373.15, display: '100 °C' },
    ],
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryDefinition> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<CategoryId, CategoryDefinition>
);

export function getUnit(categoryId: CategoryId, unitId: string): UnitDefinition {
  const category = CATEGORY_MAP[categoryId];
  return category.units.find((u) => u.id === unitId) ?? category.units[0];
}

export function toBaseValue(categoryId: CategoryId, unitId: string, value: number): number {
  const unit = getUnit(categoryId, unitId);
  if (unit.fromUnitToBase) {
    return unit.fromUnitToBase(value);
  }
  return value * (unit.toBase ?? 1);
}

export function fromBaseValue(categoryId: CategoryId, unitId: string, baseValue: number): number {
  const unit = getUnit(categoryId, unitId);
  if (unit.fromBaseToUnit) {
    return unit.fromBaseToUnit(baseValue);
  }
  return baseValue / (unit.toBase ?? 1);
}

export function convertValue(
  categoryId: CategoryId,
  fromUnitId: string,
  toUnitId: string,
  value: number
): number {
  if (!Number.isFinite(value)) return NaN;
  if (fromUnitId === toUnitId) return value;
  const base = toBaseValue(categoryId, fromUnitId, value);
  return fromBaseValue(categoryId, toUnitId, base);
}

export function getLinearFactor(
  categoryId: CategoryId,
  fromUnitId: string,
  toUnitId: string
): number | null {
  if (categoryId === 'temperature') return null;
  const fromUnit = getUnit(categoryId, fromUnitId);
  const toUnit = getUnit(categoryId, toUnitId);
  return (fromUnit.toBase ?? 1) / (toUnit.toBase ?? 1);
}

export function getTemperatureFormula(fromId: string, toId: string): string {
  if (fromId === toId) return `${toId} = ${fromId}`;
  const key = `${fromId}->${toId}`;
  const map: Record<string, string> = {
    'C->F': '°F = (°C × 9/5) + 32',
    'F->C': '°C = (°F − 32) × 5/9',
    'C->K': 'K = °C + 273.15',
    'K->C': '°C = K − 273.15',
    'F->K': 'K = (°F + 459.67) × 5/9',
    'K->F': '°F = (K × 9/5) − 459.67',
    'C->R': '°R = (°C + 273.15) × 9/5',
    'R->C': '°C = (°R − 491.67) × 5/9',
    'F->R': '°R = °F + 459.67',
    'R->F': '°F = °R − 459.67',
    'K->R': '°R = K × 9/5',
    'R->K': 'K = °R × 5/9',
  };
  return map[key] ?? '';
}

export function isBelowAbsoluteZero(unitId: string, value: number): boolean {
  if (!Number.isFinite(value)) return false;
  const kelvin = toBaseValue('temperature', unitId, value);
  return kelvin < -1e-9;
}
