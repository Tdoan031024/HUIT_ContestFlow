import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
import { attendanceXlsx } from '../src/lib/attendance-xlsx.ts';

test('Excel điểm danh giữ số 0, ngày giờ, bộ lọc, logo và bố cục in ở hai sheet', async () => {
  const logo = await readFile(new URL('../public/brand/huit-logo.jpg', import.meta.url));
  const bytes = await attendanceXlsx({
    name: 'Sự kiện', query: '', total: 1, manual: 0, created: '13/12/2026 01:30:00',
    sheets: [
      { name: 'Danh sách điểm danh', headers: ['STT','Họ tên','MSSV','Điện thoại','Thời gian','Trạng thái'],
        rows: [[1,'An','0012','0900123456','13/12/2026 01:30:00','Hợp lệ']] },
      { name: 'Chi tiết xác minh', headers: ['STT','Họ tên','MSSV','Lý do'], rows: [[1,'An','0012',null]] },
    ],
  }, logo);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  assert.equal(book.worksheets.length, 2);
  for (const sheet of book.worksheets) {
    assert.equal(sheet.views[0].ySplit, 4);
    assert.equal(sheet.pageSetup.orientation, 'landscape');
    assert.equal(sheet.pageSetup.paperSize, 9);
    assert.equal(sheet.getImages().length, 1);
    assert.ok(sheet.autoFilter);
    assert.equal(sheet.getCell('C5').value, '0012');
  }
  assert.equal(book.worksheets[0].getCell('D5').value, '0900123456');
  assert.equal(book.worksheets[0].getCell('E5').value.toISOString(), '2026-12-13T01:30:00.000Z');
});

test('Đổi vị trí cột ngày, ẩn thông tin và bỏ sheet trống', async () => {
  const { defaultColumns } = await import('../src/lib/report-columns.ts');
  const logo = await readFile(new URL('../public/brand/huit-logo.jpg', import.meta.url));
  const headers = ['STT','Họ tên','MSSV','Thời gian','Trạng thái'];
  const columns = defaultColumns(headers);
  const report = {
    name: 'Hội thảo', query: '', total: 1, manual: 0, created: '13/12/2026 01:30:00',
    sheets: [
      { name: 'Danh sách', headers, rows: [[1,'An','0012','13/12/2026 01:30:00','Hợp lệ']] },
      { name: 'Chi tiết', headers: ['STT','GPS'], rows: [[1,123]] },
    ],
  };
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await attendanceXlsx(report, logo, [[columns[3],columns[4],{...columns[2],label:'Mã SV'}],[]]));
  assert.equal(book.worksheets.length, 1);
  const sheet = book.worksheets[0];
  assert.equal(sheet.getCell('A5').value.toISOString(), '2026-12-13T01:30:00.000Z');
  assert.equal(sheet.getCell('B5').fill.fgColor.argb, 'FFDCFCE7');
  assert.equal(sheet.getCell('C4').value, 'Mã SV');
  assert.equal(sheet.getCell('C5').value, '0012');
  assert.equal(sheet.columnCount, 3);
  await book.xlsx.load(await attendanceXlsx(report, logo, [[],[defaultColumns(['STT','GPS'])[1]]]));
  assert.equal(book.worksheets[0].getCell('A5').value, 123);
  assert.equal(book.worksheets[0].columnCount, 1);
});
