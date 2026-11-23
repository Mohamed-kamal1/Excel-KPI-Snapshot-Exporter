export type ColumnType = 'number' | 'string' | 'date' | 'boolean';

export interface DataColumn {
  name: string;
  type: ColumnType;
  index: number;
}

export type AggregationType = 'sum' | 'avg' | 'min' | 'max' | 'count' | 'first' | 'last';

export type ChartType = 'line' | 'bar' | 'pie' | 'area';

export type KpiAggregation = 'sum' | 'avg' | 'min' | 'max' | 'count' | 'distinct';

export interface KpiCardConfig {
  id: string;
  title: string;
  column: string;
  aggregation: KpiAggregation;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  valueMultiplier?: number;
  color: string;
  icon?: string;
  comparisonColumn?: string;
  sparklineColumn?: string;
  dateColumn?: string;
  comparisonPeriod?: 'month' | 'quarter' | 'year';
}

export interface ChartSeriesConfig {
  id: string;
  column: string;
  label: string;
  color: string;
  aggregation: AggregationType;
}

export interface ChartConfig {
  id: string;
  title: string;
  type: ChartType;
  xColumn: string;
  series: ChartSeriesConfig[];
  colorTheme: string;
}

export type ThemeName = 'ocean' | 'sunset' | 'forest' | 'monochrome' | 'amber';

export interface DashboardConfig {
  title: string;
  subtitle: string;
  kpis: KpiCardConfig[];
  charts: ChartConfig[];
  theme: ThemeName;
}

export interface ImportedData {
  fileName: string;
  columns: DataColumn[];
  rows: Record<string, string | number | boolean | null>[];
  rowCount: number;
}

export interface ReportSchedule {
  id: string;
  name: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  recipient_email: string;
  day_of_week: number | null;
  day_of_month: number | null;
  time_of_day: string;
  template_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ScheduleRun {
  id: string;
  schedule_id: string;
  status: 'success' | 'failed' | 'pending';
  run_at: string;
  message: string | null;
  created_at: string;
}

export interface SavedTemplate {
  id: string;
  name: string;
  description: string | null;
  config: DashboardConfig;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export const THEME_PALETTES: Record<ThemeName, { name: string; colors: string[]; accent: string }> = {
  ocean: {
    name: 'Ocean',
    colors: ['#0ea5e9', '#06b6d4', '#3b82f6', '#6366f1', '#0284c7'],
    accent: '#0ea5e9',
  },
  sunset: {
    name: 'Sunset',
    colors: ['#f97316', '#ef4444', '#ec4899', '#f59e0b', '#dc2626'],
    accent: '#f97316',
  },
  forest: {
    name: 'Forest',
    colors: ['#10b981', '#22c55e', '#84cc16', '#14b8a6', '#059669'],
    accent: '#10b981',
  },
  monochrome: {
    name: 'Monochrome',
    colors: ['#334155', '#64748b', '#94a3b8', '#cbd5e1', '#475569'],
    accent: '#334155',
  },
  amber: {
    name: 'Amber',
    colors: ['#f59e0b', '#d97706', '#fbbf24', '#fcd34d', '#b45309'],
    accent: '#f59e0b',
  },
};

export const KPI_COLORS = [
  '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
];
