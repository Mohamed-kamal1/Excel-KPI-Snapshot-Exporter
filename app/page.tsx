'use client';

import { useState, useCallback, useRef, useMemo } from 'react';
import {
  BarChart3,
  Sun,
  Moon,
  Download,
  Settings2,
  Calendar,
  Bookmark,
  Upload,
  FileSpreadsheet,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { FileUploadZone, ImportMode } from '@/components/file-upload-zone';
import { DataPreviewGrid } from '@/components/data-preview-grid';
import { KpiCard } from '@/components/kpi-card';
import { ChartRenderer } from '@/components/chart-renderer';
import { CustomizationStudio } from '@/components/customization-studio';
import { SchedulePanel } from '@/components/schedule-panel';
import { TemplateManager } from '@/components/template-manager';
import { DashboardFilterBar, ColumnFilterState } from '@/components/dashboard-filter-bar';
import { useAppTheme } from '@/components/theme-provider';
import {
  ImportedData,
  DashboardConfig,
  KpiCardConfig,
  ChartConfig,
  ChartType,
  ThemeName,
} from '@/lib/types';
import { generateMockData, generateDefaultDashboard } from '@/lib/mock-data';
import { generateDashboardConfig } from '@/lib/dashboard-generator';
import { buildRefreshPlan, applyRefreshMappings } from '@/lib/refresh-config';
import { exportToPdf, exportToCsv, exportDashboardAsPng } from '@/lib/pdf-export';
import { ExportDialog } from '@/components/export-dialog';
import { applyFilters } from '@/lib/data-utils';
import { toast } from 'sonner';

export default function Home() {
  const { theme, toggleTheme } = useAppTheme();
  const [data, setData] = useState<ImportedData>(() => generateMockData());
  const [dashboard, setDashboard] = useState<DashboardConfig>(() => generateDefaultDashboard());
  const [studioOpen, setStudioOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [activeView, setActiveView] = useState<'dashboard' | 'data'>('dashboard');
  const [usingSampleData, setUsingSampleData] = useState(true);
  const [filters, setFilters] = useState<ColumnFilterState>({ columnFilters: {}, rangeFilters: {} });
  const [draggedKpiId, setDraggedKpiId] = useState<string | null>(null);
  const [draggedChartId, setDraggedChartId] = useState<string | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const filteredData = useMemo(
    () => applyFilters(data, filters.columnFilters, filters.rangeFilters),
    [data, filters]
  );

  const handleDataImported = useCallback(
    (imported: ImportedData, mode: ImportMode = 'replace', mappings?: Record<string, string>) => {
      setData(imported);
      setFilters({ columnFilters: {}, rangeFilters: {} });
      setUsingSampleData(false);
      setDashboard((prev) => {
        if (mode === 'refresh') {
          const plan = buildRefreshPlan(prev, imported);
          const refreshed = applyRefreshMappings(prev, plan.references, mappings || plan.autoMapped);
          return {
            ...refreshed,
            subtitle: `${imported.rowCount.toLocaleString()} rows · ${imported.columns.length} columns`,
          };
        }
        return generateDashboardConfig(imported, { theme: prev.theme });
      });
      toast.success(`Imported ${imported.rowCount.toLocaleString()} rows from ${imported.fileName}`);
    },
    []
  );

  const handleExportPdf = async (fileName: string) => {
    await exportToPdf(
      'dashboard-export-area',
      fileName,
      theme === 'dark',
      {
        title: dashboard.title,
        subtitle: dashboard.subtitle,
        dataFileName: data.fileName,
        kpiCount: dashboard.kpis.length,
        chartCount: dashboard.charts.length,
        rowCount: filteredData.rowCount,
      }
    );
  };

  const handleExportCsv = async (fileName: string) => {
    await exportToCsv(filteredData, fileName);
  };

  const handleExportPng = async (fileName: string) => {
    await exportDashboardAsPng(
      'dashboard-export-area',
      fileName,
      theme === 'dark',
      {
        title: dashboard.title,
        subtitle: dashboard.subtitle,
        dataFileName: data.fileName,
        kpiCount: dashboard.kpis.length,
        chartCount: dashboard.charts.length,
        rowCount: filteredData.rowCount,
      }
    );
  };

  const handleLoadTemplate = (config: DashboardConfig) => {
    setDashboard(config);
  };

  const handleResetMock = () => {
    setData(generateMockData());
    setDashboard(generateDefaultDashboard());
    setFilters({ columnFilters: {}, rangeFilters: {} });
    setUsingSampleData(true);
  };

  // KPI reordering via drag-and-drop
  const handleKpiDragStart = (id: string) => (e: React.DragEvent) => {
    setDraggedKpiId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleKpiDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleKpiDrop = (targetId: string) => (e: React.DragEvent) => {
    e.preventDefault();
    if (!draggedKpiId || draggedKpiId === targetId) return;
    const newKpis = [...dashboard.kpis];
    const fromIndex = newKpis.findIndex((k) => k.id === draggedKpiId);
    const toIndex = newKpis.findIndex((k) => k.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;
    const [moved] = newKpis.splice(fromIndex, 1);
    newKpis.splice(toIndex, 0, moved);
    setDashboard((d) => ({ ...d, kpis: newKpis }));
    setDraggedKpiId(null);
  };

  const duplicateKpi = (id: string) => {
    const kpi = dashboard.kpis.find((k) => k.id === id);
    if (!kpi) return;
    const newKpi: KpiCardConfig = {
      ...kpi,
      id: `kpi-${Date.now()}`,
      title: `${kpi.title} (Copy)`,
    };
    const index = dashboard.kpis.findIndex((k) => k.id === id);
    const newKpis = [...dashboard.kpis];
    newKpis.splice(index + 1, 0, newKpi);
    setDashboard((d) => ({ ...d, kpis: newKpis }));
    toast.success('KPI card duplicated');
  };

  const removeKpi = (id: string) => {
    setDashboard((d) => ({ ...d, kpis: d.kpis.filter((k) => k.id !== id) }));
    toast.success('KPI card removed');
  };

  // Chart reordering via drag-and-drop
  const handleChartDragStart = (id: string) => (e: React.DragEvent) => {
    setDraggedChartId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleChartDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleChartDrop = (targetId: string) => (e: React.DragEvent) => {
    e.preventDefault();
    if (!draggedChartId || draggedChartId === targetId) return;
    const newCharts = [...dashboard.charts];
    const fromIndex = newCharts.findIndex((c) => c.id === draggedChartId);
    const toIndex = newCharts.findIndex((c) => c.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;
    const [moved] = newCharts.splice(fromIndex, 1);
    newCharts.splice(toIndex, 0, moved);
    setDashboard((d) => ({ ...d, charts: newCharts }));
    setDraggedChartId(null);
  };

  const duplicateChart = (id: string) => {
    const chart = dashboard.charts.find((c) => c.id === id);
    if (!chart) return;
    const newChart: ChartConfig = {
      ...chart,
      id: `chart-${Date.now()}`,
      title: `${chart.title} (Copy)`,
      series: chart.series.map((s) => ({ ...s, id: `s-${Date.now()}-${Math.random()}` })),
    };
    const index = dashboard.charts.findIndex((c) => c.id === id);
    const newCharts = [...dashboard.charts];
    newCharts.splice(index + 1, 0, newChart);
    setDashboard((d) => ({ ...d, charts: newCharts }));
    toast.success('Chart duplicated');
  };

  const removeChart = (id: string) => {
    setDashboard((d) => ({ ...d, charts: d.charts.filter((c) => c.id !== id) }));
    toast.success('Chart removed');
  };

  const changeChartType = (id: string, type: ChartType) => {
    setDashboard((d) => ({
      ...d,
      charts: d.charts.map((c) => (c.id === id ? { ...c, type } : c)),
    }));
  };

  return (
    <div className="min-h-dvh bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:h-9 sm:w-9">
              <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0 sm:hidden">
              <p className="truncate text-sm font-bold tracking-tight">Snapshot</p>
            </div>
            <div className="hidden min-w-0 sm:block">
              <h1 className="text-sm font-bold tracking-tight">Snapshot Studio</h1>
              <p className="text-xs text-muted-foreground">Visual Excel Chart & KPI Exporter</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button variant="ghost" size="sm" onClick={() => setTemplateOpen(true)} className="hidden md:flex">
              <Bookmark className="h-4 w-4 mr-1.5" />
              Templates
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setScheduleOpen(true)} className="hidden md:flex">
              <Calendar className="h-4 w-4 mr-1.5" />
              Schedules
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-label="Customize dashboard"
              onClick={() => setStudioOpen(true)}
              className="h-9 w-9 p-0 sm:h-8 sm:w-auto sm:px-3"
            >
              <Settings2 className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden md:inline">Customize</span>
            </Button>
            <Button size="sm" aria-label="Export dashboard" onClick={() => setExportOpen(true)} className="h-9 w-9 p-0 sm:h-8 sm:w-auto sm:px-3">
              <Download className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden md:inline">Export</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
              onClick={toggleTheme}
              className="h-9 w-9"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto w-full max-w-7xl space-y-4 px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:space-y-6 sm:px-6 sm:py-6">
        {/* Dashboard title bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{dashboard.title}</h2>
            <p className="line-clamp-2 text-xs text-muted-foreground sm:text-sm">{dashboard.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="max-w-full gap-1.5 sm:max-w-xs">
              <FileSpreadsheet className="h-3 w-3 shrink-0" />
              <span className="truncate">{data.fileName}</span>
            </Badge>
            <Badge variant="outline" className="shrink-0 gap-1.5">
              {filteredData.rowCount.toLocaleString()} rows
              {filteredData.rowCount !== data.rowCount && (
                <span className="text-muted-foreground">/ {data.rowCount.toLocaleString()}</span>
              )}
            </Badge>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Dashboard actions"
                  className="h-9 w-9 p-0 sm:h-8 sm:w-auto sm:px-3"
                >
                  <Sparkles className="h-4 w-4 sm:mr-1 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Actions</span>
                  <ChevronDown className="hidden h-3.5 w-3.5 sm:ml-1 sm:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Data</DropdownMenuLabel>
                <DropdownMenuItem onClick={handleResetMock}>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Load Sample Data
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setActiveView('data')}>
                  <Upload className="h-4 w-4 mr-2" />
                  View Raw Data
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Dashboard</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => setStudioOpen(true)}>
                  <Settings2 className="h-4 w-4 mr-2" />
                  Customize Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTemplateOpen(true)}>
                  <Bookmark className="h-4 w-4 mr-2" />
                  Manage Templates
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setScheduleOpen(true)}>
                  <Calendar className="h-4 w-4 mr-2" />
                  Manage Schedules
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setExportOpen(true)}>
                  <Download className="h-4 w-4 mr-2" />
                  Export Dashboard
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* File upload zone */}
        <FileUploadZone
          onDataImported={handleDataImported}
          currentFileName={data.fileName}
          currentData={data}
          currentConfig={dashboard}
          isSampleData={usingSampleData}
        />

        {/* View tabs */}
        <Tabs value={activeView} onValueChange={(v) => setActiveView(v as 'dashboard' | 'data')}>
          <TabsList className="grid h-11 w-full grid-cols-2 sm:inline-flex sm:h-10 sm:w-auto">
            <TabsTrigger value="dashboard" className="h-9 sm:h-8">Dashboard</TabsTrigger>
            <TabsTrigger value="data" className="h-9 sm:h-8">Raw Data</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-4 space-y-4">
            {/* Dashboard filter bar */}
            <DashboardFilterBar
              data={data}
              filters={filters}
              onFiltersChange={setFilters}
            />

            <div id="dashboard-export-area" ref={exportRef} className="space-y-4 rounded-xl bg-background p-3 sm:space-y-6 sm:p-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
                {dashboard.kpis.map((kpi, i) => (
                  <KpiCard
                    key={kpi.id}
                    config={kpi}
                    data={filteredData}
                    index={i}
                    isDragging={draggedKpiId === kpi.id}
                    onDragStart={handleKpiDragStart(kpi.id)}
                    onDragOver={handleKpiDragOver}
                    onDragEnd={() => setDraggedKpiId(null)}
                    onDrop={handleKpiDrop(kpi.id)}
                    onDuplicate={() => duplicateKpi(kpi.id)}
                    onRemove={() => removeKpi(kpi.id)}
                  />
                ))}
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
                {dashboard.charts.map((chart) => (
                  <ChartRenderer
                    key={chart.id}
                    config={chart}
                    data={filteredData}
                    isDragging={draggedChartId === chart.id}
                    onDragStart={handleChartDragStart(chart.id)}
                    onDragOver={handleChartDragOver}
                    onDragEnd={() => setDraggedChartId(null)}
                    onDrop={handleChartDrop(chart.id)}
                    onTypeChange={(t) => changeChartType(chart.id, t)}
                    onDuplicate={() => duplicateChart(chart.id)}
                    onRemove={() => removeChart(chart.id)}
                  />
                ))}
              </div>

              {/* Footer in export area */}
              <div className="flex flex-col gap-1 border-t pt-4 text-center text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:text-left">
                <span>Generated by Snapshot Studio</span>
                <span>{new Date().toLocaleDateString('en-US', { dateStyle: 'full' })}</span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="data" className="mt-4">
            <Card className="flex h-[65vh] min-h-[420px] flex-col overflow-hidden sm:h-[600px]">
              <div className="flex items-center justify-between border-b p-3 sm:p-4">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold">Raw Data Preview</h3>
                  <p className="truncate text-xs text-muted-foreground">
                    {data.fileName} — {data.rowCount.toLocaleString()} rows, {data.columns.length} columns
                  </p>
                </div>
              </div>
              <div className="flex-1 overflow-hidden">
                <DataPreviewGrid data={data} />
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Modals */}
      <CustomizationStudio
        open={studioOpen}
        onOpenChange={setStudioOpen}
        data={data}
        kpis={dashboard.kpis}
        charts={dashboard.charts}
        dashboardTitle={dashboard.title}
        dashboardSubtitle={dashboard.subtitle}
        theme={dashboard.theme}
        onKpisChange={(kpis) => setDashboard((d) => ({ ...d, kpis }))}
        onChartsChange={(charts) => setDashboard((d) => ({ ...d, charts }))}
        onDashboardMetaChange={(title, subtitle) => setDashboard((d) => ({ ...d, title, subtitle }))}
        onThemeChange={(t: ThemeName) => setDashboard((d) => ({ ...d, theme: t }))}
      />

      <SchedulePanel open={scheduleOpen} onOpenChange={setScheduleOpen} />

      <TemplateManager
        open={templateOpen}
        onOpenChange={setTemplateOpen}
        currentConfig={dashboard}
        onLoadTemplate={handleLoadTemplate}
      />

      <ExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        dashboardTitle={dashboard.title}
        dashboardSubtitle={dashboard.subtitle}
        data={filteredData}
        isDarkMode={theme === 'dark'}
        onExportPdf={handleExportPdf}
        onExportCsv={handleExportCsv}
        onExportPng={handleExportPng}
      />
    </div>
  );
}
