'use client';

import { useState, useRef, useCallback } from 'react';
import { UploadCloud, FileSpreadsheet, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { parseFile } from '@/lib/file-parser';
import { ImportedData } from '@/lib/types';
import { toast } from 'sonner';

interface FileUploadZoneProps {
  onDataImported: (data: ImportedData) => void;
  currentFileName?: string;
}

export function FileUploadZone({ onDataImported, currentFileName }: FileUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setIsParsing(true);
      try {
        const data = await parseFile(file);
        onDataImported(data);
        toast.success(`Imported ${data.rowCount} rows from ${file.name}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to parse file');
      } finally {
        setIsParsing(false);
      }
    },
    [onDataImported]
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

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => !isParsing && inputRef.current?.click()}
      className={cn(
        'group relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-all duration-300 cursor-pointer',
        isDragging
          ? 'border-primary bg-primary/5 scale-[1.02]'
          : 'border-border hover:border-primary/50 hover:bg-muted/50',
        isParsing && 'pointer-events-none opacity-70'
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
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
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 transition-transform group-hover:scale-110">
            <UploadCloud className="h-7 w-7 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold">
              Drop your Excel or CSV file here
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Supports .xlsx, .xls, and .csv — or click to browse
            </p>
          </div>
          {currentFileName && (
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary" className="gap-1.5">
                <FileSpreadsheet className="h-3 w-3" />
                {currentFileName}
              </Badge>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
