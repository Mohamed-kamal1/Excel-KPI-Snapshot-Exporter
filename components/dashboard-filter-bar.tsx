'use client';

import { useMemo, useState } from 'react';
import { Filter, X, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ImportedData, DataColumn } from '@/lib/types';
import { getUniqueValues, getNumericRange } from '@/lib/data-utils';

export interface ColumnFilterState {
  columnFilters: Record<string, string[]>;
  rangeFilters: Record<string, { min: number | null; max: number | null }>;
}

interface DashboardFilterBarProps {
  data: ImportedData;
  filters: ColumnFilterState;
  onFiltersChange: (filters: ColumnFilterState) => void;
}

export function DashboardFilterBar({ data, filters, onFiltersChange }: DashboardFilterBarProps) {
  const [expanded, setExpanded] = useState(false);

  const stringColumns = useMemo(
    () => data.columns.filter((c) => c.type === 'string' || c.type === 'date'),
    [data.columns]
  );
  const numericColumns = useMemo(
    () => data.columns.filter((c) => c.type === 'number'),
    [data.columns]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    for (const vals of Object.values(filters.columnFilters)) {
      count += vals.length;
    }
    for (const range of Object.values(filters.rangeFilters)) {
      if (range.min !== null || range.max !== null) count++;
    }
    return count;
  }, [filters]);

  const toggleColumnValue = (column: string, value: string) => {
    const current = filters.columnFilters[column] || [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onFiltersChange({
      ...filters,
      columnFilters: { ...filters.columnFilters, [column]: next },
    });
  };

  const updateRangeFilter = (column: string, min: number | null, max: number | null) => {
    onFiltersChange({
      ...filters,
      rangeFilters: { ...filters.rangeFilters, [column]: { min, max } },
    });
  };

  const clearAll = () => {
    onFiltersChange({ columnFilters: {}, rangeFilters: {} });
  };

  return (
    <div className="rounded-xl border bg-card/50 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 p-3">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Dashboard Filters</span>
          {activeFilterCount > 0 && (
            <Badge variant="default" className="text-[10px] h-5">
              {activeFilterCount} active
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearAll} className="h-9 text-xs sm:h-7">
              <RotateCcw className="h-3 w-3 mr-1" />
              Clear all
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            className="h-9 text-xs sm:h-7"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 mr-1" />
            <span className="hidden sm:inline">{expanded ? 'Hide filters' : 'Show filters'}</span>
            <span className="sm:hidden">{expanded ? 'Hide' : 'Filters'}</span>
          </Button>
        </div>
      </div>

      {expanded && (
        <>
          <Separator />
          <div className="space-y-3 p-3 sm:p-4">
            {/* Column value filters */}
            {stringColumns.length > 0 && (
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Category Filters
                </Label>
                <div className="flex flex-wrap gap-2">
                  {stringColumns.map((col) => (
                    <ColumnFilterPopover
                      key={col.name}
                      column={col}
                      data={data}
                      selected={filters.columnFilters[col.name] || []}
                      onToggle={(val) => toggleColumnValue(col.name, val)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Numeric range filters */}
            {numericColumns.length > 0 && (
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Range Filters
                </Label>
                <div className="flex flex-wrap gap-2">
                  {numericColumns.map((col) => (
                    <RangeFilterPopover
                      key={col.name}
                      column={col}
                      data={data}
                      current={filters.rangeFilters[col.name] || { min: null, max: null }}
                      onChange={(min, max) => updateRangeFilter(col.name, min, max)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ColumnFilterPopover({
  column,
  data,
  selected,
  onToggle,
}: {
  column: DataColumn;
  data: ImportedData;
  selected: string[];
  onToggle: (value: string) => void;
}) {
  const values = useMemo(() => getUniqueValues(data, column.name), [data, column.name]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={selected.length > 0 ? 'default' : 'outline'}
          size="sm"
          className="h-9 gap-1.5 text-xs sm:h-8"
        >
          {column.name}
          {selected.length > 0 && (
            <Badge variant="secondary" className="text-[10px] h-4 px-1">
              {selected.length}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(18rem,calc(100vw-2rem))] sm:w-56" align="start" collisionPadding={12}>
        <div className="space-y-1">
          <p className="text-xs font-semibold mb-2">Filter by {column.name}</p>
          <ScrollArea className="h-48">
            <div className="space-y-1">
              {values.map((val) => (
                <label
                  key={val}
                  className="flex items-center gap-2 px-1 py-1 rounded hover:bg-muted/50 cursor-pointer text-xs"
                >
                  <Checkbox
                    checked={selected.includes(val)}
                    onCheckedChange={() => onToggle(val)}
                  />
                  <span className="truncate">{val}</span>
                </label>
              ))}
            </div>
          </ScrollArea>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function RangeFilterPopover({
  column,
  data,
  current,
  onChange,
}: {
  column: DataColumn;
  data: ImportedData;
  current: { min: number | null; max: number | null };
  onChange: (min: number | null, max: number | null) => void;
}) {
  const range = useMemo(() => getNumericRange(data, column.name), [data, column.name]);
  const isActive = current.min !== null || current.max !== null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={isActive ? 'default' : 'outline'}
          size="sm"
          className="h-9 gap-1.5 text-xs sm:h-8"
        >
          {column.name}
          {isActive && <span className="text-[10px]">filtered</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(20rem,calc(100vw-2rem))] sm:w-64" align="start" collisionPadding={12}>
        <div className="space-y-3">
          <p className="text-xs font-semibold">Filter {column.name}</p>
          <p className="text-[10px] text-muted-foreground">
            Range: {range.min.toLocaleString()} – {range.max.toLocaleString()}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Min</Label>
              <Input
                type="number"
                placeholder={String(range.min)}
                value={current.min ?? ''}
                onChange={(e) =>
                  onChange(e.target.value === '' ? null : Number(e.target.value), current.max)
                }
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Max</Label>
              <Input
                type="number"
                placeholder={String(range.max)}
                value={current.max ?? ''}
                onChange={(e) =>
                  onChange(current.min, e.target.value === '' ? null : Number(e.target.value))
                }
                className="h-8 text-xs"
              />
            </div>
          </div>
          {isActive && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full h-7 text-xs"
              onClick={() => onChange(null, null)}
            >
              <X className="h-3 w-3 mr-1" />
              Clear filter
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
