import { selectColumns, type ColumnChoice } from './report-columns';
import { haversineMeters } from './attendance-range';

type Cell = string | number | null;
type Entry = {
  fullName: string; studentId: string | null; email: string | null; organization: string | null;
  checkedInAt: Date; latitude: unknown; longitude: unknown; locationAccuracyMeters: unknown;
  manualOverride: boolean; overrideReason: string | null; photoKey: string | null; customAnswers: unknown;
};
type EventInfo = { name: string; latitude: unknown; longitude: unknown; customFields: unknown };

export function reportTime(time: Date) {
  const iso = new Date(time.getTime() + 7 * 3600000).toISOString();
  return iso.slice(0, 10).split('-').reverse().join('/') + ' ' + iso.slice(11, 19);
}

export function attendanceReport(event: EventInfo, entries: Entry[], query: string) {
  const fields = Array.isArray(event.customFields) ? event.customFields as { key: string; label: string }[] : [];
  const sheets = [
    { name: 'Danh sách điểm danh', headers: ['STT', 'Họ và tên', 'MSSV', 'Lớp / Đơn vị', 'Email', ...fields.map(f => f.label), 'Thời gian (VN)', 'Trạng thái'], rows: [] as Cell[][] },
    { name: 'Chi tiết xác minh', headers: ['STT', 'Họ và tên', 'MSSV', 'Vĩ độ', 'Kinh độ', 'Sai số GPS (m)', 'Khoảng cách (m)', 'Ảnh xác minh', 'Lý do ngoại lệ'], rows: [] as Cell[][] },
  ];
  let manual = 0;
  entries.forEach((row, i) => {
    const common = [i + 1, row.fullName, row.studentId];
    const answers = row.customAnswers as Record<string, unknown> | null;
    const lat = row.latitude == null ? null : Number(row.latitude);
    const lon = row.longitude == null ? null : Number(row.longitude);
    const distance = lat != null && lon != null && event.latitude != null && event.longitude != null
      ? Math.round(haversineMeters(Number(event.latitude), Number(event.longitude), lat, lon) * 10) / 10 : null;
    if (row.manualOverride) manual++;
    sheets[0].rows.push([...common, row.organization, row.email, ...fields.map(f => String(answers?.[f.key] ?? '')),
      reportTime(row.checkedInAt), row.manualOverride ? 'Ngoại lệ' : 'Hợp lệ']);
    sheets[1].rows.push([...common, lat, lon, row.locationAccuracyMeters == null ? null : Number(row.locationAccuracyMeters),
      distance, row.photoKey ? 'Có ảnh' : 'Không có ảnh', row.overrideReason]);
  });
  return { name: event.name, query, manual, total: entries.length, sheets, created: reportTime(new Date()) };
}
export type Report = ReturnType<typeof attendanceReport>;

export function combinedSheet(report: Report) {
  const [list, details] = report.sheets;
  return {
    headers: [...list.headers, ...details.headers.slice(3)],
    rows: list.rows.map((row, i) => [...row, ...details.rows[i].slice(3)]),
  };
}

export function reportCsv(report: Report, choices?: ColumnChoice[]) {
  const combined = combinedSheet(report);
  const sheet = choices ? selectColumns(combined, choices) : combined;
  const quote = (cell: Cell) => {
    const text = String(cell ?? '');
    const safe = typeof cell === 'string' && /^\s*[=+@-]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return '\uFEFF' + [sheet.headers, ...sheet.rows].map(row => row.map(quote).join(',')).join('\r\n');
}
