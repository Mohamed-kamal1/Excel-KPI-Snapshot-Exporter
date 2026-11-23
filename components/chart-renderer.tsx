'use client';

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  LineChart as LineIcon,
  BarChart3,
  PieChart as PieIcon,
  AreaChart as AreaIcon,
  GripVertical,
  Copy,
  Trash2,
} from 'lucide-react';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { ChartConfig as ChartConfigType, ImportedData, ChartType, THEME_PALETTES } from '@/lib/types';
import { buildChartData, formatCompact } from '@/lib/data-utils';
import { useIsMobile } from '@/hooks/use-is-mobile';

interface ChartRendererProps {
  config: ChartConfigType;
  data: ImportedData;
  isDragging?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  onTypeChange?: (type: ChartType) => void;
  onDuplicate?: () => void;
  onRemove?: () => void;
}

const chartTypeIcons: Record<ChartType, React.ElementType> = {
  line: LineIcon,
  bar: BarChart3,
  pie: PieIcon,
  area: AreaIcon,
};

export function ChartRenderer({
  config,
  data,
  isDragging,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
  onTypeChange,
  onDuplicate,
  onRemove,
}: ChartRendererProps) {
  const chartData = buildChartData(data, config.xColumn, config.series);
  const palette = THEME_PALETTES[config.colorTheme as keyof typeof THEME_PALETTES] || THEME_PALETTES.ocean;
  const isMobile = useIsMobile();
  const chartHeight = isMobile ? 240 : 280;
  const tickFormatter = (value: string) =>
    isMobile && value.length > 8 ? `${value.slice(0, 7)}…` : value;

  const renderChart = () => {
    switch (config.type) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: isMobile ? 10 : 12 }}
                tickFormatter={tickFormatter}
                interval={isMobile ? 1 : 0}
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis
                width={isMobile ? 40 : 48}
                tick={{ fontSize: isMobile ? 10 : 11 }}
                tickFormatter={(v) => formatCompact(Number(v))}
                stroke="hsl(var(--muted-foreground))"
              />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                formatter={(v: number) => v.toLocaleString()}
              />
              <Legend
                iconSize={isMobile ? 8 : 14}
                wrapperStyle={{ fontSize: isMobile ? '10px' : '12px' }}
              />
              {config.series.map((s, i) => (
                <Line key={s.id} type="monotone" dataKey={s.label} stroke={s.color || palette.colors[i % palette.colors.length]} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        );

      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: isMobile ? 10 : 12 }}
                tickFormatter={tickFormatter}
                interval={isMobile ? 1 : 0}
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis
                width={isMobile ? 40 : 48}
                tick={{ fontSize: isMobile ? 10 : 11 }}
                tickFormatter={(v) => formatCompact(Number(v))}
                stroke="hsl(var(--muted-foreground))"
              />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                formatter={(v: number) => v.toLocaleString()}
                cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }}
              />
              <Legend
                iconSize={isMobile ? 8 : 14}
                wrapperStyle={{ fontSize: isMobile ? '10px' : '12px' }}
              />
              {config.series.map((s, i) => (
                <Bar key={s.id} dataKey={s.label} fill={s.color || palette.colors[i % palette.colors.length]} radius={[6, 6, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        );

      case 'pie': {
        const pieColors = palette.colors;
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey={config.series[0]?.label || 'value'}
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={isMobile ? 68 : 95}
                innerRadius={isMobile ? 34 : 50}
                paddingAngle={2}
                label={isMobile ? false : (entry: { name?: string }) => entry.name}
                labelLine={{ stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1 }}
              >
                {chartData.map((_, i) => (
                  <Cell key={i} fill={pieColors[i % pieColors.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                formatter={(v: number) => v.toLocaleString()}
              />
              <Legend
                iconSize={isMobile ? 8 : 14}
                wrapperStyle={{ fontSize: isMobile ? '10px' : '12px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        );
      }

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                {config.series.map((s, i) => {
                  const color = s.color || palette.colors[i % palette.colors.length];
                  return (
                    <linearGradient key={s.id} id={`grad-${config.id}-${s.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity={0.4} />
                      <stop offset="100%" stopColor={color} stopOpacity={0.05} />
                    </linearGradient>
                  );
                })}
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: isMobile ? 10 : 12 }}
                tickFormatter={tickFormatter}
                interval={isMobile ? 1 : 0}
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis
                width={isMobile ? 40 : 48}
                tick={{ fontSize: isMobile ? 10 : 11 }}
                tickFormatter={(v) => formatCompact(Number(v))}
                stroke="hsl(var(--muted-foreground))"
              />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                formatter={(v: number) => v.toLocaleString()}
              />
              <Legend
                iconSize={isMobile ? 8 : 14}
                wrapperStyle={{ fontSize: isMobile ? '10px' : '12px' }}
              />
              {config.series.map((s, i) => (
                <Area key={s.id} type="monotone" dataKey={s.label} stroke={s.color || palette.colors[i % palette.colors.length]} strokeWidth={2.5} fill={`url(#grad-${config.id}-${s.id})`} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        );

      default:
        return null;
    }
  };

  return (
    <Card
      className={`group flex flex-col p-4 transition-all duration-300 hover:shadow-md sm:p-5 ${
        isDragging ? 'opacity-50 ring-2 ring-primary' : ''
      }`}
      draggable={!!onDragStart}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDrop={onDrop}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 sm:mb-4 sm:flex-nowrap">
        <div className="flex min-w-0 items-center gap-2">
          {onDragStart && (
            <div className="hidden cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing sm:block">
              <GripVertical className="h-4 w-4" />
            </div>
          )}
          <h3 className="truncate text-sm font-semibold">{config.title}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Chart type: native select on phones, icon switcher on larger screens */}
          {onTypeChange && (
            <>
              <Select
                value={config.type}
                onValueChange={(value) => onTypeChange?.(value as ChartType)}
              >
                <SelectTrigger className="h-9 w-[104px] sm:hidden" aria-label="Chart type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(['line', 'bar', 'pie', 'area'] as ChartType[]).map((t) => (
                    <SelectItem key={t} value={t} className="capitalize">
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="hidden items-center gap-0.5 rounded-lg border p-0.5 sm:flex">
                {(['line', 'bar', 'pie', 'area'] as ChartType[]).map((t) => {
                  const Icon = chartTypeIcons[t];
                  return (
                    <button
                      key={t}
                      onClick={() => onTypeChange(t)}
                      className={`flex h-7 w-7 items-center justify-center rounded transition-all ${
                        config.type === t
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                      title={t}
                      aria-label={`Change chart type to ${t}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <span
            className="hidden rounded-full px-2 py-0.5 text-xs font-medium capitalize sm:inline"
            style={{ backgroundColor: `${palette.accent}15`, color: palette.accent }}
          >
            {config.type}
          </span>
          {onDuplicate && (
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 sm:h-7 sm:w-7"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate();
              }}
              title="Duplicate"
              aria-label="Duplicate chart"
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
          )}
          {onRemove && (
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 hover:text-destructive sm:h-7 sm:w-7"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              title="Remove"
              aria-label="Remove chart"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
      {renderChart()}
    </Card>
  );
}
