import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { ImportedData, DataColumn } from './types';
import { inferColumnType, getFileExtension } from './data-utils';

type CellValue = string | number | boolean | null;

export interface SheetPreview {
  name: string;
  rowCount: number;
  columns: string[];
  previewRows: Record<string, CellValue>[];
}

export interface ExcelWorkbookSource {
  fileName: string;
  sheetNames: string[];
  sheets: SheetPreview[];
  workbook: XLSX.WorkBook;
}

export async function parseFile(file: File, sheetName?: string): Promise<ImportedData> {
  const ext = getFileExtension(file.name);

  if (ext === 'csv' || ext === 'tsv') {
    return parseCsv(file);
  }
  if (ext === 'xlsx' || ext === 'xls') {
    const source = await loadExcelWorkbook(file);
    return parseWorkbookSheet(source, sheetName || source.sheets[0]?.name || source.sheetNames[0]);
  }
  throw new Error(`Unsupported file type: .${ext}. Please upload .xlsx, .xls, or .csv files.`);
}

export async function loadExcelWorkbook(file: File): Promise<ExcelWorkbookSource> {
  const ext = getFileExtension(file.name);
  if (ext !== 'xlsx' && ext !== 'xls') {
    throw new Error('A worksheet can only be selected for Excel files.');
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetNames = workbook.SheetNames.filter((name) => !!workbook.Sheets[name]);
  if (sheetNames.length === 0) throw new Error('The Excel file contains no sheets.');

  const sheets = sheetNames.map((name) => createSheetPreview(workbook.Sheets[name], name));
  return { fileName: file.name, sheetNames, sheets, workbook };
}

export function parseWorkbookSheet(source: ExcelWorkbookSource, sheetName?: string): ImportedData {
  const name = sheetName || source.sheets[0]?.name || source.sheetNames[0];
  if (!name || !source.workbook.Sheets[name]) {
    throw new Error(`Worksheet "${name || 'unknown'}" was not found in this file.`);
  }

  const worksheet = source.workbook.Sheets[name];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: null,
    raw: true,
  });
  const rows = json.map(normalizeRow);
  if (rows.length === 0) throw new Error(`The "${name}" worksheet contains no data rows.`);

  const columns = inferColumns(rows);
  return {
    fileName: `${source.fileName} · ${name}`,
    columns,
    rows,
    rowCount: rows.length,
  };
}

function createSheetPreview(worksheet: XLSX.WorkSheet, name: string): SheetPreview {
  const range = worksheet['!ref'] ? XLSX.utils.decode_range(worksheet['!ref']) : null;
  const rowCount = range ? Math.max(0, range.e.r) : 0;
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: null,
    raw: false,
    blankrows: false,
  }).filter((row) => row.some((cell) => cell !== null && cell !== '' && cell !== undefined));

  const columns = buildPreviewHeaders(rawRows[0] || []);
  const previewRows = rawRows.slice(1, 6).map((row) => {
    const record: Record<string, CellValue> = {};
    columns.forEach((column, index) => {
      record[column] = normalizeCell(row[index]);
    });
    return record;
  });

  return { name, rowCount, columns, previewRows };
}

function buildPreviewHeaders(cells: unknown[]): string[] {
  const used = new Map<string, number>();
  return cells.map((cell, index) => {
    const raw = String(cell ?? '').trim() || `Column ${index + 1}`;
    const count = used.get(raw) || 0;
    used.set(raw, count + 1);
    return count === 0 ? raw : `${raw} (${count + 1})`;
  });
}

function normalizeCell(value: unknown): CellValue {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  return String(value);
}

function normalizeRow(row: Record<string, unknown>): Record<string, CellValue> {
  const normalized: Record<string, CellValue> = {};
  for (const [key, value] of Object.entries(row)) {
    normalized[key] = normalizeCell(value);
  }
  return normalized;
}

async function parseCsv(file: File): Promise<ImportedData> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0 && !results.data.length) {
          reject(new Error(results.errors[0]?.message || 'Failed to parse CSV'));
          return;
        }
        const rows = (results.data as Record<string, unknown>[]).map(normalizeRow);
        if (rows.length === 0) {
          reject(new Error('The CSV file contains no data rows.'));
          return;
        }
        const columns = inferColumns(rows);
        resolve({
          fileName: file.name,
          columns,
          rows,
          rowCount: rows.length,
        });
      },
      error: (err) => reject(new Error(err.message)),
    });
  });
}

function inferColumns(rows: Record<string, CellValue>[]): DataColumn[] {
  if (rows.length === 0) return [];
  const headerSet = new Set<string>();
  const orderedHeaders: string[] = [];

  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!headerSet.has(key)) {
        headerSet.add(key);
        orderedHeaders.push(key);
      }
    }
  }

  return orderedHeaders.map((name, index) => {
    const values = rows.map((r) => r[name]);
    return { name, type: inferColumnType(values), index };
  });
}
