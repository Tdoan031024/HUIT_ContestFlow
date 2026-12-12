import type { Report } from './attendance-report';
import type { Fill } from 'exceljs';

const fill = (argb: string): Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });

export async function attendanceXlsx(report: Report, logo: ArrayBuffer) {
  const { default: ExcelJS } = await import('exceljs');
  const book = new ExcelJS.Workbook();
  const image = book.addImage({ buffer: logo, extension: 'jpeg' });
  book.creator = 'HUIT ContestFlow';
  for (const [index, table] of report.sheets.entries()) {
    const sheet = book.addWorksheet(table.name, {
      views: [{ state: 'frozen', xSplit: 2, ySplit: 4, showGridLines: false }],
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0,
        printTitlesRow: '1:4', margins: { top: .4, bottom: .5, left: .25, right: .25, header: .2, footer: .2 } },
      headerFooter: { oddFooter: '&LHUIT ContestFlow&RTrang &P / &N' },
    });
    const count = table.headers.length;
    const widths = table.headers.map((title, i) => i === 0 ? 10 : Math.min(42, Math.max(16, title.length + 6)));
    for (const row of table.rows) row.forEach((v, i) => {
      if (i) widths[i] = Math.max(widths[i], Math.min(44, String(v ?? '').length * 1.15 + 3));
    });
    widths.forEach((width, i) => { sheet.getColumn(i + 1).width = width; });
    sheet.mergeCells('A1:A2');
    sheet.addImage(image, 'A1:A2');
    const titles = [report.name, table.name + '   •   ' + report.created + ' (giờ Việt Nam)' + (report.query ? '   •   Lọc theo “' + report.query + '”' : ''),
      'Tổng số: ' + report.total + '      |      Hợp lệ: ' + (report.total - report.manual) + '      |      Ngoại lệ: ' + report.manual];
    titles.forEach((title, i) => {
      sheet.mergeCells(i + 1, 2, i + 1, count);
      const cell = sheet.getCell(i + 1, 2);
      cell.value = title;
      cell.font = { name: 'Arial', size: i ? 11 : 15, bold: i !== 1, color: { argb: 'FF163A61' } };
      cell.alignment = { vertical: 'middle', indent: 1, wrapText: true };
      cell.fill = fill(i === 2 ? 'FFE7F2FF' : 'FFF6FAFF');
      sheet.getRow(i + 1).height = i === 0 ? 32 : 23;
      if (title.length > (i ? 105 : 80)) cell.alignment = { vertical: 'middle', indent: 1, shrinkToFit: true };
    });
    const header = sheet.getRow(4);
    header.values = table.headers;
    header.height = Math.max(...table.headers.map((h,i) => Math.ceil(h.length / (widths[i] - 5)))) * 17 + 12;
    header.eachCell(cell => {
      cell.fill = fill('FF173E69');
      cell.font = { name: 'Arial', bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    });
    sheet.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + table.rows.length, column: count } };
    table.rows.forEach((data, n) => {
      const row = sheet.addRow(data);
      row.height = Math.min(400, 8 + 16 * Math.max(...data.map((v,i) => String(v ?? '').split('\n').reduce((sum,s) => sum + Math.max(1,Math.ceil(s.length / (widths[i] * .85))),0))));
      const band = fill(n % 2 ? 'FFEFF6FF' : 'FFFFFFFF');
      row.eachCell({ includeEmpty: true }, (cell, col) => {
        const status = !index && col === count;
        const valid = cell.value === 'Hợp lệ';
        cell.fill = status ? fill(valid ? 'FFDCFCE7' : 'FFFFEDD5') : band;
        cell.font = { name: 'Arial', size: 10, bold: status, color: { argb: status ? valid ? 'FF166534' : 'FF9A3412' : 'FF203750' } };
        cell.alignment = { vertical: 'middle', horizontal: status || col === 1 ? 'center' : 'left', wrapText: true };
        if (!index && col === count - 1) {
          const [d,m,y,h,min,s] = String(cell.value).split(/[ /:]/).map(Number);
          cell.value = new Date(Date.UTC(y,m-1,d,h,min,s));
          cell.numFmt = 'dd/mm/yyyy hh:mm:ss';
        } else if (typeof cell.value === 'string') cell.numFmt = '@';
      });
    });
  }
  return new Uint8Array(await book.xlsx.writeBuffer());
}
