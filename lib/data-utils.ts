import { ImportedData, AggregationType, KpiAggregation, DataColumn } from './types';

export function inferColumnType(
  values: (string | number | boolean | null)[]
): DataColumn['type'] {
  const nonNull = values.filter((v) => v !== null && v !== '');
  if (nonNull.length === 0) return 'string';

  let allNumbers = true;
  let allDates = true;
  let allBooleans = true;

  for (const v of nonNull) {
    if (typeof v === 'number') {
      allDates = false;
      allBooleans = false;
      continue;
    }
    if (typeof v === 'boolean') {
      allNumbers = false;
      allDates = false;
      continue;
    }
    const str = String(v);
    if (allNumbers && isNaN(Number(str)) || str.trim() === '') allNumbers = false;
    if (allDates && !isValidDate(str)) allDates = false;
    if (allBooleans && !/^(true|false|yes|no|0|1)$/i.test(str.trim())) allBooleans = false;
    if (!allNumbers && !allDates && !allBooleans) break;
  }

  if (allNumbers) return 'number';
  if (allBooleans) return 'boolean';
  if (allDates) return 'date';
  return 'string';
}

function isValidDate(str: string): boolean {
  if (/^\d{4}-\d{1,2}-\d{1,2}/.test(str)) return true;
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(str)) return true;
  const d = new Date(str);
  return !isNaN(d.getTime()) && str.length > 6;
}

export function aggregate(
  values: number[],
  agg: AggregationType | KpiAggregation
): number {
  const nums = values.filter((v) => !isNaN(v));
  if (nums.length === 0) return 0;

  switch (agg) {
    case 'sum':
      return nums.reduce((a, b) => a + b, 0);
    case 'avg':
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    case 'min':
      return nums.reduce((min, value) => (value < min ? value : min), nums[0]);
    case 'max':
      return nums.reduce((max, value) => (value > max ? value : max), nums[0]);
    case 'count':
      return nums.length;
    case 'distinct':
      return new Set(nums).size;
    case 'first':
      return nums[0];
    case 'last':
      return nums[nums.length - 1];
    default:
      return 0;
  }
}

export function getNumericValues(
  data: ImportedData,
  column: string
): number[] {
  return data.rows
    .map((r) => r[column])
    .filter((v) => v !== null && v !== '')
    .map((v) => (typeof v === 'number' ? v : Number(v)))
    .filter((v) => !isNaN(v));
}

export function groupBy(
  data: ImportedData,
  xColumn: string
): Map<string, Record<string, string | number | boolean | null>[]> {
  const groups = new Map<string, Record<string, string | number | boolean | null>[]>();
  for (const row of data.rows) {
    const key = String(row[xColumn] ?? '—');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }
  return groups;
}

export function buildChartData(
  data: ImportedData,
  xColumn: string,
  series: { column: string; aggregation: AggregationType; label: string }[]
): Record<string, number | string>[] {
  const groups = groupBy(data, xColumn);
  const result: Record<string, number | string>[] = [];

  for (const [key, rows] of Array.from(groups)) {
    const point: Record<string, number | string> = { name: key };
    for (const s of series) {
      const values = rows
        .map((r) => r[s.column])
        .filter((v) => v !== null && v !== '')
        .map((v) => (typeof v === 'number' ? v : Number(v)))
        .filter((v) => !isNaN(v));
      point[s.label] = aggregate(values, s.aggregation);
    }
    result.push(point);
  }

  return result;
}

export function formatNumber(value: number, opts?: { prefix?: string; suffix?: string; decimals?: number }): string {
  const decimals = opts?.decimals ?? 0;
  const formatted = value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${opts?.prefix ?? ''}${formatted}${opts?.suffix ?? ''}`;
}

export function formatCompact(
  value: number,
  opts?: { prefix?: string; suffix?: string; decimals?: number }
): string {
  const abs = Math.abs(value);
  let formatted: string;
  if (abs >= 1_000_000_000) formatted = (value / 1_000_000_000).toFixed(1) + 'B';
  else if (abs >= 1_000_000) formatted = (value / 1_000_000).toFixed(1) + 'M';
  else if (abs >= 1_000) formatted = (value / 1_000).toFixed(1) + 'K';
  else formatted = value.toFixed(opts?.decimals ?? 0);
  return `${opts?.prefix ?? ''}${formatted}${opts?.suffix ?? ''}`;
}

export function getFileExtension(fileName: string): string {
  const parts = fileName.split('.');
  return parts.length > 1 ? parts.pop()!.toLowerCase() : '';
}

type CellValue = string | number | boolean | Date | null;
export type ComparisonPeriod = 'month' | 'quarter' | 'year';

export interface TrendResult {
  delta: number;
  direction: 'up' | 'down' | 'flat';
  percentage: number;
  label?: string;
  current?: number;
  previous?: number;
  periodCount?: number;
}

function toNumber(value: CellValue | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = typeof value === 'number' ? value : Number(value);
  return isNaN(num) ? null : num;
}

function cellToDate(value: CellValue | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const date = new Date(String(value));
  return isNaN(date.getTime()) ? null : date;
}

function periodKey(value: CellValue | undefined, granularity: ComparisonPeriod): string | null {
  if (value === null || value === undefined || value === '') return null;
  const raw = String(value).trim();

  if (granularity === 'year') {
    const yearMatch = raw.match(/^(\d{4})/);
    if (yearMatch) return yearMatch[1];
  }
  if (granularity === 'quarter') {
    const quarterMatch = raw.match(/^(\d{4})[-/]?Q([1-4])$/i);
    if (quarterMatch) return `${quarterMatch[1]}-Q${quarterMatch[2]}`;
  }
  if (granularity === 'month') {
    const monthMatch = raw.match(/^(\d{4})[-/](\d{1,2})/);
    if (monthMatch) return `${monthMatch[1]}-${monthMatch[2].padStart(2, '0')}`;
  }

  const date = cellToDate(value);
  if (!date) return null;
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  if (granularity === 'year') return String(year);
  if (granularity === 'quarter') return `${year}-Q${Math.ceil(month / 3)}`;
  return `${year}-${String(month).padStart(2, '0')}`;
}

function compareChronologicalKeys(a: string, b: string): number {
  const dateA = cellToDate(a);
  const dateB = cellToDate(b);
  if (dateA && dateB) return dateA.getTime() - dateB.getTime();
  return a.localeCompare(b);
}

export function buildSparklineData(
  data: ImportedData,
  column: string,
  groupColumn?: string,
  granularity?: ComparisonPeriod
): number[] {
  if (!column) return [];

  if (groupColumn) {
    const groups = groupBy(data, groupColumn);
    const entries = Array.from(groups.entries());
    if (granularity) {
      entries.sort(([a], [b]) => compareChronologicalKeys(a, b));
    } else if (data.columns.find((c) => c.name === groupColumn)?.type === 'date') {
      entries.sort(([a], [b]) => compareChronologicalKeys(a, b));
    }

    return entries.map(([, rows]) =>
      aggregate(
        rows
          .map((r) => toNumber(r[column]))
          .filter((v): v is number => v !== null),
        'sum'
      )
    );
  }

  return getNumericValues(data, column);
}

export function computePeriodTrend(
  data: ImportedData,
  column: string,
  dateColumn: string,
  aggregation: KpiAggregation,
  granularity: ComparisonPeriod = 'month'
): TrendResult {
  const buckets = new Map<string, number[]>();

  for (const row of data.rows) {
    const key = periodKey(row[dateColumn], granularity);
    const value = toNumber(row[column]);
    if (!key || value === null) continue;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(value);
  }

  const keys = Array.from(buckets.keys()).sort(compareChronologicalKeys);
  const flat: TrendResult = {
    delta: 0,
    direction: 'flat',
    percentage: 0,
    label: `first ${granularity}`,
    periodCount: keys.length,
  };
  if (keys.length < 2) return flat;

  const current = aggregate(buckets.get(keys[keys.length - 1])!, aggregation);
  const previous = aggregate(buckets.get(keys[keys.length - 2])!, aggregation);
  if (previous === 0) {
    return { ...flat, current, previous, label: `vs previous ${granularity}` };
  }

  const delta = current - previous;
  return {
    delta,
    direction: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat',
    percentage: (delta / Math.abs(previous)) * 100,
    label: `vs previous ${granularity}`,
    current,
    previous,
    periodCount: keys.length,
  };
}

export function searchRows(
  data: ImportedData,
  query: string
): ImportedData {
  if (!query.trim()) return data;
  const lower = query.toLowerCase();
  const filtered = data.rows.filter((row) =>
    Object.values(row).some(
      (v) => v !== null && v !== undefined && String(v).toLowerCase().includes(lower)
    )
  );
  return { ...data, rows: filtered, rowCount: filtered.length };
}

export function filterByColumnValues(
  data: ImportedData,
  filters: Record<string, string[]>
): ImportedData {
  const activeFilters = Object.entries(filters).filter(([, vals]) => vals.length > 0);
  if (activeFilters.length === 0) return data;

  const filtered = data.rows.filter((row) =>
    activeFilters.every(([col, vals]) => {
      const cellVal = String(row[col] ?? '');
      return vals.includes(cellVal);
    })
  );
  return { ...data, rows: filtered, rowCount: filtered.length };
}

export function filterByNumericRange(
  data: ImportedData,
  column: string,
  min: number | null,
  max: number | null
): ImportedData {
  if (min === null && max === null) return data;

  const filtered = data.rows.filter((row) => {
    const raw = row[column];
    if (raw === null || raw === undefined || raw === '') return false;
    const num = typeof raw === 'number' ? raw : Number(raw);
    if (isNaN(num)) return false;
    if (min !== null && num < min) return false;
    if (max !== null && num > max) return false;
    return true;
  });
  return { ...data, rows: filtered, rowCount: filtered.length };
}

export function getUniqueValues(
  data: ImportedData,
  column: string
): string[] {
  const set = new Set<string>();
  for (const row of data.rows) {
    const val = row[column];
    if (val !== null && val !== undefined && val !== '') {
      set.add(String(val));
    }
  }
  return Array.from(set).sort();
}

export function getNumericRange(
  data: ImportedData,
  column: string
): { min: number; max: number } {
  const values = getNumericValues(data, column);
  if (values.length === 0) return { min: 0, max: 0 };
  return {
    min: values.reduce((min, value) => (value < min ? value : min), values[0]),
    max: values.reduce((max, value) => (value > max ? value : max), values[0]),
  };
}

export function applyFilters(
  data: ImportedData,
  columnFilters: Record<string, string[]>,
  rangeFilters: Record<string, { min: number | null; max: number | null }>
): ImportedData {
  let result = data;
  result = filterByColumnValues(result, columnFilters);
  for (const [col, range] of Object.entries(rangeFilters)) {
    if (range.min !== null || range.max !== null) {
      result = filterByNumericRange(result, col, range.min, range.max);
    }
  }
  return result;
}

export function computeTrend(
  data: ImportedData,
  column: string,
  aggregation: KpiAggregation,
  comparisonColumn?: string
): TrendResult {
  const values = getNumericValues(data, column);
  const current = aggregate(values, aggregation);

  if (comparisonColumn) {
    const compValues = getNumericValues(data, comparisonColumn);
    const comparison = aggregate(compValues, aggregation);
    if (comparison === 0) {
      return { delta: 0, direction: 'flat', percentage: 0, label: 'vs comparison', current, previous: comparison };
    }
    const delta = current - comparison;
    const percentage = (delta / Math.abs(comparison)) * 100;
    const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
    return { delta, direction, percentage, label: 'vs comparison', current, previous: comparison };
  }

  if (values.length < 2) {
    return { delta: 0, direction: 'flat', percentage: 0, label: 'first period', current };
  }

  const first = values[0];
  const last = values[values.length - 1];
  if (first === 0) {
    return { delta: 0, direction: 'flat', percentage: 0, label: 'first period', current };
  }
  const delta = last - first;
  const percentage = (delta / Math.abs(first)) * 100;
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  return { delta, direction, percentage, label: 'first vs last', current, previous: first };
}
