import { DashboardConfig, ImportedData } from './types';

export type ConfigColumnTarget =
  | { kind: 'kpi'; id: string; field: 'column' | 'comparisonColumn' | 'sparklineColumn' | 'dateColumn' }
  | { kind: 'chart'; id: string; field: 'xColumn' }
  | { kind: 'series'; chartId: string; seriesId: string; field: 'column' };

export interface ColumnReference {
  key: string;
  label: string;
  target: ConfigColumnTarget;
  value: string;
  required: boolean;
  accepts: 'number' | 'any';
}

export interface RefreshPlan {
  references: ColumnReference[];
  autoMapped: Record<string, string>;
  unresolved: ColumnReference[];
}

function normalize(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function tokens(name: string): string[] {
  return normalize(name).match(/[a-z0-9]+/g) || [];
}

export function compatibleColumns(data: ImportedData, accepts: 'number' | 'any'): string[] {
  return data.columns
    .filter((column) => accepts === 'any' || column.type === 'number')
    .map((column) => column.name);
}

export function findBestColumnMatch(
  original: string,
  data: ImportedData,
  accepts: 'number' | 'any',
  allowFallback = true
): string | undefined {
  const candidates = compatibleColumns(data, accepts);
  if (candidates.length === 0) return undefined;
  if (candidates.includes(original)) return original;

  const originalKey = normalize(original);
  const exact = candidates.find((candidate) => normalize(candidate) === originalKey);
  if (exact) return exact;

  const originalTokens = tokens(original);
  if (originalTokens.length > 0) {
    const overlapping = candidates
      .map((candidate) => ({
        candidate,
        score: tokens(candidate).filter((token) => originalTokens.includes(token)).length,
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score);
    if (overlapping.length > 0) return overlapping[0].candidate;
  }

  return allowFallback ? candidates[0] : undefined;
}

export function listColumnReferences(config: DashboardConfig): ColumnReference[] {
  const references: ColumnReference[] = [];

  for (const kpi of config.kpis) {
    references.push({
      key: `kpi:${kpi.id}:column`,
      label: `${kpi.title} — value`,
      target: { kind: 'kpi', id: kpi.id, field: 'column' },
      value: kpi.column,
      required: true,
      accepts: 'number',
    });
    if (kpi.comparisonColumn) {
      references.push({
        key: `kpi:${kpi.id}:comparisonColumn`,
        label: `${kpi.title} — comparison`,
        target: { kind: 'kpi', id: kpi.id, field: 'comparisonColumn' },
        value: kpi.comparisonColumn,
        required: false,
        accepts: 'number',
      });
    }
    if (kpi.sparklineColumn) {
      references.push({
        key: `kpi:${kpi.id}:sparklineColumn`,
        label: `${kpi.title} — sparkline`,
        target: { kind: 'kpi', id: kpi.id, field: 'sparklineColumn' },
        value: kpi.sparklineColumn,
        required: false,
        accepts: 'number',
      });
    }
    if (kpi.dateColumn) {
      references.push({
        key: `kpi:${kpi.id}:dateColumn`,
        label: `${kpi.title} — date column`,
        target: { kind: 'kpi', id: kpi.id, field: 'dateColumn' },
        value: kpi.dateColumn,
        required: false,
        accepts: 'any',
      });
    }
  }

  for (const chart of config.charts) {
    references.push({
      key: `chart:${chart.id}:xColumn`,
      label: `${chart.title} — X axis`,
      target: { kind: 'chart', id: chart.id, field: 'xColumn' },
      value: chart.xColumn,
      required: true,
      accepts: 'any',
    });
    for (const series of chart.series) {
      references.push({
        key: `series:${chart.id}:${series.id}:column`,
        label: `${chart.title} — ${series.label}`,
        target: { kind: 'series', chartId: chart.id, seriesId: series.id, field: 'column' },
        value: series.column,
        required: true,
        accepts: 'number',
      });
    }
  }

  return references;
}

export function buildRefreshPlan(config: DashboardConfig, newData: ImportedData): RefreshPlan {
  const references = listColumnReferences(config);
  const autoMapped: Record<string, string> = {};
  const unresolved: ColumnReference[] = [];

  for (const reference of references) {
    const match = reference.value
      ? findBestColumnMatch(reference.value, newData, reference.accepts, reference.required)
      : undefined;
    if (match) {
      autoMapped[reference.key] = match;
    } else {
      unresolved.push(reference);
    }
  }

  return { references, autoMapped, unresolved };
}

export function applyRefreshMappings(
  config: DashboardConfig,
  references: ColumnReference[],
  values: Record<string, string>
): DashboardConfig {
  const resolve = (reference: ColumnReference): string | undefined => {
    const value = values[reference.key] ?? reference.value;
    return value ? value : undefined;
  };

  const next: DashboardConfig = {
    ...config,
    kpis: config.kpis.map((kpi) => {
      const updated = { ...kpi };
      for (const reference of references) {
        if (reference.target.kind !== 'kpi' || reference.target.id !== kpi.id) continue;
        const value = resolve(reference);
        switch (reference.target.field) {
          case 'column':
            updated.column = value ?? '';
            break;
          case 'comparisonColumn':
            updated.comparisonColumn = value;
            break;
          case 'sparklineColumn':
            updated.sparklineColumn = value;
            break;
          case 'dateColumn':
            updated.dateColumn = value;
            break;
        }
      }
      return updated;
    }),
    charts: config.charts.map((chart) => {
      const updated = {
        ...chart,
        series: chart.series.map((series) => ({ ...series })),
      };
      for (const reference of references) {
        const target = reference.target;
        if (target.kind === 'chart' && target.id === chart.id) {
          updated.xColumn = resolve(reference) ?? '';
        }
        if (target.kind === 'series' && target.chartId === chart.id) {
          const series = updated.series.find((item) => item.id === target.seriesId);
          if (series && target.field === 'column') series.column = resolve(reference) ?? '';
        }
      }
      return updated;
    }),
  };

  return next;
}
