/**
 * Free Cloud Sync & Excel Export.
 *
 * - exportReceiptsToCSV: one-click .csv export of filtered receipts with
 *   Arabic/English headers (no library needed, works on free tier).
 * - exportReceiptsToXLSX: .xlsx export using the sheetjs `xlsx` package.
 * - syncToGoogleWorkspace: modular hook to POST a receipt + compressed image
 *   base64 to a free Google Apps Script Web App URL that appends rows to
 *   Google Sheets and saves images to Google Drive. Paste your Web App URL
 *   in GOOGLE_APPS_SCRIPT_URL below (or via env VITE_GOOGLE_APPS_SCRIPT_URL).
 */

import type { Receipt, FilterState } from '@/types';
import { formatDate } from '@/lib/utils';
import * as XLSX from 'xlsx';

export const GOOGLE_APPS_SCRIPT_URL =
  import.meta.env.VITE_GOOGLE_APPS_SCRIPT_URL || '';

export const isGoogleSheetsConfigured = Boolean(GOOGLE_APPS_SCRIPT_URL);

export interface ExportRow {
  'ID': string;
  'Date (EN/AR)': string;
  'Employee': string;
  'Project': string;
  'Category': string;
  'Vendor': string;
  'Subtotal': number;
  'VAT (5%)': number;
  'Total': number;
  'Currency': string;
  'Status': string;
  'Notes': string;
}

function rowFromReceipt(r: Receipt, lang: 'en' | 'ar'): ExportRow {
  return {
    ID: r.id,
    'Date (EN/AR)': formatDate(r.receiptDate, lang),
    Employee: r.employeeName,
    Project: r.projectName || '-',
    Category: r.category,
    Vendor: r.vendorName,
    Subtotal: r.subtotalAmount,
    'VAT (5%)': r.vatAmount,
    Total: r.totalAmount,
    Currency: r.currency,
    Status: r.status,
    Notes: r.notes || '',
  };
}

export function exportReceiptsToCSV(
  receipts: Receipt[],
  filters: FilterState,
  lang: 'en' | 'ar' = 'en'
): void {
  const search = filters.search?.trim().toLowerCase();
  const filteredReceipts = receipts.filter((receipt) => {
    if (filters.dateFrom && receipt.receiptDate < filters.dateFrom) return false;
    if (filters.dateTo && receipt.receiptDate > filters.dateTo) return false;
    if (filters.employeeId && receipt.employeeId !== filters.employeeId) return false;
    if (filters.projectId && receipt.projectId !== filters.projectId) return false;
    if (filters.category && receipt.category !== filters.category) return false;
    if (filters.status && receipt.status !== filters.status) return false;
    if (search) {
      const searchableText = [
        receipt.vendorName,
        receipt.employeeName,
        receipt.projectName,
        receipt.notes,
      ].filter(Boolean).join(' ').toLowerCase();
      if (!searchableText.includes(search)) return false;
    }
    return true;
  });
  const rows = filteredReceipts.map((r) => rowFromReceipt(r, lang));
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h as keyof ExportRow]);
          return val.includes(',') || val.includes('"') || val.includes('\n')
            ? `"${val.replace(/"/g, '""')}"`
            : val;
        })
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rightplace-receipts-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportReceiptsToXLSX(
  receipts: Receipt[],
  lang: 'en' | 'ar' = 'en'
): void {
  try {
    const rows = receipts.map((r) => rowFromReceipt(r, lang));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Receipts');
    XLSX.writeFile(workbook, `rightplace-receipts-${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch (error) {
    console.error('XLSX export failed, falling back to CSV', error);
    exportReceiptsToCSV(receipts, {}, lang);
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character);
}

export function exportReceiptsToPDF(
  receipts: Receipt[],
  lang: 'en' | 'ar' = 'en'
): void {
  if (receipts.length === 0) throw new Error('There are no receipts to export.');
  const reportWindow = window.open('', '_blank');
  if (!reportWindow) throw new Error('Allow pop-ups to generate the PDF report.');
  reportWindow.opener = null;
  const rows = receipts.map((receipt) => {
    const row = rowFromReceipt(receipt, lang);
    return `<tr>${Object.values(row).map((value) =>
      `<td>${escapeHtml(String(value))}</td>`
    ).join('')}</tr>`;
  }).join('');
  const headers = Object.keys(rowFromReceipt(receipts[0], lang))
    .map((header) => `<th>${escapeHtml(header)}</th>`)
    .join('');
  const title = lang === 'ar' ? 'تقرير الإيصالات' : 'Receipt report';
  reportWindow.document.write(`<!doctype html>
    <html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
        <style>
          body{font:12px Arial,sans-serif;color:#17211b;margin:24px}
          h1{font-size:20px;margin-bottom:4px}
          p{color:#53615a;margin-top:0}
          table{width:100%;border-collapse:collapse;font-size:10px}
          th,td{border:1px solid #cbd5cf;padding:6px;text-align:start;overflow-wrap:anywhere}
          th{background:#e4f3ec}
          @media print{body{margin:10mm} tr{break-inside:avoid}}
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        <p>${escapeHtml(new Date().toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-AE'))} · ${receipts.length}</p>
        <table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>
        <script>window.addEventListener('load',function(){window.focus();window.print();});</script>
      </body>
    </html>`);
  reportWindow.document.close();
}

/**
 * POST a single receipt + compressed image to Google Apps Script Web App.
 * Returns the response JSON. Throws if not configured or request fails.
 */
export async function syncToGoogleWorkspace(
  receiptData: Receipt,
  compressedImageBase64?: string
): Promise<Response> {
  if (!isGoogleSheetsConfigured) {
    throw new Error('Google Apps Script URL not configured. Set VITE_GOOGLE_APPS_SCRIPT_URL.');
  }

  const payload = {
    receipt: receiptData,
    imageBase64: compressedImageBase64 || null,
    syncedAt: new Date().toISOString(),
    source: 'rightplace-scan-app',
  };

  const response = await fetch(GOOGLE_APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Google Workspace sync failed: ${response.statusText}`);
  }
  return response;
}
