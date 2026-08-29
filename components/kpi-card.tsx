'use client';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Users,
  ShoppingCart,
  Target,
  Activity,
  Percent,
  BarChart3,
  Star,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  GripVertical,
  Copy,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { KpiCardConfig, ImportedData } from '@/lib/types';
import {
  aggregate,
  getNumericValues,
  formatCompact,
  buildSparklineData,
  computeTrend,
} from '@/lib/data-utils';

const iconMap: Record<string, LucideIcon> = {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Users,
  ShoppingCart,
  Target,
  Activity,
  Percent,
  BarChart3,
  Star,
  Zap,
};

interface KpiCardProps {
  config: KpiCardConfig;
  data: ImportedData;
  index: number;
  isDragging?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  onDuplicate?: () => void;
  onRemove?: () => void;
}

export function KpiCard({
  config,
  data,
  index,
  isDragging,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
  onDuplicate,
  onRemove,
}: KpiCardProps) {
  const values = getNumericValues(data, config.column);
  const value = aggregate(values, config.aggregation);
  const display = formatCompact(value, { prefix: config.prefix, suffix: config.suffix });

  const Icon = iconMap[config.icon || 'Activity'] || Activity;

  const trend = computeTrend(data, config.column, config.aggregation, config.comparisonColumn);
  const sparklineData = buildSparklineData(data, config.sparklineColumn || config.column, 'Month');

  const comparisonDisplay = config.comparisonColumn
    ? formatCompact(
        aggregate(getNumericValues(data, config.comparisonColumn), config.aggregation),
        { prefix: config.prefix, suffix: config.suffix }
      )
    : null;

  const trendColor =
    trend.direction === 'up'
      ? 'text-emerald-500'
      : trend.direction === 'down'
      ? 'text-rose-500'
      : 'text-muted-foreground';

  const TrendIcon =
    trend.direction === 'up' ? ArrowUpRight : trend.direction === 'down' ? ArrowDownRight : Minus;

  const trendBg =
    trend.direction === 'up'
      ? 'bg-emerald-500/10'
      : trend.direction === 'down'
      ? 'bg-rose-500/10'
      : 'bg-muted';

  return (
    <Card
      className={`relative overflow-hidden p-5 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 group animate-fade-in ${
        isDragging ? 'opacity-50 ring-2 ring-primary' : ''
      }`}
      style={{ animationDelay: `${index * 80}ms` }}
      draggable={!!onDragStart}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDrop={onDrop}
    >
      <div
        className="absolute top-0 left-0 right-0 h-1 transition-all duration-300 group-hover:h-1.5"
        style={{ backgroundColor: config.color }}
      />

      {/* Action buttons - visible on hover */}
      <div className="absolute top-2 right-2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        {onDragStart && (
          <div className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground p-1">
            <GripVertical className="h-3.5 w-3.5" />
          </div>
        )}
        {onDuplicate && (
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate();
            }}
            title="Duplicate"
          >
            <Copy className="h-3 w-3" />
          </Button>
        )}
        {onRemove && (
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            title="Remove"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        )}
      </div>

      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {config.title}
          </p>
          <p className="text-2xl font-bold tabular-nums tracking-tight">{display}</p>
        </div>
        <div
          className="flex h-10 w-10 items-center justify-center rounded-lg transition-transform group-hover:scale-110"
          style={{ backgroundColor: `${config.color}15`, color: config.color }}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {/* Sparkline */}
      {sparklineData.length > 1 && (
        <div className="mt-3 -mx-1">
          <Sparkline data={sparklineData} color={config.color} />
        </div>
      )}

      {/* Trend indicator and comparison */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium ${trendColor} ${trendBg}`}
          >
            <TrendIcon className="h-3 w-3" />
            {Math.abs(trend.percentage).toFixed(1)}%
          </span>
          <span className="text-xs text-muted-foreground">
            {config.comparisonColumn ? 'vs prev' : 'period'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: `${config.color}10`, color: config.color }}>
            {config.aggregation}
          </span>
          <span className="text-xs text-muted-foreground">{config.column}</span>
        </div>
      </div>

      {/* Comparison value */}
      {comparisonDisplay && (
        <div className="mt-2 flex items-center gap-1.5 border-t pt-2">
          <span className="text-xs text-muted-foreground">vs {config.comparisonColumn}:</span>
          <span className="text-xs font-semibold tabular-nums">{comparisonDisplay}</span>
        </div>
      )}
    </Card>
  );
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const width = 100;
  const height = 28;
  const padding = 2;

  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((v, i) => {
    const x = padding + (i / (data.length - 1)) * (width - padding * 2);
    const y = height - padding - ((v - min) / range) * (height - padding * 2);
    return { x, y };
  });

  const pathD = points
    .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
    .join(' ');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  const gradientId = `spark-grad-${color.replace('#', '')}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-7"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradientId})`} />
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={points[points.length - 1].x}
        cy={points[points.length - 1].y}
        r={2}
        fill={color}
      />
    </svg>
  );
}
