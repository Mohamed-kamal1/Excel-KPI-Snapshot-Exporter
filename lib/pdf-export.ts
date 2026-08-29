'use client';

import { toast } from 'sonner';
import { ImportedData } from '@/lib/types';

export interface ExportOptions {
  title: string;
  subtitle: string;
  fileName: string;
  dataFileName: string;
  isDarkMode: boolean;
}

export interface CoverInfo {
  title: string;
  subtitle: string;
  dataFileName: string;
  kpiCount: number;
  chartCount: number;
  rowCount: number;
}

const ACCENT = '#0ea5e9';
const ACCENT_DARK = '#0284c7';
const ACCENT_LIGHT = '#e0f2fe';

export async function exportToPdf(
  elementId: string,
  outputFileName: string,
  isDarkMode: boolean,
  coverInfo?: CoverInfo
): Promise<void> {
  const { default: html2canvas } = await import('html2canvas');
  const { default: jsPDF } = await import('jspdf');

  const element = document.getElementById(elementId);
  if (!element) {
    toast.error('Could not find the dashboard to export');
    return;
  }

  toast.info('Generating PDF report...');

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: isDarkMode ? '#0a0a0a' : '#ffffff',
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight,
    });

    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'px',
      format: 'a4',
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    // Cover page
    if (coverInfo) {
      drawCoverPage(pdf, pdfWidth, pdfHeight, coverInfo, isDarkMode);
      pdf.addPage();
    }

    // Content pages with margins
    const margin = 24;
    const contentWidth = pdfWidth - margin * 2;
    const imgWidth = contentWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = margin;

    // First page header
    drawPageHeader(pdf, pdfWidth, margin, coverInfo?.title || 'Dashboard Report', isDarkMode);
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', margin, position + 36, imgWidth, imgHeight);
    heightLeft -= (pdfHeight - margin - 36 - margin);

    while (heightLeft > 0) {
      pdf.addPage();
      drawPageHeader(pdf, pdfWidth, margin, coverInfo?.title || 'Dashboard Report', isDarkMode);
      position = margin + 36 - (imgHeight - heightLeft);
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', margin, position, imgWidth, imgHeight);
      heightLeft -= (pdfHeight - margin - 36 - margin);
    }

    // Last page footer
    drawPageFooter(pdf, pdfWidth, pdfHeight, isDarkMode, coverInfo);

    const finalName = outputFileName.endsWith('.pdf') ? outputFileName : `${outputFileName}.pdf`;
    pdf.save(finalName);
    toast.success('PDF report exported successfully');
  } catch {
    toast.error('Failed to generate PDF. Please try again.');
  }
}

function drawCoverPage(
  pdf: import('jspdf').jsPDF,
  width: number,
  height: number,
  info: CoverInfo,
  isDarkMode: boolean
) {
  const bg = isDarkMode ? '#0f172a' : '#ffffff';
  const textColor = isDarkMode ? '#f1f5f9' : '#0f172a';
  const mutedColor = isDarkMode ? '#94a3b8' : '#64748b';
  const cardBg = isDarkMode ? '#1e293b' : '#f8fafc';

  // Full background
  pdf.setFillColor(bg);
  pdf.rect(0, 0, width, height, 'F');

  // Left accent panel (vertical bar)
  pdf.setFillColor(ACCENT);
  pdf.rect(0, 0, 12, height, 'F');

  // Top gradient effect using stacked rects
  for (let i = 0; i < 40; i++) {
    const opacity = 0.08 - (i * 0.002);
    if (opacity <= 0) break;
    pdf.setFillColor(ACCENT);
    pdf.setGState(new (pdf as any).GState({ opacity }));
    pdf.rect(12, i * 3, width - 12, 3, 'F');
  }
  pdf.setGState(new (pdf as any).GState({ opacity: 1 }));

  // Logo mark - stylized bar chart icon
  const logoX = 60;
  const logoY = height * 0.12;
  pdf.setFillColor(ACCENT);
  pdf.roundedRect(logoX, logoY, 28, 28, 4, 4, 'F');
  pdf.setFillColor(bg);
  pdf.rect(logoX + 6, logoY + 16, 3, 6, 'F');
  pdf.rect(logoX + 12, logoY + 10, 3, 12, 'F');
  pdf.rect(logoX + 18, logoY + 6, 3, 16, 'F');

  // Brand name
  pdf.setTextColor(ACCENT);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.text('SNAPSHOT STUDIO', logoX + 40, logoY + 18);

  // Title
  pdf.setTextColor(textColor);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(38);
  const titleLines = pdf.splitTextToSize(info.title, width - 160);
  pdf.text(titleLines, 60, height * 0.32);

  // Subtitle
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(16);
  pdf.setTextColor(mutedColor);
  const subtitleLines = pdf.splitTextToSize(info.subtitle, width - 160);
  pdf.text(subtitleLines, 60, height * 0.32 + titleLines.length * 42 + 12);

  // Divider
  pdf.setDrawColor(ACCENT);
  pdf.setLineWidth(3);
  pdf.line(60, height * 0.46, 140, height * 0.46);

  // Stats cards row
  const cardY = height * 0.52;
  const cardH = 72;
  const cardW = (width - 120 - 24) / 4;
  const stats = [
    { label: 'KPI CARDS', value: String(info.kpiCount) },
    { label: 'CHARTS', value: String(info.chartCount) },
    { label: 'DATA ROWS', value: info.rowCount.toLocaleString() },
    { label: 'DATA SOURCE', value: info.dataFileName.length > 14 ? info.dataFileName.slice(0, 12) + '...' : info.dataFileName },
  ];

  stats.forEach((stat, i) => {
    const cx = 60 + i * (cardW + 8);

    // Card background
    pdf.setFillColor(cardBg);
    pdf.roundedRect(cx, cardY, cardW, cardH, 6, 6, 'F');

    // Top accent line on card
    pdf.setFillColor(ACCENT);
    pdf.roundedRect(cx, cardY, cardW, 3, 1.5, 1.5, 'F');

    // Label
    pdf.setFontSize(8);
    pdf.setTextColor(mutedColor);
    pdf.setFont('helvetica', 'bold');
    pdf.text(stat.label, cx + 10, cardY + 22);

    // Value
    pdf.setFontSize(18);
    pdf.setTextColor(textColor);
    pdf.setFont('helvetica', 'bold');
    pdf.text(stat.value, cx + 10, cardY + 48);
  });

  // Metadata section
  const metaY = height * 0.72;
  pdf.setFontSize(9);
  pdf.setTextColor(mutedColor);
  pdf.setFont('helvetica', 'bold');
  pdf.text('GENERATED ON', 60, metaY);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(textColor);
  pdf.setFontSize(13);
  pdf.text(
    new Date().toLocaleDateString('en-US', { dateStyle: 'full' }),
    60, metaY + 18
  );
  pdf.setFontSize(11);
  pdf.setTextColor(mutedColor);
  pdf.text(
    new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    60, metaY + 34
  );

  // Right side - data source
  pdf.setFontSize(9);
  pdf.setTextColor(mutedColor);
  pdf.setFont('helvetica', 'bold');
  pdf.text('SOURCE FILE', width * 0.52, metaY);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(textColor);
  pdf.setFontSize(13);
  pdf.text(info.dataFileName, width * 0.52, metaY + 18);

  // Bottom accent bar
  pdf.setFillColor(ACCENT);
  pdf.rect(0, height - 6, width, 6, 'F');

  // Footer text
  pdf.setFontSize(9);
  pdf.setTextColor(mutedColor);
  pdf.setFont('helvetica', 'normal');
  pdf.text('Generated by Snapshot Studio', 60, height - 24);
  pdf.text('Confidential', width - 60 - pdf.getTextWidth('Confidential'), height - 24);
}

function drawPageHeader(
  pdf: import('jspdf').jsPDF,
  width: number,
  margin: number,
  title: string,
  isDarkMode: boolean
) {
  const mutedColor = isDarkMode ? '#94a3b8' : '#64748b';

  pdf.setFontSize(9);
  pdf.setTextColor(mutedColor);
  pdf.setFont('helvetica', 'bold');
  pdf.text('SNAPSHOT STUDIO', margin, margin + 6);

  pdf.setFont('helvetica', 'normal');
  pdf.text(title, width - margin - pdf.getTextWidth(title), margin + 6);

  // Header line
  pdf.setDrawColor(ACCENT);
  pdf.setLineWidth(0.5);
  pdf.line(margin, margin + 14, width - margin, margin + 14);
}

function drawPageFooter(
  pdf: import('jspdf').jsPDF,
  width: number,
  height: number,
  isDarkMode: boolean,
  info?: CoverInfo
) {
  const mutedColor = isDarkMode ? '#94a3b8' : '#64748b';

  pdf.setDrawColor(ACCENT);
  pdf.setLineWidth(0.5);
  pdf.line(24, height - 24, width - 24, height - 24);

  pdf.setFontSize(8);
  pdf.setTextColor(mutedColor);
  pdf.setFont('helvetica', 'normal');
  pdf.text('Generated by Snapshot Studio', 24, height - 12);
  if (info) {
    pdf.text(info.dataFileName, width / 2 - pdf.getTextWidth(info.dataFileName) / 2, height - 12);
  }
  const dateStr = new Date().toLocaleDateString('en-US', { dateStyle: 'medium' });
  pdf.text(dateStr, width - 24 - pdf.getTextWidth(dateStr), height - 12);
}

export async function exportToCsv(
  data: ImportedData,
  outputFileName: string
): Promise<void> {
  try {
    const headers = data.columns.map((c) => c.name);
    const rows = data.rows.map((row) =>
      headers.map((h) => {
        const val = row[h];
        if (val === null || val === undefined) return '';
        const str = typeof val === 'number' ? String(val) : String(val);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      }).join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const finalName = outputFileName.endsWith('.csv') ? outputFileName : `${outputFileName}.csv`;
    link.download = finalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('CSV data exported successfully');
  } catch {
    toast.error('Failed to export CSV. Please try again.');
  }
}

export async function exportChartAsPng(
  chartElement: HTMLElement,
  outputFileName: string,
  isDarkMode: boolean
): Promise<void> {
  const { default: html2canvas } = await import('html2canvas');

  try {
    const canvas = await html2canvas(chartElement, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: isDarkMode ? '#0a0a0a' : '#ffffff',
    });

    const imgData = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = imgData;
    const finalName = outputFileName.endsWith('.png') ? outputFileName : `${outputFileName}.png`;
    link.download = finalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Chart image exported successfully');
  } catch {
    toast.error('Failed to export chart image. Please try again.');
  }
}

export async function exportDashboardAsPng(
  elementId: string,
  outputFileName: string,
  isDarkMode: boolean,
  coverInfo?: CoverInfo
): Promise<void> {
  const { default: html2canvas } = await import('html2canvas');

  const element = document.getElementById(elementId);
  if (!element) {
    toast.error('Could not find the dashboard to export');
    return;
  }

  toast.info('Generating PNG image...');

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: isDarkMode ? '#0a0a0a' : '#ffffff',
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight,
    });

    // Create a branded wrapper canvas
    const padding = 48;
    const headerH = 80;
    const footerH = 48;
    const wrapperWidth = canvas.width + padding * 2;
    const wrapperHeight = canvas.height + padding * 2 + headerH + footerH;

    const wrapperCanvas = document.createElement('canvas');
    wrapperCanvas.width = wrapperWidth;
    wrapperCanvas.height = wrapperHeight;
    const ctx = wrapperCanvas.getContext('2d');
    if (!ctx) {
      // Fallback: just download the raw canvas
      downloadCanvas(canvas, outputFileName);
      toast.success('Dashboard image exported successfully');
      return;
    }

    // Background
    ctx.fillStyle = isDarkMode ? '#0f172a' : '#ffffff';
    ctx.fillRect(0, 0, wrapperWidth, wrapperHeight);

    // Left accent bar
    ctx.fillStyle = ACCENT;
    ctx.fillRect(0, 0, 12, wrapperHeight);

    // Header
    ctx.fillStyle = ACCENT;
    ctx.fillRect(padding, padding, 32, 32);
    ctx.fillStyle = isDarkMode ? '#0f172a' : '#ffffff';
    ctx.fillRect(padding + 7, padding + 18, 3, 7);
    ctx.fillRect(padding + 14, padding + 12, 3, 13);
    ctx.fillRect(padding + 21, padding + 7, 3, 18);

    ctx.fillStyle = ACCENT;
    ctx.font = 'bold 16px Helvetica, Arial, sans-serif';
    ctx.fillText('SNAPSHOT STUDIO', padding + 44, padding + 22);

    ctx.fillStyle = isDarkMode ? '#94a3b8' : '#64748b';
    ctx.font = '12px Helvetica, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      new Date().toLocaleDateString('en-US', { dateStyle: 'full' }),
      wrapperWidth - padding,
      padding + 22
    );
    ctx.textAlign = 'left';

    // Header divider
    ctx.fillStyle = ACCENT;
    ctx.fillRect(padding, padding + 44, wrapperWidth - padding * 2, 2);

    // Dashboard title
    if (coverInfo) {
      ctx.fillStyle = isDarkMode ? '#f1f5f9' : '#0f172a';
      ctx.font = 'bold 20px Helvetica, Arial, sans-serif';
      ctx.fillText(coverInfo.title, padding, padding + headerH - 4);

      ctx.fillStyle = isDarkMode ? '#94a3b8' : '#64748b';
      ctx.font = '13px Helvetica, Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(coverInfo.dataFileName, wrapperWidth - padding, padding + headerH - 4);
      ctx.textAlign = 'left';
    }

    // Dashboard content
    ctx.drawImage(canvas, padding, padding + headerH);

    // Footer divider
    const footerY = padding + headerH + canvas.height + 16;
    ctx.fillStyle = ACCENT;
    ctx.fillRect(padding, footerY, wrapperWidth - padding * 2, 1);

    // Footer
    ctx.fillStyle = isDarkMode ? '#94a3b8' : '#64748b';
    ctx.font = '11px Helvetica, Arial, sans-serif';
    ctx.fillText('Generated by Snapshot Studio', padding, footerY + 20);

    ctx.textAlign = 'right';
    if (coverInfo) {
      ctx.fillText(
        `${coverInfo.rowCount.toLocaleString()} rows  -  ${coverInfo.kpiCount} KPIs  -  ${coverInfo.chartCount} charts`,
        wrapperWidth - padding,
        footerY + 20
      );
    }
    ctx.textAlign = 'left';

    // Bottom accent bar
    ctx.fillStyle = ACCENT;
    ctx.fillRect(0, wrapperHeight - 6, wrapperWidth, 6);

    downloadCanvas(wrapperCanvas, outputFileName);
    toast.success('Dashboard image exported successfully');
  } catch {
    toast.error('Failed to export image. Please try again.');
  }
}

function downloadCanvas(canvas: HTMLCanvasElement, outputFileName: string) {
  const imgData = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = imgData;
  const finalName = outputFileName.endsWith('.png') ? outputFileName : `${outputFileName}.png`;
  link.download = finalName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
