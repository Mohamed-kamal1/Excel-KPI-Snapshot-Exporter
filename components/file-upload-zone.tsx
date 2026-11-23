'use client';

import { useState, useRef, useCallback } from 'react';
import { UploadCloud, FileSpreadsheet, Loader2, X, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { parseFile, loadExcelWorkbook, parseWorkbookSheet, ExcelWorkbookSource } from '@/lib/file-parser';
import { DashboardConfig, ImportedData } from '@/lib/types';
import { buildRefreshPlan, RefreshPlan } from '@/lib/refresh-config';
import { RefreshMappingDialog } from '@/components/refresh-mapping-dialog';
import { toast } from 'sonner';

export type ImportMode = 'replace' | 'refresh';

interface FileUploadZoneProps {
  onDataImported: (data: ImportedData, mode: ImportMode, mappings?: Record<string, string>) => void;
  currentFileName?: string;
  currentData?: ImportedData;
  currentConfig?: DashboardConfig;
  isSampleData?: boolean;
}

const SHEET_KEY = 'snapshot-studio:last-sheet';
const sheetKeyForFile = (fileName: string) => `snapshot-studio:sheet:${fileName.toLowerCase()}`;

function readStoredSheet(fileName: string): string | null {
  try {
    return (
      window.localStorage.getItem(sheetKeyForFile(fileName)) ||
      window.localStorage.getItem(SHEET_KEY)
    );
  } catch {
    return null;
  }
}

function rememberSheet(fileName: string, sheetName: string) {
  try {
    window.localStorage.setItem(sheetKeyForFile(fileName), sheetName);
    window.localStorage.setItem(SHEET_KEY, sheetName);
  } catch {
    // Storage can be unavailable in private browsing; sheet selection still works.
  }
}

export function FileUploadZone({
  onDataImported,
  currentFileName,
  currentData,
  currentConfig,
  isSampleData = false,
}: FileUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [workbook, setWorkbook] = useState<ExcelWorkbookSource | null>(null);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [sheetDialogOpen, setSheetDialogOpen] = useState(false);
  const [pendingData, setPendingData] = useState<ImportedData | null>(null);
  const [modeDialogOpen, setModeDialogOpen] = useState(false);
  const [refreshData, setRefreshData] = useState<ImportedData | null>(null);
  const [refreshPlan, setRefreshPlan] = useState<RefreshPlan | null>(null);
  const [mappingOpen, setMappingOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const canRefresh = !!currentConfig && !!currentData && !isSampleData;

  const completeImport = useCallback(
    (data: ImportedData) => {
      if (!canRefresh) {
        onDataImported(data, 'replace');
        return;
      }
      setPendingData(data);
      setModeDialogOpen(true);
    },
    [canRefresh, onDataImported]
  );

  const handleFile = useCallback(
    async (file: File) => {
      setIsParsing(true);
      try {
        const extension = file.name.split('.').pop()?.toLowerCase();
        if (extension === 'xlsx' || extension === 'xls') {
          const source = await loadExcelWorkbook(file);
          const withData = source.sheets.filter((sheet) => sheet.rowCount > 0);
          const preferred = readStoredSheet(file.name);
          const defaultSheet =
            (preferred && withData.find((sheet) => sheet.name === preferred)?.name) ||
            withData[0]?.name ||
            source.sheets[0]?.name ||
            source.sheetNames[0];
          setWorkbook(source);
          setSelectedSheet(defaultSheet);
          setSheetDialogOpen(true);
        } else {
          completeImport(await parseFile(file));
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to parse file');
      } finally {
        setIsParsing(false);
      }
    },
    [completeImport]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const confirmSheet = () => {
    if (!workbook || !selectedSheet) return;
    try {
      const data = parseWorkbookSheet(workbook, selectedSheet);
      rememberSheet(workbook.fileName, selectedSheet);
      setWorkbook(null);
      setSheetDialogOpen(false);
      completeImport(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to read worksheet');
    }
  };

  const chooseMode = (mode: ImportMode) => {
    const data = pendingData;
    setPendingData(null);
    setModeDialogOpen(false);
    if (!data) return;

    if (mode === 'replace' || !currentConfig) {
      onDataImported(data, 'replace');
      return;
    }

    const plan = buildRefreshPlan(currentConfig, data);
    if (plan.unresolved.length === 0) {
      onDataImported(data, 'refresh', plan.autoMapped);
      return;
    }
    setRefreshData(data);
    setRefreshPlan(plan);
    setMappingOpen(true);
  };

  const confirmRefresh = (values: Record<string, string>) => {
    if (refreshData) onDataImported(refreshData, 'refresh', values);
    setMappingOpen(false);
    setRefreshPlan(null);
    setRefreshData(null);
  };

  return (
    <>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !isParsing && inputRef.current?.click()}
        className={cn(
          'group relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-all duration-300 cursor-pointer sm:p-8',
          isDragging
            ? 'border-primary bg-primary/5 sm:scale-[1.02]'
            : 'border-border hover:border-primary/50 hover:bg-muted/50',
          isParsing && 'pointer-events-none opacity-70'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv,.tsv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = '';
          }}
        />

        {isParsing ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-sm font-medium text-muted-foreground">Parsing your file...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 transition-transform group-hover:scale-110 sm:h-14 sm:w-14">
              <UploadCloud className="h-6 w-6 text-primary sm:h-7 sm:w-7" />
            </div>
            <div>
              <p className="text-sm font-semibold">
                <span className="sm:hidden">Tap to import data</span>
                <span className="hidden sm:inline">Drop your Excel or CSV file here</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                <span className="sm:hidden">Excel, CSV, or TSV · worksheets can be previewed</span>
                <span className="hidden sm:inline">
                  Supports .xlsx, .xls, .csv, and .tsv — Excel worksheets can be previewed before import
                </span>
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-1 h-10 min-w-[140px] sm:hidden"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
            >
              <UploadCloud className="h-4 w-4 mr-2" />
              Browse files
            </Button>
            {currentFileName && (
              <Badge variant="secondary" className="mt-1 max-w-full gap-1.5">
                <FileSpreadsheet className="h-3 w-3 shrink-0" />
                <span className="truncate">{currentFileName}</span>
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Worksheet picker */}
      <Dialog open={sheetDialogOpen} onOpenChange={setSheetDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5" />
              Choose a worksheet
            </DialogTitle>
            <DialogDescription>
              Select the sheet to import. The last used sheet name is remembered for files with the same name.
            </DialogDescription>
          </DialogHeader>

          {workbook && (
            <div className="grid gap-4 md:grid-cols-[220px_1fr]">
              <ScrollArea className="max-h-32 pr-1 md:max-h-[45vh] md:pr-2">
                <div className="space-y-1.5">
                  {workbook.sheets.map((sheet) => (
                    <button
                      key={sheet.name}
                      onClick={() => setSelectedSheet(sheet.name)}
                      disabled={sheet.rowCount === 0}
                      className={cn(
                        'flex min-h-[44px] w-full shrink-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                        selectedSheet === sheet.name
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:bg-muted/60',
                        sheet.rowCount === 0 && 'cursor-not-allowed opacity-50'
                      )}
                    >
                      <span className="truncate">{sheet.name}</span>
                      <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                        {sheet.rowCount} rows
                      </span>
                    </button>
                  ))}
                </div>
              </ScrollArea>

              <div className="min-w-0 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Preview · {selectedSheet}
                </p>
                {workbook.sheets.find((sheet) => sheet.name === selectedSheet)?.previewRows.length ? (
                  <div className="max-w-full overflow-x-auto rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {(workbook.sheets.find((sheet) => sheet.name === selectedSheet)?.columns || []).map(
                            (column) => (
                              <TableHead key={column} className="whitespace-nowrap">
                                {column}
                              </TableHead>
                            )
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(
                          workbook.sheets.find((sheet) => sheet.name === selectedSheet)?.previewRows || []
                        ).map((row, index) => (
                          <TableRow key={index}>
                            {Object.values(row).map((value, cellIndex) => (
                              <TableCell key={cellIndex} className="max-w-[180px] truncate">
                                {value === null ? <span className="text-muted-foreground">—</span> : String(value)}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="flex h-40 items-center justify-center rounded-lg border text-sm text-muted-foreground">
                    No preview rows in this worksheet
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" className="w-full sm:w-auto" onClick={() => setSheetDialogOpen(false)}>
              <X className="h-4 w-4 mr-1" />
              Cancel
            </Button>
            <Button className="w-full sm:w-auto" onClick={confirmSheet} disabled={!selectedSheet}>
              Import worksheet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Replace vs refresh */}
      <Dialog open={modeDialogOpen} onOpenChange={setModeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import data</DialogTitle>
            <DialogDescription>
              Choose how this file should affect the current dashboard.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              onClick={() => chooseMode('refresh')}
              className="min-h-[88px] rounded-lg border p-4 text-left transition-colors hover:border-primary hover:bg-primary/5 active:bg-primary/10"
            >
              <p className="text-sm font-semibold">Refresh current layout</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Keep KPI cards, charts, and styling. Columns with the same name are matched automatically.
              </p>
            </button>
            <button
              onClick={() => chooseMode('replace')}
              className="min-h-[88px] rounded-lg border p-4 text-left transition-colors hover:border-primary hover:bg-primary/5 active:bg-primary/10"
            >
              <p className="text-sm font-semibold">Build a new dashboard</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Generate fresh KPI labels, units, and charts from the new file.
              </p>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {refreshData && refreshPlan && (
        <RefreshMappingDialog
          open={mappingOpen}
          onOpenChange={setMappingOpen}
          data={refreshData}
          plan={refreshPlan}
          onConfirm={confirmRefresh}
        />
      )}
    </>
  );
}
