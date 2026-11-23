# Snapshot Studio

A visual dashboard builder for Excel and CSV data. Upload a spreadsheet, get an instant executive dashboard with KPI cards, interactive charts, and one-click export to PDF, PNG, or CSV.

## Features

### Data Import
- Drag-and-drop or browse to upload `.xlsx`, `.xls`, `.csv`, or `.tsv` files
- Excel worksheet picker with a row preview; the last used sheet name is remembered
- Automatic column type detection (number, string, date, boolean)
- KPI titles, units, and icons are generated from the imported columns
- Raw data preview tab with search and pagination
- Sample dataset included so you can explore without uploading anything

### Dashboard
- **KPI Cards** with sparklines, trend indicators, and comparison columns
- Compare the latest month, quarter, or year with the previous period using a date column
- **Charts** supporting four types: line, bar, pie, and area
- **Drag-and-drop reordering** for both KPI cards and charts
- **Duplicate and remove** buttons on every card (visible on hover)
- **Quick chart-type switcher** icons on each chart card
- **Five color themes**: Ocean, Sunset, Forest, Monochrome, Amber

### Filtering
- Collapsible filter bar with category filters (checkbox-based multi-select)
- Numeric range filters (min/max inputs)
- Full-text search across all columns in the raw data grid
- All filters flow through to KPI cards and charts in real time
- Row count badge showing filtered vs. total rows

### Customization Studio
- Edit dashboard title and subtitle
- Add, remove, and configure KPI cards (column, aggregation, icon, prefix/suffix, color, comparison column, sparkline column)
- Add, remove, and configure charts (type, X-axis column, color theme, multi-series with per-series column, label, aggregation, and color)
- Switch between five color themes

### Export
- **PDF** with a branded cover page (title, subtitle, generation date, data source, summary stats) and paginated content with headers and footers
- **PNG** high-resolution dashboard image with branded header/footer wrapper
- **CSV** export of the filtered data
- Custom filename field before exporting

### Templates
- Save the current dashboard configuration as a reusable template
- Load, favorite, and delete templates
- Templates are persisted in Supabase

### Scheduled Reports
- Create recurring email export plans (daily, weekly, or monthly)
- Edit existing schedules without deleting and recreating them
- Pause/resume individual schedules or pause/resume all at once
- Next run date with live countdown for active schedules
- Inline email validation with green check / red error feedback
- Run history log showing recent simulated runs
- Schedules and run history are persisted in Supabase
- Email delivery is not connected yet; “Simulate run” records a local test entry and sends nothing

### Other
- Light and dark mode toggle
- Responsive layout from mobile to desktop
- Toast notifications for all actions

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 13 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Charts | Recharts |
| File Parsing | xlsx (Excel), PapaParse (CSV) |
| PDF/Image Export | jsPDF + html2canvas |
| Backend | Supabase (Postgres, templates, schedules) |
| Icons | lucide-react |
| Notifications | Sonner |

## Getting Started

### Prerequisites
- Node.js 18+
- A Supabase project (for template and schedule persistence)

### Installation

```bash
npm install
```

### Environment Variables

The following are pre-configured in `.env`:

```
SUPABASE_URL=your-project-url
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Database Setup

The migration in `supabase/migrations/` creates three tables:
- `dashboard_templates` — saved dashboard configurations
- `report_schedules` — recurring email export schedules
- `schedule_runs` — delivery history log

All tables have RLS enabled with anon + authenticated access since the app is single-tenant with no sign-in.

### Running the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

### Building

```bash
npm run build
```

## Project Structure

```
├── app/
│   ├── globals.css          # Global styles + Tailwind
│   ├── layout.tsx           # Root layout with theme provider
│   └── page.tsx             # Main dashboard page
├── components/
│   ├── chart-renderer.tsx       # Chart card with type switcher + DnD
│   ├── customization-studio.tsx # Modal for editing KPIs, charts, theme
│   ├── dashboard-filter-bar.tsx # Collapsible filter bar
│   ├── data-preview-grid.tsx    # Raw data table with search + pagination
│   ├── export-dialog.tsx        # Export format selection + filename
│   ├── file-upload-zone.tsx     # Drag-and-drop upload, sheet picker, refresh flow
│   ├── refresh-mapping-dialog.tsx # Manual column mapping for refreshed files
│   ├── kpi-card.tsx             # KPI card with sparkline + trend
│   ├── schedule-panel.tsx       # Scheduled reports management
│   ├── template-manager.tsx     # Saved template management
│   ├── theme-provider.tsx       # Light/dark mode context
│   └── ui/                      # shadcn/ui component library
├── hooks/
│   ├── use-schedules.ts      # Supabase CRUD for schedules + runs
│   └── use-templates.ts      # Supabase CRUD for templates
├── lib/
│   ├── data-utils.ts         # Aggregation, filtering, chart and trend building
│   ├── dashboard-generator.ts # Column-aware KPI/chart generation
│   ├── file-parser.ts        # Excel worksheet previews, CSV parsing, type inference
│   ├── refresh-config.ts     # Column matching for layout-preserving refresh
│   ├── mock-data.ts          # Sample dataset + default dashboard config
│   ├── pdf-export.ts         # PDF/CSV/PNG export logic
│   ├── supabase.ts           # Supabase client
│   └── types.ts              # Shared TypeScript types + theme palettes
└── supabase/
    └── migrations/           # SQL migrations for templates + schedules
```

## How It Works

1. **Upload** a spreadsheet (or use the built-in sample data)
2. The app **infers column types** and auto-generates a default dashboard with KPI cards and charts mapped to your numeric columns
3. **Filter** the data using the filter bar — all KPIs and charts update instantly
4. **Customize** the dashboard via the Customization Studio (edit KPIs, charts, theme)
5. **Reorder** cards by dragging, switch chart types with the icon switcher
6. **Export** to PDF (with cover page), PNG (branded image), or CSV (filtered data)
7. **Save** the dashboard as a template for reuse
8. **Schedule** recurring email exports with pause/resume controls

## License

This project is private and proprietary.
