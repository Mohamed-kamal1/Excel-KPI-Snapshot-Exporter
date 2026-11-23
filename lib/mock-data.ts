import { ImportedData, DashboardConfig, KpiCardConfig, ChartConfig } from './types';

const months = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function generateMockData(): ImportedData {
  const rand = seededRandom(42);
  const rows: Record<string, string | number | boolean | null>[] = [];

  const regions = ['North America', 'Europe', 'Asia Pacific', 'Latin America', 'Middle East'];
  const products = ['Pro License', 'Enterprise', 'Starter', 'Add-on', 'Support'];

  for (let i = 0; i < months.length; i++) {
    for (let r = 0; r < regions.length; r++) {
      const baseRevenue = 45000 + rand() * 80000;
      const prevRevenue = baseRevenue * (0.85 + rand() * 0.3);
      rows.push({
        Month: months[i],
        Region: regions[r],
        Product: products[r % products.length],
        Revenue: Math.round(baseRevenue),
        PreviousRevenue: Math.round(prevRevenue),
        ActiveUsers: Math.round(1200 + rand() * 3800),
        NewUsers: Math.round(150 + rand() * 600),
        ChurnRate: +(rand() * 0.08).toFixed(4),
        GrowthRate: +(((baseRevenue - prevRevenue) / prevRevenue) * 100).toFixed(2),
        Satisfaction: +(3.2 + rand() * 1.6).toFixed(1),
      });
    }
  }

  return {
    fileName: 'Q4_Sample_Sales_Data.xlsx',
    columns: [
      { name: 'Month', type: 'string', index: 0 },
      { name: 'Region', type: 'string', index: 1 },
      { name: 'Product', type: 'string', index: 2 },
      { name: 'Revenue', type: 'number', index: 3 },
      { name: 'PreviousRevenue', type: 'number', index: 4 },
      { name: 'ActiveUsers', type: 'number', index: 5 },
      { name: 'NewUsers', type: 'number', index: 6 },
      { name: 'ChurnRate', type: 'number', index: 7 },
      { name: 'GrowthRate', type: 'number', index: 8 },
      { name: 'Satisfaction', type: 'number', index: 9 },
    ],
    rows,
    rowCount: rows.length,
  };
}

export function generateDefaultDashboard(): DashboardConfig {
  const kpis: KpiCardConfig[] = [
    {
      id: 'kpi-revenue',
      title: 'Total Revenue',
      column: 'Revenue',
      aggregation: 'sum',
      prefix: '$',
      color: '#0ea5e9',
      icon: 'DollarSign',
      sparklineColumn: 'Revenue',
      dateColumn: 'Month',
      comparisonPeriod: 'month',
    },
    {
      id: 'kpi-growth',
      title: 'Avg Growth Rate',
      column: 'GrowthRate',
      aggregation: 'avg',
      suffix: '%',
      decimals: 1,
      color: '#10b981',
      icon: 'TrendingUp',
      sparklineColumn: 'GrowthRate',
      dateColumn: 'Month',
      comparisonPeriod: 'month',
    },
    {
      id: 'kpi-users',
      title: 'Active Users',
      column: 'ActiveUsers',
      aggregation: 'sum',
      color: '#f59e0b',
      icon: 'Users',
      sparklineColumn: 'ActiveUsers',
      dateColumn: 'Month',
      comparisonPeriod: 'month',
    },
    {
      id: 'kpi-churn',
      title: 'Avg Churn Rate',
      column: 'ChurnRate',
      aggregation: 'avg',
      suffix: '%',
      decimals: 1,
      valueMultiplier: 100,
      color: '#ef4444',
      icon: 'TrendingDown',
      sparklineColumn: 'ChurnRate',
      dateColumn: 'Month',
      comparisonPeriod: 'month',
    },
  ];

  const charts: ChartConfig[] = [
    {
      id: 'chart-revenue-trend',
      title: 'Revenue Trend by Month',
      type: 'line',
      xColumn: 'Month',
      series: [
        { id: 's1', column: 'Revenue', label: 'Revenue', color: '#0ea5e9', aggregation: 'sum' },
        { id: 's2', column: 'PreviousRevenue', label: 'Previous Revenue', color: '#94a3b8', aggregation: 'sum' },
      ],
      colorTheme: 'ocean',
    },
    {
      id: 'chart-region-bar',
      title: 'Revenue by Region',
      type: 'bar',
      xColumn: 'Region',
      series: [
        { id: 's1', column: 'Revenue', label: 'Revenue', color: '#10b981', aggregation: 'sum' },
      ],
      colorTheme: 'forest',
    },
    {
      id: 'chart-product-pie',
      title: 'Active Users by Product',
      type: 'pie',
      xColumn: 'Product',
      series: [
        { id: 's1', column: 'ActiveUsers', label: 'Active Users', color: '#f59e0b', aggregation: 'sum' },
      ],
      colorTheme: 'sunset',
    },
  ];

  return {
    title: 'Executive Sales Snapshot',
    subtitle: 'Q4 Performance Overview',
    kpis,
    charts,
    theme: 'ocean',
  };
}
