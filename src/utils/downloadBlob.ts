export function downloadBlob(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = value == null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Unduh baris-baris data sebagai file CSV (UTF-8 dengan BOM supaya terbaca benar di Excel). */
export function downloadCsv(rows: (string | number | null | undefined)[][], filename: string): void {
  const xlsx = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  downloadBlob(new Blob(['\uFEFF' + xlsx], { type: 'text/xlsx;charset=utf-8' }), filename);
}
