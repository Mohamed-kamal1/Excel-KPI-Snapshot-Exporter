import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { ImportedData, DataColumn } from './types';
import { inferColumnType, getFileExtension } from './data-utils';

export async function parseFile(file: File): Promise<ImportedData> {
  const ext = getFileExtension(file.name);

  if (ext === 'csv' || ext === 'tsv') {
    return parseCsv(file);
  }
  if (ext === 'xlsx' || ext === 'xls') {
    return parseExcel(file);
  }
  throw new Error(`Unsupported file type: .${ext}. Please upload .xlsx, .xls, or .csv files.`);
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
        const rows = results.data as Record<string, string | number | boolean | null>[];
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

async function parseExcel(file: File): Promise<ImportedData> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) throw new Error('The Excel file contains no sheets.');

  const worksheet = workbook.Sheets[firstSheet];
  const json = XLSX.utils.sheet_to_json<Record<string, string | number | boolean | null>>(
    worksheet,
    { defval: null, raw: true }
  );

  if (json.length === 0) throw new Error('The first sheet contains no data rows.');

  const columns = inferColumns(json);
  return {
    fileName: file.name,
    columns,
    rows: json,
    rowCount: json.length,
  };
}

function inferColumns(rows: Record<string, string | number | boolean | null>[]): DataColumn[] {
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
