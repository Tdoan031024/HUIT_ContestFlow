type ExportRow = {
  rank: number | null;
  entryCode: string;
  contestant: string;
  organization: string | null;
  outcome: 'PASS' | 'FAIL';
  totalScore: number | null;
  submittedCount: number;
  requiredCount: number;
  judges: { judge: string; score: number | null; details?: { criterionId: string; criterion: string; displayValue: string }[] }[];
};

const formats = ['xlsx', 'csv', 'tsv', 'json', 'html'] as const;
type ExportFormat = typeof formats[number];
type Cell = string | number | null;

export function isResultExportFormat(value: string): value is ExportFormat {
  return formats.some((format) => format === value);
}

function resultTable(rows: ExportRow[], competitionName: string): Cell[][] {
  const judgeNames = [...new Set(rows.flatMap((row) => row.judges.map((judge) => judge.judge)))].sort((a, b) => a.localeCompare(b, 'vi'));
  const criteria = [...new Map(rows.flatMap((row) => row.judges.flatMap((judge) => judge.details ?? [])).map((detail) => [detail.criterionId, detail])).values()];
  return [
    ['Cuộc thi', 'Hạng', 'Mã dự thi', 'Tên thí sinh', 'Đơn vị', 'Điều kiện', 'Điểm tổng', 'Số phiếu', 'Số phiếu yêu cầu', 'Trạng thái phiếu', ...judgeNames.map((name) => `Tổng · ${name}`), ...judgeNames.flatMap((judge) => criteria.map((criterion) => `${judge} · ${criterion.criterion}`))],
    ...rows.map((row) => [
      competitionName, row.rank, row.entryCode, row.contestant, row.organization, row.outcome === 'PASS' ? 'Đạt' : 'Không đạt', row.totalScore,
      row.submittedCount, row.requiredCount,
      row.submittedCount >= row.requiredCount ? 'Đủ phiếu' : `Thiếu ${row.requiredCount - row.submittedCount}`,
      ...judgeNames.map((name) => row.judges.find((judge) => judge.judge === name)?.score ?? ''),
      ...judgeNames.flatMap((judgeName) => criteria.map((criterion) => row.judges.find((judge) => judge.judge === judgeName)?.details?.find((detail) => detail.criterionId === criterion.criterionId)?.displayValue ?? '')),
    ]),
  ];
}

function escapeCell(value: Cell) {
  const raw = String(value ?? '');
  const safe = typeof value === 'string' && /^(?:\s*[=+@-]|[\t\r\n])/.test(raw) ? "'" + raw : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function escapeHtml(value: Cell) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export async function resultExportResponse(rows: ExportRow[], name: string, format: ExportFormat) {
  const [columns, ...data] = resultTable(rows, name);
  const headers = {
    'cache-control': 'private, no-store',
    'content-disposition': 'attachment; filename="contestflow-results.' + format + '"',
    'x-content-type-options': 'nosniff',
  };

  if (format === 'xlsx') {
    const { default: ExcelJS } = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Kết quả', { views: [{ state: 'frozen', ySplit: 1 }] });
    sheet.addRows([columns, ...data]);
    sheet.getRow(1).font = { bold: true };
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
    sheet.columns.forEach((column, index) => { column.width = Math.min(44, Math.max(14, String(columns[index]).length + 4)); });
    const bytes = new Uint8Array(await workbook.xlsx.writeBuffer());
    return new Response(bytes, { headers: { ...headers, 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });
  }

  if (format === 'json') {
    return new Response(JSON.stringify({ competition: name, columns, rows: data }, null, 2), { headers: { ...headers, 'content-type': 'application/json; charset=utf-8' } });
  }

  if (format === 'html') {
    const head = columns.map((value) => '<th scope="col">' + escapeHtml(value) + '</th>').join('');
    const body = data.map((row) => '<tr>' + row.map((value) => '<td>' + escapeHtml(value) + '</td>').join('') + '</tr>').join('');
    const html = '<!doctype html><html lang="vi"><meta charset="utf-8"><title>Kết quả cuộc thi</title>'
      + '<style>body{font:14px system-ui;margin:24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:6px;text-align:left;overflow-wrap:anywhere}th{background:#f3f4f6}@media print{@page{size:landscape}thead{display:table-header-group}tr{break-inside:avoid}}</style>'
      + '<h1>Kết quả · ' + escapeHtml(name) + '</h1><table><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></html>';
    return new Response(html, { headers: { ...headers, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } });
  }

  const delimiter = format === 'csv' ? ',' : '\t';
  const text = [columns, ...data].map((row) => row.map(escapeCell).join(delimiter)).join('\r\n');
  const type = format === 'csv' ? 'text/csv' : 'text/tab-separated-values';
  return new Response('\uFEFF' + text, { headers: { ...headers, 'content-type': type + '; charset=utf-8' } });
}
