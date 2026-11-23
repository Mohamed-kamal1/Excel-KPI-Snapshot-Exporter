'use client';

import { useState, useMemo } from 'react';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChevronLeft, ChevronRight, Hash, Type, Calendar, ToggleLeft, Search, X } from 'lucide-react';
import { ImportedData, ColumnType } from '@/lib/types';

const typeIcons: Record<ColumnType, React.ElementType> = {
  number: Hash,
  string: Type,
  date: Calendar,
  boolean: ToggleLeft,
};

const typeColors: Record<ColumnType, string> = {
  number: 'text-sky-500',
  string: 'text-emerald-500',
  date: 'text-amber-500',
  boolean: 'text-violet-500',
};

interface DataPreviewGridProps {
  data: ImportedData;
}

export function DataPreviewGrid({ data }: DataPreviewGridProps) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const pageSize = 10;

  const filteredRows = useMemo(() => {
    if (!search.trim()) return data.rows;
    const lower = search.toLowerCase();
    return data.rows.filter((row) =>
      Object.values(row).some(
        (v) => v !== null && v !== undefined && String(v).toLowerCase().includes(lower)
      )
    );
  }, [data.rows, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, totalPages - 1);
  const start = currentPage * pageSize;
  const visibleRows = filteredRows.slice(start, start + pageSize);

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap gap-1.5 p-3 border-b items-center">
        {data.columns.map((col) => {
          const Icon = typeIcons[col.type];
          return (
            <Badge key={col.name} variant="outline" className="gap-1.5 font-normal">
              <Icon className={`h-3 w-3 ${typeColors[col.type]}`} />
              {col.name}
            </Badge>
          );
        })}
      </div>
      <div className="flex flex-col gap-2 border-b p-3 sm:flex-row sm:items-center">
        <div className="relative w-full flex-1 sm:max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search across all columns..."
            className="h-10 pl-8 text-xs sm:h-8"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">
          {filteredRows.length.toLocaleString()} {filteredRows.length === 1 ? 'match' : 'matches'}
        </span>
      </div>
      <p className="border-b px-3 py-1.5 text-[11px] text-muted-foreground sm:hidden">
        Swipe the table sideways to see more columns
      </p>
      <ScrollArea className="flex-1">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="w-12 text-muted-foreground">#</TableHead>
              {data.columns.map((col) => (
                <TableHead key={col.name} className="font-semibold whitespace-nowrap">
                  {col.name}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={data.columns.length + 1} className="text-center text-sm text-muted-foreground py-12">
                  No rows match your search.
                </TableCell>
              </TableRow>
            ) : (
              visibleRows.map((row, i) => (
                <TableRow key={start + i} className="hover:bg-muted/30">
                  <TableCell className="text-muted-foreground text-xs font-mono">
                    {start + i + 1}
                  </TableCell>
                  {data.columns.map((col) => {
                    const val = row[col.name];
                    const display =
                      val === null || val === undefined || val === ''
                        ? '—'
                        : typeof val === 'number'
                        ? val.toLocaleString()
                        : String(val);
                    return (
                      <TableCell key={col.name} className="whitespace-nowrap text-sm">
                        {display}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </ScrollArea>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t p-3">
        <p className="text-xs text-muted-foreground">
          Showing {filteredRows.length > 0 ? start + 1 : 0}–{Math.min(start + pageSize, filteredRows.length)} of{' '}
          {filteredRows.length.toLocaleString()} rows
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-10 w-10 sm:h-8 sm:w-8"
            disabled={currentPage === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs text-muted-foreground">
            {currentPage + 1} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-10 w-10 sm:h-8 sm:w-8"
            disabled={currentPage >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
