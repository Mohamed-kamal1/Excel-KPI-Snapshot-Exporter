'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ImportedData } from '@/lib/types';
import { RefreshPlan, compatibleColumns } from '@/lib/refresh-config';

interface RefreshMappingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: ImportedData;
  plan: RefreshPlan;
  onConfirm: (values: Record<string, string>) => void;
}

const NONE = '__none__';

export function RefreshMappingDialog({
  open,
  onOpenChange,
  data,
  plan,
  onConfirm,
}: RefreshMappingDialogProps) {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      const initial = { ...plan.autoMapped };
      for (const reference of plan.unresolved) {
        if (!reference.required) initial[reference.key] = '';
      }
      setValues(initial);
    }
  }, [open, plan]);

  const candidateCache = useMemo(() => {
    const cache = new Map<'number' | 'any', string[]>();
    cache.set('number', compatibleColumns(data, 'number'));
    cache.set('any', compatibleColumns(data, 'any'));
    return cache;
  }, [data]);

  const missingRequired = plan.unresolved.some(
    (reference) => reference.required && !values[reference.key]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Map changed columns</DialogTitle>
          <DialogDescription>
            We matched columns with the same name automatically. Check the fields below before refreshing
            your layout.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <Badge variant="secondary">{Object.keys(plan.autoMapped).length} matched</Badge>
          <Badge variant={plan.unresolved.length > 0 ? 'default' : 'secondary'}>
            {plan.unresolved.length} need review
          </Badge>
        </div>

        <ScrollArea className="max-h-[50vh] pr-3 sm:max-h-[45vh]">
          <div className="space-y-4">
            {plan.unresolved.map((reference) => {
              const candidates = candidateCache.get(reference.accepts) || [];
              return (
                <div key={reference.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs">{reference.label}</Label>
                    <span className="text-[11px] text-muted-foreground truncate max-w-[180px]">
                      was: {reference.value || 'empty'}
                    </span>
                  </div>
                  <Select
                    value={values[reference.key] || NONE}
                    onValueChange={(value) =>
                      setValues((current) => ({
                        ...current,
                        [reference.key]: value === NONE ? '' : value,
                      }))
                    }
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder={reference.required ? 'Choose a column' : 'No replacement'} />
                    </SelectTrigger>
                    <SelectContent>
                      {!reference.required && <SelectItem value={NONE}>None</SelectItem>}
                      {candidates.map((column) => (
                        <SelectItem key={column} value={column}>
                          {column}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              );
            })}
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button variant="ghost" className="h-10 sm:h-9" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button className="h-10 sm:h-9" disabled={missingRequired} onClick={() => onConfirm(values)}>
            Refresh dashboard
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
