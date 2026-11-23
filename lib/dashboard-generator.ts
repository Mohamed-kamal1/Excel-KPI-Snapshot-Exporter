import {
  ChartConfig,
  DashboardConfig,
  DataColumn,
  ImportedData,
  KpiCardConfig,
  KpiAggregation,
  ThemeName,
  KPI_COLORS,
  THEME_PALETTES,
} from './types';

const CURRENCY_PATTERN = /revenue|sales|amount|price|cost|spend|budget|profit|income|value|dollars?|\$/i;
const PERCENT_PATTERN = /percent|percentage|rate|margin|growth|churn|ratio|%|pct/i;
const COUNT_PATTERN = /count|user|customer|order|unit|quantity|qty|item|volume|number of/i;
const IDENTIFIER_PATTERN = /^(id|year|postal|zip|code|sku)$/i;

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function humanizeColumnName(name: string): string {
  const spaced = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  return spaced
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function numberValues(data: ImportedData, column: string): number[] {
  return data.rows
    .map((row) => row[column])
    .filter((value) => value !== null && value !== '' && value !== undefined)
    .map((value) => Number(value))
    .filter((value) => !isNaN(value));
}

function inferFormat(data: ImportedData, column: DataColumn) {
  const isPercent = PERCENT_PATTERN.test(column.name);
  const isCurrency = CURRENCY_PATTERN.test(column.name);
  const values = numberValues(data, column.name);
  const maxAbs = values.reduce((max, value) => Math.max(max, Math.abs(value)), 0);

  let icon = 'Activity';
  if (/user|customer|member/i.test(column.name)) icon = 'Users';
  else if (/order|transaction|sale/i.test(column.name)) icon = 'ShoppingCart';
  else if (/revenue|profit|price|amount|cost|income|sales/i.test(column.name)) icon = 'DollarSign';
  else if (/growth|increase/i.test(column.name)) icon = 'TrendingUp';
  else if (/churn|decline|loss/i.test(column.name)) icon = 'TrendingDown';
  else if (isPercent) icon = 'Percent';
  else if (/target|goal|score/i.test(column.name)) icon = 'Target';

  return {
    prefix: isCurrency ? '$' : undefined,
    suffix: isPercent ? '%' : undefined,
    decimals: isPercent ? 1 : undefined,
    valueMultiplier: isPercent && maxAbs > 0 && maxAbs <= 1.5 ? 100 : undefined,
    aggregation: (isPercent ? 'avg' : 'sum') as KpiAggregation,
    icon,
  };
}

function metricScore(data: ImportedData, column: DataColumn): number {
  if (column.type !== 'number') return -100;
  let score = 0;
  const name = normalizeName(column.name);
  if (CURRENCY_PATTERN.test(column.name)) score += 4;
  if (COUNT_PATTERN.test(column.name)) score += 3;
  if (PERCENT_PATTERN.test(column.name)) score += 2;
  if (IDENTIFIER_PATTERN.test(column.name)) score -= 8;
  if (/(^|year|month|day|quarter)(20\d{2}|\d{1,2})$/.test(name)) score -= 4;
  if (numberValues(data, column.name).length === 0) score -= 20;
  return score;
}

function dimensionScore(column: DataColumn): number {
  if (column.type === 'number') return -100;
  let score = 0;
  const name = normalizeName(column.name);
  if (column.type === 'date') score += 4;
  if (/date|month|week|quarter|period|day/.test(column.name)) score += 3;
  if (/region|category|product|segment|channel|country|city|team|status|type/.test(column.name)) score += 3;
  if (/id|code|note|comment|description/.test(name)) score -= 6;
  return score;
}

function findDateColumn(data: ImportedData): string | undefined {
  const candidates = data.columns.filter(
    (column) =>
      column.type === 'date' ||
      /date|month|week|quarter|period|day|time/i.test(column.name)
  );
  return candidates.sort((a, b) => dimensionScore(b) - dimensionScore(a))[0]?.name;
}

function findComparisonColumn(metric: string, numericColumns: string[]): string | undefined {
  const metricKey = normalizeName(metric);
  return numericColumns.find((candidate) => {
    if (candidate === metric) return false;
    const key = normalizeName(candidate);
    return (
      key === `previous${metricKey}` ||
      key === `prev${metricKey}` ||
      key === `prior${metricKey}` ||
      key === `last${metricKey}` ||
      key === `${metricKey}previous` ||
      key === `${metricKey}prev` ||
      key === `${metricKey}prior` ||
      key === `${metricKey}ly` ||
      key === `ly${metricKey}`
    );
  });
}

function titleForMetric(metric: string, aggregation: KpiAggregation): string {
  const label = humanizeColumnName(metric);
  const prefix = aggregation === 'avg' ? 'Average' : 'Total';
  if (PERCENT_PATTERN.test(metric) || /^(average|avg)\b/i.test(label)) return label;
  return `${prefix} ${label}`;
}

/** Builds a starter dashboard whose labels and units come from the imported file. */
export function generateDashboardConfig(
  data: ImportedData,
  options: { theme?: ThemeName } = {}
): DashboardConfig {
  const numericColumns = data.columns
    .filter((column) => column.type === 'number')
    .sort((a, b) => metricScore(data, b) - metricScore(data, a) || a.index - b.index)
    .filter((column) => metricScore(data, column) > -10);
  const numericNames = numericColumns.map((column) => column.name);
  const dimensions = data.columns
    .filter((column) => column.type !== 'number')
    .sort((a, b) => dimensionScore(b) - dimensionScore(a) || a.index - b.index)
    .filter((column) => dimensionScore(column) > -10);
  const dateColumn = findDateColumn(data);
  const theme = options.theme ?? 'ocean';
  const palette = THEME_PALETTES[theme].colors;

  const kpis: KpiCardConfig[] = numericColumns.slice(0, 4).map((column, index) => {
    const format = inferFormat(data, column);
    return {
      id: `kpi-${normalizeName(column.name)}-${index}`,
      title: titleForMetric(column.name, format.aggregation),
      column: column.name,
      aggregation: format.aggregation,
      prefix: format.prefix,
      suffix: format.suffix,
      decimals: format.decimals,
      valueMultiplier: format.valueMultiplier,
      color: palette[index % palette.length],
      icon: format.icon,
      comparisonColumn: dateColumn ? undefined : findComparisonColumn(column.name, numericNames),
      sparklineColumn: column.name,
      dateColumn,
      comparisonPeriod: dateColumn ? 'month' : undefined,
    };
  });

  const charts: ChartConfig[] = [];
  const xColumn = dateColumn || dimensions[0]?.name;
  if (numericColumns[0] && xColumn) {
    const primary = numericColumns[0];
    const comparison = findComparisonColumn(primary.name, numericNames);
    const series = [
      {
        id: 'series-primary',
        column: primary.name,
        label: humanizeColumnName(primary.name),
        color: palette[0],
        aggregation: 'sum' as const,
      },
    ];
    if (comparison) {
      series.push({
        id: 'series-comparison',
        column: comparison,
        label: humanizeColumnName(comparison),
        color: palette[3] || '#94a3b8',
        aggregation: 'sum',
      });
    }
    charts.push({
      id: 'chart-primary',
      title: dateColumn
        ? `${humanizeColumnName(primary.name)} Trend`
        : `${humanizeColumnName(primary.name)} by ${humanizeColumnName(xColumn)}`,
      type: dateColumn ? 'line' : 'bar',
      xColumn,
      series,
      colorTheme: theme,
    });
  }

  const secondaryDimension = dimensions.find((column) => column.name !== xColumn) || dimensions[0];
  if (numericColumns[1] && secondaryDimension) {
    const metric = numericColumns[1];
    charts.push({
      id: 'chart-secondary',
      title: `${humanizeColumnName(metric.name)} by ${humanizeColumnName(secondaryDimension.name)}`,
      type: 'bar',
      xColumn: secondaryDimension.name,
      series: [
        {
          id: 'series-secondary',
          column: metric.name,
          label: humanizeColumnName(metric.name),
          color: palette[1] || KPI_COLORS[1],
          aggregation: 'sum',
        },
      ],
      colorTheme: theme,
    });
  }

  if (numericColumns[0] && secondaryDimension && charts.length < 3) {
    const metric = numericColumns[2] || numericColumns[0];
    charts.push({
      id: 'chart-distribution',
      title: `${humanizeColumnName(metric.name)} Share by ${humanizeColumnName(secondaryDimension.name)}`,
      type: 'pie',
      xColumn: secondaryDimension.name,
      series: [
        {
          id: 'series-distribution',
          column: metric.name,
          label: humanizeColumnName(metric.name),
          color: palette[2] || KPI_COLORS[2],
          aggregation: 'sum',
        },
      ],
      colorTheme: theme,
    });
  }

  const fileName = data.fileName.replace(/\.[^.]+$/, '');
  return {
    title: humanizeColumnName(fileName) || 'Dashboard',
    subtitle: `${data.rowCount.toLocaleString()} rows · ${data.columns.length} columns`,
    kpis,
    charts,
    theme,
  };
}
