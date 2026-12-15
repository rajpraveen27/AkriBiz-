import { PayslipRecord, UserAccount } from '../types/hr';

const san = (v: string) => v.replace(/₹/g, 'Rs. ').replace(/[^\x20-\x7E]/g, '-').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

/** Builds a valid PDF 1.4 binary with exact byte offsets for cross-platform viewers. */
export function buildPayslipPdfBytes(p: PayslipRecord, u: UserAccount): Uint8Array {
  const hr = '-----------------------------------------------------------------------';
  const row = (l: string, a: string, b = false) => ({ text: `  ${l.padEnd(40, ' ')} ${a}`, size: 10, bold: b });
  const lines: { text: string; size: number; bold?: boolean }[] = [
    { text: 'AKRIBIZ BUSINESS SOLUTION - PAYSLIP STATEMENT (DEMO DATA)', size: 13, bold: true },
    { text: `Navision Document No: ${p.navisionDocNo}`, size: 10 },
    { text: `Pay Period: ${p.monthLabel}   |   Pay Date: ${p.payDate}`, size: 10 },
    { text: hr, size: 10 },
    { text: `Employee Name: ${u.fullName} (${u.employeeId})`, size: 11, bold: true },
    { text: `Branch: ${u.branch}   |   Department: ${u.department}`, size: 10 },
    { text: `Designation: ${u.designation}`, size: 10 },
    { text: hr, size: 10 },
    { text: 'EARNINGS (Read-only from Dynamics NAV Demo)', size: 11, bold: true },
    ...p.earnings.map((e) => row(e.label, e.amountFormatted)),
    row('Gross Earnings', p.grossPayFormatted, true),
    { text: ' ', size: 8 },
    { text: 'DEDUCTIONS', size: 11, bold: true },
    ...p.deductions.map((d) => row(d.label, d.amountFormatted)),
    row('Total Deductions', p.totalDeductionsFormatted, true),
    { text: hr, size: 10 },
    { text: `NET PAYABLE: ${p.netPayFormatted}`, size: 13, bold: true },
    { text: ' ', size: 8 },
    { text: p.remarks, size: 9 },
  ];

  let y = 760;
  const cmds = ['BT'];
  for (const l of lines) {
    cmds.push(`${l.bold ? '/F2' : '/F1'} ${l.size} Tf`, `1 0 0 1 48 ${y} Tm`, `(${san(l.text)}) Tj`);
    y -= l.size + 8;
  }
  cmds.push('ET');
  const body = cmds.join('\n');
  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${body.length} >>\nstream\n${body}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const o of objs) { offsets.push(pdf.length); pdf += o; }
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.slice(1).map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return bytes;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename, rel: 'noopener' });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const downloadPayslipPdf = (p: PayslipRecord, u: UserAccount): void =>
  triggerBlobDownload(new Blob([buildPayslipPdfBytes(p, u).buffer as ArrayBuffer], { type: 'application/pdf' }), `Akribiz-Payslip-${p.monthCode}-${u.employeeId}.pdf`);

const esc = (v: string | number | boolean) => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const buildCsvContent = (headers: string[], rows: (string | number | boolean)[][]): string =>
  [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');

export const downloadCsvFile = (filename: string, headers: string[], rows: (string | number | boolean)[][]): void =>
  triggerBlobDownload(new Blob([buildCsvContent(headers, rows)], { type: 'text/csv;charset=utf-8;' }), filename);
