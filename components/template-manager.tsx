'use client';

import { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Bookmark,
  Save,
  Trash2,
  Star,
  StarOff,
  FolderOpen,
  Loader2,
  FileBarChart,
} from 'lucide-react';
import { useTemplates } from '@/hooks/use-templates';
import { DashboardConfig, SavedTemplate } from '@/lib/types';
import { toast } from 'sonner';

interface TemplateManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentConfig: DashboardConfig;
  onLoadTemplate: (config: DashboardConfig) => void;
}

export function TemplateManager({
  open,
  onOpenChange,
  currentConfig,
  onLoadTemplate,
}: TemplateManagerProps) {
  const { templates, loading, saveTemplate, deleteTemplate, updateTemplate } = useTemplates();
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saveDescription, setSaveDescription] = useState('');

  const handleSave = async () => {
    if (!saveName.trim()) {
      toast.error('Please enter a template name');
      return;
    }
    const result = await saveTemplate(saveName, currentConfig, saveDescription || undefined);
    if (result) {
      setShowSaveForm(false);
      setSaveName('');
      setSaveDescription('');
    }
  };

  const handleLoad = (template: SavedTemplate) => {
    onLoadTemplate(template.config);
    toast.success(`Loaded template: ${template.name}`);
    onOpenChange(false);
  };

  const handleToggleFavorite = (template: SavedTemplate) => {
    updateTemplate(template.id, { is_favorite: !template.is_favorite });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0">
        <SheetHeader className="border-b p-4 pb-3 sm:p-6 sm:pb-4">
          <SheetTitle className="flex items-center gap-2 pr-8 text-base sm:text-lg">
            <Bookmark className="h-5 w-5" />
            Dashboard Templates
          </SheetTitle>
          <SheetDescription className="text-xs sm:text-sm">
            Save, load, and manage your chart configurations.
          </SheetDescription>
        </SheetHeader>

        <div className="px-6 py-3 border-b">
          <Button className="h-10 w-full" onClick={() => setShowSaveForm(true)}>
            <Save className="h-4 w-4 mr-2" />
            Save Current Dashboard
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <div className="space-y-3 p-4 sm:p-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : templates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Bookmark className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <p className="text-sm font-medium">No saved templates</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Save your current dashboard configuration to reuse it later.
                </p>
              </div>
            ) : (
              templates.map((template) => (
                <div
                  key={template.id}
                  className="group rounded-lg border p-4 space-y-2 transition-all hover:shadow-sm hover:border-primary/30"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                        <FileBarChart className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold">{template.name}</h4>
                        <p className="text-xs text-muted-foreground">
                          {new Date(template.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 sm:h-7 sm:w-7"
                        onClick={() => handleToggleFavorite(template)}
                      >
                        {template.is_favorite ? (
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                        ) : (
                          <StarOff className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 sm:h-7 sm:w-7"
                        onClick={() => deleteTemplate(template.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  {template.description && (
                    <p className="text-xs text-muted-foreground">{template.description}</p>
                  )}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {template.config.kpis && (
                      <Badge variant="secondary" className="text-[10px]">
                        {template.config.kpis.length} KPIs
                      </Badge>
                    )}
                    {template.config.charts && (
                      <Badge variant="secondary" className="text-[10px]">
                        {template.config.charts.length} Charts
                      </Badge>
                    )}
                    {template.config.theme && (
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {template.config.theme}
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 h-10 w-full sm:h-8"
                    onClick={() => handleLoad(template)}
                  >
                    <FolderOpen className="h-3.5 w-3.5 mr-1.5" />
                    Load Template
                  </Button>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </SheetContent>

      <Dialog open={showSaveForm} onOpenChange={setShowSaveForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Dashboard Template</DialogTitle>
            <DialogDescription>
              Save your current chart and KPI configuration for reuse.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Template Name</Label>
              <Input
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Q4 Executive Dashboard"
              />
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Textarea
                value={saveDescription}
                onChange={(e) => setSaveDescription(e.target.value)}
                placeholder="Monthly revenue tracking with growth metrics..."
                rows={3}
              />
            </div>
            <div className="rounded-lg border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground mb-2">This template will include:</p>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary" className="text-[10px]">
                  {currentConfig.kpis.length} KPI Cards
                </Badge>
                <Badge variant="secondary" className="text-[10px]">
                  {currentConfig.charts.length} Charts
                </Badge>
                <Badge variant="outline" className="text-[10px] capitalize">
                  {currentConfig.theme} theme
                </Badge>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSaveForm(false)}>Cancel</Button>
            <Button onClick={handleSave}>
              <Save className="h-4 w-4 mr-2" />
              Save Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}
