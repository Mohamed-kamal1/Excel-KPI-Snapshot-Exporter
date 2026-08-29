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

  const renderChart = () => {
    switch (config.type) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatCompact(Number(v))} stroke="hsl(var(--muted-foreground))" />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                formatter={(v: number) => v.toLocaleString()}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {config.series.map((s, i) => (
                <Line key={s.id} type="monotone" dataKey={s.label} stroke={s.color || palette.colors[i % palette.colors.length]} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        );

      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatCompact(Number(v))} stroke="hsl(var(--muted-foreground))" />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                formatter={(v: number) => v.toLocaleString()}
                cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {config.series.map((s, i) => (
                <Bar key={s.id} dataKey={s.label} fill={s.color || palette.colors[i % palette.colors.length]} radius={[6, 6, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        );

      case 'pie': {
        const pieColors = palette.colors;
        return (
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey={config.series[0]?.label || 'value'}
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={95}
                innerRadius={50}
                paddingAngle={2}
                label={(entry: { name?: string }) => entry.name}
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
              <Legend wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        );
      }

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={280}>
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
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatCompact(Number(v))} stroke="hsl(var(--muted-foreground))" />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                formatter={(v: number) => v.toLocaleString()}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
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
      className={`flex flex-col p-5 transition-all duration-300 hover:shadow-md group ${
        isDragging ? 'opacity-50 ring-2 ring-primary' : ''
      }`}
      draggable={!!onDragStart}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDrop={onDrop}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {onDragStart && (
            <div className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground">
              <GripVertical className="h-4 w-4" />
            </div>
          )}
          <h3 className="text-sm font-semibold">{config.title}</h3>
        </div>
        <div className="flex items-center gap-1.5">
          {/* Quick chart-type switcher */}
          {onTypeChange && (
            <div className="flex items-center gap-0.5 rounded-lg border p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              {(['line', 'bar', 'pie', 'area'] as ChartType[]).map((t) => {
                const Icon = chartTypeIcons[t];
                return (
                  <button
                    key={t}
                    onClick={() => onTypeChange(t)}
                    className={`flex h-6 w-6 items-center justify-center rounded transition-all ${
                      config.type === t
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                    title={t}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          )}
          <span
            className="text-xs font-medium px-2 py-0.5 rounded-full capitalize"
            style={{ backgroundColor: `${palette.accent}15`, color: palette.accent }}
          >
            {config.type}
          </span>
          {onDuplicate && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate();
              }}
              title="Duplicate"
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
          )}
          {onRemove && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              title="Remove"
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
