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
import { FileText, FileSpreadsheet, Image, Loader2 } from 'lucide-react';
import { ImportedData } from '@/lib/types';

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dashboardTitle: string;
  dashboardSubtitle: string;
  data: ImportedData;
  isDarkMode: boolean;
  onExportPdf: (fileName: string) => void;
  onExportCsv: (fileName: string) => void;
  onExportPng: (fileName: string) => void;
}

type ExportFormat = 'pdf' | 'csv' | 'png';

export function ExportDialog({
  open,
  onOpenChange,
  dashboardTitle,
  dashboardSubtitle,
  data,
  isDarkMode,
  onExportPdf,
  onExportCsv,
  onExportPng,
}: ExportDialogProps) {
  const [fileName, setFileName] = useState('');
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (open) {
      setFileName(dashboardTitle.replace(/\s+/g, '_'));
    }
  }, [open, dashboardTitle]);

  const handleExport = async () => {
    setExporting(true);
    try {
      if (format === 'pdf') {
        await onExportPdf(fileName);
      } else if (format === 'csv') {
        await onExportCsv(fileName);
      } else {
        await onExportPng(fileName);
      }
      onOpenChange(false);
    } finally {
      setExporting(false);
    }
  };

  const formats: { id: ExportFormat; label: string; desc: string; icon: React.ElementType }[] = [
    { id: 'pdf', label: 'PDF Report', desc: 'Full dashboard with cover page', icon: FileText },
    { id: 'csv', label: 'CSV Data', desc: `${data.rowCount.toLocaleString()} rows of raw data`, icon: FileSpreadsheet },
    { id: 'png', label: 'PNG Image', desc: 'Dashboard as a high-res image', icon: Image },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export Dashboard</DialogTitle>
          <DialogDescription>
            Choose a format and name your file.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Filename input */}
          <div className="space-y-2">
            <Label htmlFor="export-filename">File name</Label>
            <div className="flex items-center gap-2">
              <Input
                id="export-filename"
                value={fileName}
                onChange={(e) => setFileName(e.target.value.replace(/[^\w\-]/g, '_'))}
                placeholder="my_report"
                className="flex-1"
              />
              <span className="text-sm text-muted-foreground font-mono">.{format}</span>
            </div>
          </div>

          {/* Format selector */}
          <div className="space-y-2">
            <Label>Format</Label>
            <div className="grid grid-cols-1 gap-2">
              {formats.map((f) => {
                const Icon = f.icon;
                const selected = format === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => setFormat(f.id)}
                    className={`flex min-h-[64px] items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                      selected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:border-muted-foreground/40'
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                        selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{f.label}</p>
                      <p className="text-xs text-muted-foreground">{f.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" className="h-10 sm:h-9" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="h-10 sm:h-9" onClick={handleExport} disabled={exporting || !fileName.trim()}>
            {exporting ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            ) : null}
            Export {format.toUpperCase()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
