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
import { FileUploadZone } from '@/components/file-upload-zone';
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
  const [filters, setFilters] = useState<ColumnFilterState>({ columnFilters: {}, rangeFilters: {} });
  const [draggedKpiId, setDraggedKpiId] = useState<string | null>(null);
  const [draggedChartId, setDraggedChartId] = useState<string | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const filteredData = useMemo(
    () => applyFilters(data, filters.columnFilters, filters.rangeFilters),
    [data, filters]
  );

  const handleDataImported = useCallback((imported: ImportedData) => {
    setData(imported);
    setFilters({ columnFilters: {}, rangeFilters: {} });
    const numCols = imported.columns.filter((c) => c.type === 'number').map((c) => c.name);
    const allCols = imported.columns.map((c) => c.name);

    if (numCols.length === 0) return;

    setDashboard((prev) => ({
      ...prev,
      title: imported.fileName.replace(/\.[^.]+$/, ''),
      subtitle: `${imported.rowCount} rows imported`,
      kpis: prev.kpis.slice(0, 4).map((kpi, i) => ({
        ...kpi,
        column: numCols[i % numCols.length] || numCols[0],
      })),
      charts: prev.charts.map((chart, ci) => ({
        ...chart,
        xColumn: allCols[ci % allCols.length] || allCols[0],
        series: chart.series.map((s, si) => ({
          ...s,
          column: numCols[(ci + si) % numCols.length] || numCols[0],
          label: numCols[(ci + si) % numCols.length] || s.label,
        })),
      })),
    }));
  }, []);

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
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-sm font-bold tracking-tight">Snapshot Studio</h1>
              <p className="text-xs text-muted-foreground">Visual Excel Chart & KPI Exporter</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setTemplateOpen(true)} className="hidden sm:flex">
              <Bookmark className="h-4 w-4 mr-1.5" />
              Templates
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setScheduleOpen(true)} className="hidden sm:flex">
              <Calendar className="h-4 w-4 mr-1.5" />
              Schedules
            </Button>
            <Button variant="outline" size="sm" onClick={() => setStudioOpen(true)}>
              <Settings2 className="h-4 w-4 mr-1.5" />
              <span className="hidden sm:inline">Customize</span>
            </Button>
            <Button size="sm" onClick={() => setExportOpen(true)}>
              <Download className="h-4 w-4 mr-1.5" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button variant="ghost" size="icon" onClick={toggleTheme}>
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile action bar */}
      <div className="flex items-center gap-2 border-b px-4 py-2 sm:hidden">
        <Button variant="ghost" size="sm" onClick={() => setTemplateOpen(true)} className="flex-1">
          <Bookmark className="h-4 w-4 mr-1.5" />
          Templates
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setScheduleOpen(true)} className="flex-1">
          <Calendar className="h-4 w-4 mr-1.5" />
          Schedules
        </Button>
      </div>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
        {/* Dashboard title bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{dashboard.title}</h2>
            <p className="text-sm text-muted-foreground">{dashboard.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="gap-1.5">
              <FileSpreadsheet className="h-3 w-3" />
              {data.fileName}
            </Badge>
            <Badge variant="outline" className="gap-1.5">
              {filteredData.rowCount.toLocaleString()} rows
              {filteredData.rowCount !== data.rowCount && (
                <span className="text-muted-foreground">/ {data.rowCount.toLocaleString()}</span>
              )}
            </Badge>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <Sparkles className="h-3.5 w-3.5 mr-1" />
                  Actions
                  <ChevronDown className="h-3.5 w-3.5 ml-1" />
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
        <FileUploadZone onDataImported={handleDataImported} currentFileName={data.fileName} />

        {/* View tabs */}
        <Tabs value={activeView} onValueChange={(v) => setActiveView(v as 'dashboard' | 'data')}>
          <TabsList>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="data">Raw Data</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-4 space-y-4">
            {/* Dashboard filter bar */}
            <DashboardFilterBar
              data={data}
              filters={filters}
              onFiltersChange={setFilters}
            />

            <div id="dashboard-export-area" ref={exportRef} className="space-y-6 rounded-xl bg-background p-4 sm:p-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
              <div className="flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
                <span>Generated by Snapshot Studio</span>
                <span>{new Date().toLocaleDateString('en-US', { dateStyle: 'full' })}</span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="data" className="mt-4">
            <Card className="h-[600px] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b p-4">
                <div>
                  <h3 className="text-sm font-semibold">Raw Data Preview</h3>
                  <p className="text-xs text-muted-foreground">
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
