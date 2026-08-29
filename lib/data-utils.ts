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
      return Math.min(...nums);
    case 'max':
      return Math.max(...nums);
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

export function formatCompact(value: number, opts?: { prefix?: string; suffix?: string }): string {
  const abs = Math.abs(value);
  let formatted: string;
  if (abs >= 1_000_000_000) formatted = (value / 1_000_000_000).toFixed(1) + 'B';
  else if (abs >= 1_000_000) formatted = (value / 1_000_000).toFixed(1) + 'M';
  else if (abs >= 1_000) formatted = (value / 1_000).toFixed(1) + 'K';
  else formatted = value.toFixed(0);
  return `${opts?.prefix ?? ''}${formatted}${opts?.suffix ?? ''}`;
}

export function getFileExtension(fileName: string): string {
  const parts = fileName.split('.');
  return parts.length > 1 ? parts.pop()!.toLowerCase() : '';
}

export function buildSparklineData(
  data: ImportedData,
  column: string,
  groupColumn?: string
): number[] {
  if (!column) return [];

  if (groupColumn) {
    const groups = groupBy(data, groupColumn);
    const points: number[] = [];
    for (const [, rows] of Array.from(groups)) {
      const values = rows
        .map((r) => r[column])
        .filter((v) => v !== null && v !== '')
        .map((v) => (typeof v === 'number' ? v : Number(v)))
        .filter((v) => !isNaN(v));
      points.push(aggregate(values, 'sum'));
    }
    return points;
  }

  return getNumericValues(data, column);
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
  return { min: Math.min(...values), max: Math.max(...values) };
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
): { delta: number; direction: 'up' | 'down' | 'flat'; percentage: number } {
  const values = getNumericValues(data, column);
  const current = aggregate(values, aggregation);

  if (comparisonColumn) {
    const compValues = getNumericValues(data, comparisonColumn);
    const comparison = aggregate(compValues, aggregation);
    if (comparison === 0) {
      return { delta: 0, direction: 'flat', percentage: 0 };
    }
    const delta = current - comparison;
    const percentage = (delta / Math.abs(comparison)) * 100;
    const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
    return { delta, direction, percentage };
  }

  if (values.length < 2) {
    return { delta: 0, direction: 'flat', percentage: 0 };
  }

  const first = values[0];
  const last = values[values.length - 1];
  if (first === 0) {
    return { delta: 0, direction: 'flat', percentage: 0 };
  }
  const delta = last - first;
  const percentage = (delta / Math.abs(first)) * 100;
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  return { delta, direction, percentage };
}
