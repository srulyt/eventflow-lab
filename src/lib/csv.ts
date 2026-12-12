import Papa from 'papaparse'
import { triggerFileDownload } from './format'

export function toCsv<T extends Record<string, unknown>>(rows: T[], columns?: string[]): string {
  return Papa.unparse(rows, { columns, escapeFormulae: true })
}

export function downloadCsv<T extends Record<string, unknown>>(
  rows: T[],
  filename: string,
  columns?: string[],
): void {
  const csv = toCsv(rows, columns)
  triggerFileDownload(csv, filename, 'text/csv;charset=utf-8;')
}

export function parseCsv<T = Record<string, string>>(text: string): Papa.ParseResult<T> {
  return Papa.parse<T>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  })
}
