'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Plus, Trash2 } from 'lucide-react';
import {
  KpiCardConfig,
  ChartConfig,
  ChartSeriesConfig,
  ImportedData,
  KpiAggregation,
  AggregationType,
  ChartType,
  ThemeName,
  THEME_PALETTES,
  KPI_COLORS,
} from '@/lib/types';
import { toast } from 'sonner';

interface CustomizationStudioProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: ImportedData;
  kpis: KpiCardConfig[];
  charts: ChartConfig[];
  dashboardTitle: string;
  dashboardSubtitle: string;
  theme: ThemeName;
  onKpisChange: (kpis: KpiCardConfig[]) => void;
  onChartsChange: (charts: ChartConfig[]) => void;
  onDashboardMetaChange: (title: string, subtitle: string) => void;
  onThemeChange: (theme: ThemeName) => void;
}

const numericColumns = (data: ImportedData) =>
  data.columns.filter((c) => c.type === 'number').map((c) => c.name);
const allColumns = (data: ImportedData) => data.columns.map((c) => c.name);

const KPI_ICONS = ['DollarSign', 'TrendingUp', 'TrendingDown', 'Users', 'ShoppingCart', 'Target', 'Activity', 'Percent', 'BarChart3', 'Star', 'Zap'];
const KPI_AGGREGATIONS: KpiAggregation[] = ['sum', 'avg', 'min', 'max', 'count', 'distinct'];
const CHART_AGGREGATIONS: AggregationType[] = ['sum', 'avg', 'min', 'max', 'count', 'first', 'last'];
const CHART_TYPES: ChartType[] = ['line', 'bar', 'pie', 'area'];

export function CustomizationStudio({
  open,
  onOpenChange,
  data,
  kpis,
  charts,
  dashboardTitle,
  dashboardSubtitle,
  theme,
  onKpisChange,
  onChartsChange,
  onDashboardMetaChange,
  onThemeChange,
}: CustomizationStudioProps) {
  const [activeTab, setActiveTab] = useState('general');

  const numCols = numericColumns(data);
  const cols = allColumns(data);
  const dateColumns = data.columns
    .filter((column) => column.type === 'date' || /date|month|week|quarter|period|day|time/i.test(column.name))
    .map((column) => column.name);

  const addKpi = () => {
    const newKpi: KpiCardConfig = {
      id: `kpi-${Date.now()}`,
      title: 'New Metric',
      column: numCols[0] || '',
      aggregation: 'sum',
      color: KPI_COLORS[kpis.length % KPI_COLORS.length],
      icon: 'Activity',
    };
    onKpisChange([...kpis, newKpi]);
  };

  const updateKpi = (id: string, updates: Partial<KpiCardConfig>) => {
    onKpisChange(kpis.map((k) => (k.id === id ? { ...k, ...updates } : k)));
  };

  const removeKpi = (id: string) => {
    onKpisChange(kpis.filter((k) => k.id !== id));
  };

  const addChart = () => {
    const newChart: ChartConfig = {
      id: `chart-${Date.now()}`,
      title: 'New Chart',
      type: 'bar',
      xColumn: cols[0] || '',
      series: [
        {
          id: `s-${Date.now()}`,
          column: numCols[0] || '',
          label: numCols[0] || 'Value',
          color: THEME_PALETTES[theme].colors[0],
          aggregation: 'sum',
        },
      ],
      colorTheme: theme,
    };
    onChartsChange([...charts, newChart]);
  };

  const updateChart = (id: string, updates: Partial<ChartConfig>) => {
    onChartsChange(charts.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  };

  const removeChart = (id: string) => {
    onChartsChange(charts.filter((c) => c.id !== id));
  };

  const addSeries = (chartId: string) => {
    onChartsChange(
      charts.map((c) => {
        if (c.id !== chartId) return c;
        const newSeries: ChartSeriesConfig = {
          id: `s-${Date.now()}`,
          column: numCols[0] || '',
          label: `Series ${c.series.length + 1}`,
          color: THEME_PALETTES[c.colorTheme as ThemeName]?.colors[c.series.length % 5] || '#0ea5e9',
          aggregation: 'sum',
        };
        return { ...c, series: [...c.series, newSeries] };
      })
    );
  };

  const updateSeries = (chartId: string, seriesId: string, updates: Partial<ChartSeriesConfig>) => {
    onChartsChange(
      charts.map((c) =>
        c.id === chartId
          ? {
              ...c,
              series: c.series.map((s) => (s.id === seriesId ? { ...s, ...updates } : s)),
            }
          : c
      )
    );
  };

  const removeSeries = (chartId: string, seriesId: string) => {
    onChartsChange(
      charts.map((c) =>
        c.id === chartId
          ? { ...c, series: c.series.filter((s) => s.id !== seriesId) }
          : c
      )
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Customization Studio</DialogTitle>
          <DialogDescription>
            Configure your KPI cards, charts, and dashboard appearance.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid h-11 w-full grid-cols-3">
            <TabsTrigger value="general" className="h-9 px-2 sm:h-8">General</TabsTrigger>
            <TabsTrigger value="kpis" className="h-9 px-2 sm:h-8">KPI Cards</TabsTrigger>
            <TabsTrigger value="charts" className="h-9 px-2 sm:h-8">Charts</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Dashboard Title</Label>
              <Input
                value={dashboardTitle}
                onChange={(e) => onDashboardMetaChange(e.target.value, dashboardSubtitle)}
              />
            </div>
            <div className="space-y-2">
              <Label>Dashboard Subtitle</Label>
              <Input
                value={dashboardSubtitle}
                onChange={(e) => onDashboardMetaChange(dashboardTitle, e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Color Theme</Label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(THEME_PALETTES) as ThemeName[]).map((name) => (
                  <button
                    key={name}
                    onClick={() => onThemeChange(name)}
                    className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-2 transition-all ${
                      theme === name
                        ? 'border-primary ring-2 ring-primary/20'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex gap-1">
                      {THEME_PALETTES[name].colors.slice(0, 3).map((c, i) => (
                        <div
                          key={i}
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-medium">{THEME_PALETTES[name].name}</span>
                  </button>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="kpis" className="space-y-3 mt-4">
            {kpis.map((kpi) => (
              <div key={kpi.id} className="rounded-lg border p-4 space-y-3 bg-muted/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">KPI card</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 sm:h-7 sm:w-7"
                    aria-label="Remove KPI card"
                    onClick={() => removeKpi(kpi.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Title</Label>
                    <Input
                      value={kpi.title}
                      onChange={(e) => updateKpi(kpi.id, { title: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Column</Label>
                    <Select
                      value={kpi.column}
                      onValueChange={(v) => updateKpi(kpi.id, { column: v })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {numCols.map((c) => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Aggregation</Label>
                    <Select
                      value={kpi.aggregation}
                      onValueChange={(v) => updateKpi(kpi.id, { aggregation: v as KpiAggregation })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {KPI_AGGREGATIONS.map((a) => (
                          <SelectItem key={a} value={a}>{a}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Icon</Label>
                    <Select
                      value={kpi.icon}
                      onValueChange={(v) => updateKpi(kpi.id, { icon: v })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {KPI_ICONS.map((ic) => (
                          <SelectItem key={ic} value={ic}>{ic}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Prefix</Label>
                    <Input
                      value={kpi.prefix || ''}
                      onChange={(e) => updateKpi(kpi.id, { prefix: e.target.value })}
                      placeholder="$"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Suffix</Label>
                    <Input
                      value={kpi.suffix || ''}
                      onChange={(e) => updateKpi(kpi.id, { suffix: e.target.value })}
                      placeholder="%"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Decimals</Label>
                    <Input
                      type="number"
                      min={0}
                      max={4}
                      value={kpi.decimals ?? 0}
                      onChange={(e) =>
                        updateKpi(kpi.id, {
                          decimals: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Value multiplier</Label>
                    <Input
                      type="number"
                      step="any"
                      value={kpi.valueMultiplier ?? 1}
                      onChange={(e) =>
                        updateKpi(kpi.id, {
                          valueMultiplier: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                      placeholder="1"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Comparison</Label>
                    <Select
                      value={
                        kpi.dateColumn && kpi.comparisonPeriod
                          ? 'period'
                          : kpi.comparisonColumn
                          ? 'column'
                          : 'auto'
                      }
                      onValueChange={(value) => {
                        if (value === 'period') {
                          updateKpi(kpi.id, {
                            dateColumn: kpi.dateColumn || dateColumns[0] || undefined,
                            comparisonPeriod: kpi.comparisonPeriod || 'month',
                            comparisonColumn: undefined,
                          });
                        } else if (value === 'column') {
                          updateKpi(kpi.id, {
                            dateColumn: undefined,
                            comparisonPeriod: undefined,
                            comparisonColumn: kpi.comparisonColumn || numCols[0],
                          });
                        } else {
                          updateKpi(kpi.id, {
                            dateColumn: undefined,
                            comparisonPeriod: undefined,
                            comparisonColumn: undefined,
                          });
                        }
                      }}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">First vs last</SelectItem>
                        <SelectItem value="column">Comparison column</SelectItem>
                        <SelectItem value="period" disabled={dateColumns.length === 0}>
                          Previous period
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Sparkline Column</Label>
                    <Select
                      value={kpi.sparklineColumn || '__none__'}
                      onValueChange={(v) => updateKpi(kpi.id, { sparklineColumn: v === '__none__' ? undefined : v })}
                    >
                      <SelectTrigger><SelectValue placeholder="Auto" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Use main column</SelectItem>
                        {numCols.map((c) => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {kpi.comparisonColumn && (
                    <div className="space-y-1.5">
                      <Label className="text-xs">Comparison Column</Label>
                      <Select
                        value={kpi.comparisonColumn}
                        onValueChange={(v) => updateKpi(kpi.id, { comparisonColumn: v })}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {numCols.map((c) => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  {kpi.dateColumn && kpi.comparisonPeriod && (
                    <>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Date Column</Label>
                        <Select
                          value={kpi.dateColumn}
                          onValueChange={(v) => updateKpi(kpi.id, { dateColumn: v })}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {dateColumns.map((c) => (
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Period</Label>
                        <Select
                          value={kpi.comparisonPeriod}
                          onValueChange={(v) =>
                            updateKpi(kpi.id, { comparisonPeriod: v as 'month' | 'quarter' | 'year' })
                          }
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="month">Month</SelectItem>
                            <SelectItem value="quarter">Quarter</SelectItem>
                            <SelectItem value="year">Year</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Color</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {KPI_COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => updateKpi(kpi.id, { color: c })}
                        className="h-7 w-7 rounded-full border-2 transition-all"
                        style={{
                          backgroundColor: c,
                          borderColor: kpi.color === c ? 'hsl(var(--foreground))' : 'transparent',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ))}
            <Button variant="outline" onClick={addKpi} className="h-10 w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add KPI Card
            </Button>
          </TabsContent>

          <TabsContent value="charts" className="space-y-3 mt-4">
            {charts.map((chart) => (
              <div key={chart.id} className="rounded-lg border p-4 space-y-3 bg-muted/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">Chart</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 sm:h-7 sm:w-7"
                    aria-label="Remove chart"
                    onClick={() => removeChart(chart.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Chart Title</Label>
                    <Input
                      value={chart.title}
                      onChange={(e) => updateChart(chart.id, { title: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Chart Type</Label>
                    <Select
                      value={chart.type}
                      onValueChange={(v) => updateChart(chart.id, { type: v as ChartType })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CHART_TYPES.map((t) => (
                          <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">X-Axis Column</Label>
                    <Select
                      value={chart.xColumn}
                      onValueChange={(v) => updateChart(chart.id, { xColumn: v })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {cols.map((c) => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Color Theme</Label>
                    <Select
                      value={chart.colorTheme}
                      onValueChange={(v) => updateChart(chart.id, { colorTheme: v })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(Object.keys(THEME_PALETTES) as ThemeName[]).map((t) => (
                          <SelectItem key={t} value={t}>{THEME_PALETTES[t].name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Data Series</Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9 sm:h-7"
                      onClick={() => addSeries(chart.id)}
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Add Series
                    </Button>
                  </div>
                  {chart.series.map((s) => (
                    <div key={s.id} className="grid grid-cols-2 items-end gap-2 rounded-md border bg-background p-2 sm:flex">
                      <div className="flex-1 space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Column</Label>
                        <Select
                          value={s.column}
                          onValueChange={(v) => updateSeries(chart.id, s.id, { column: v })}
                        >
                          <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {numCols.map((c) => (
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex-1 space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Label</Label>
                        <Input
                          className="h-8"
                          value={s.label}
                          onChange={(e) => updateSeries(chart.id, s.id, { label: e.target.value })}
                        />
                      </div>
                      <div className="flex-1 space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Aggregation</Label>
                        <Select
                          value={s.aggregation}
                          onValueChange={(v) => updateSeries(chart.id, s.id, { aggregation: v as AggregationType })}
                        >
                          <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {CHART_AGGREGATIONS.map((a) => (
                              <SelectItem key={a} value={a}>{a}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-2 space-y-1 sm:col-span-1 sm:shrink-0">
                        <Label className="text-[10px] text-muted-foreground">Color</Label>
                        <div className="flex items-center justify-between gap-1">
                          <input
                            type="color"
                            value={s.color}
                            onChange={(e) => updateSeries(chart.id, s.id, { color: e.target.value })}
                            className="h-9 w-9 cursor-pointer rounded border sm:h-8 sm:w-8"
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 sm:h-7 sm:w-7"
                            aria-label="Remove series"
                            onClick={() => removeSeries(chart.id, s.id)}
                            disabled={chart.series.length <= 1}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <Button variant="outline" onClick={addChart} className="h-10 w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add Chart
            </Button>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button className="h-10 w-full sm:h-9 sm:w-auto" onClick={() => onOpenChange(false)}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
