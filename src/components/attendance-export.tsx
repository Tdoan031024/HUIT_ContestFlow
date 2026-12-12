'use client';

import { useEffect, useState } from 'react';
import { ReportColumns } from './report-columns';
import { defaultColumns, selectColumns, type ColumnChoice } from '@/lib/report-columns';
import { Dialog } from './ui';
import { combinedSheet, reportCsv, type Report } from '@/lib/attendance-report';
import './attendance-export.css';

const pageSize = 20;
export function AttendanceExport({ eventId, query, disabled }: { eventId: string; query: string; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="button secondary-button small-button" type="button" disabled={disabled} onClick={() => setOpen(true)}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 10v10"/>
      </svg>
      Xem trước và xuất
    </button>
    {open && <Preview eventId={eventId} query={query} close={() => setOpen(false)} />}
  </>;
}

function Preview({ eventId, query, close }: { eventId: string; query: string; close: () => void }) {
  const [report, setReport] = useState<Report>();
  const [settings, setSettings] = useState<ColumnChoice[][]>([]);
  const [sheet, setSheet] = useState(0);
  const [page, setPage] = useState(0);
  const [csv, setCsv] = useState(false);
  const [version, refresh] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setReport(undefined); setError(''); setPage(0);
    fetch('/api/attendance/' + eventId + '/records?format=report&q=' + encodeURIComponent(query),
      { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        const result = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok || !result.sheets) { setError(result.error || 'Không tải được báo cáo.'); return; }
        const data: Report = result;
        const headers = data.sheets.map(s => s.headers);
        const schema = [...headers, [...headers[0], ...headers[1].slice(3)]];
        setSettings(previous => previous.length && previous.every((cols, i) =>
          cols.length === schema[i].length && cols.every(c => c.original === schema[i][c.source]))
          ? previous : schema.map(defaultColumns));
        setReport(data);
      }).catch(() => { if (!controller.signal.aborted) setError('Không tải được dữ liệu. Hãy kiểm tra kết nối và thử lại.'); });
    return () => controller.abort();
  }, [eventId, query, version]);

  async function download() {
    if (!report || saving || !canExport) return;
    setSaving(true); setError('');
    try {
      let blob: Blob;
      if (csv) blob = new Blob([reportCsv(report, settings[2])], { type: 'text/csv;charset=utf-8' });
      else {
        const [{ attendanceXlsx }, image] = await Promise.all([import('@/lib/attendance-xlsx'), fetch('/brand/huit-logo.jpg')]);
        if (!image.ok) throw new Error();
        const bytes = await attendanceXlsx(report, await image.arrayBuffer(), settings);
        blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'Diem-danh-' + report.name.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 70) + (csv ? '.csv' : '.xlsx');
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch { setError('Không tạo được file. Hãy thử lại hoặc chọn định dạng khác.'); }
    finally { setSaving(false); }
  }

  const start = page * pageSize;
  const total = report?.total ?? 0;
  const end = Math.min(start + pageSize, total);
  const current = csv ? 2 : sheet;
  const choices = settings[current] ?? [];
  const canExport = csv ? choices.some(c => c.enabled) : settings.slice(0, 2).some(cols => cols.some(c => c.enabled));
  const source = report && (csv ? combinedSheet({ ...report, sheets: report.sheets.map(s => ({ ...s, rows: s.rows.slice(start, end) })) })
    : { headers: report.sheets[sheet].headers, rows: report.sheets[sheet].rows.slice(start, end) });
  const view = source && selectColumns(source, choices);
  return <Dialog open title="Xem trước báo cáo" className="attendance-modal report-modal"
    description={report?.name} onClose={() => { if (!saving) close(); }}
    footer={<div className="report-footer">
      <select className="field-select" aria-label="Định dạng tải xuống" value={csv ? 'csv' : 'xlsx'} disabled={saving}
        onChange={e => setCsv(e.target.value === 'csv')}>
        <option value="xlsx">Excel (.xlsx)</option><option value="csv">CSV (.csv)</option>
      </select>
      <button className="button primary-button" type="button" disabled={!total || saving || !canExport} onClick={download}>
        {saving ? 'Đang tạo file…' : csv ? 'Tải CSV' : 'Tải Excel'}
      </button>
    </div>}>
    <div className="report-body">
      {error && <div role="alert">{error} <button className="text-button" type="button" onClick={() => refresh(version + 1)}>Thử lại</button></div>}
      {!report && !error && <p role="status">Đang tải danh sách điểm danh…</p>}
      {report && view && source && <>
        <div className="report-scope">
          <span>{query ? 'Kết quả cho “' + report.query + '”' : 'Toàn bộ sự kiện'} · {report.created} (giờ Việt Nam)</span>
          <button className="text-button" type="button" disabled={saving} onClick={() => refresh(version + 1)}>Cập nhật</button>
        </div>
        <div className="report-metrics">
          <div>Tổng số<strong>{total}</strong></div>
          <div>Hợp lệ<strong>{total - report.manual}</strong></div>
          <div>Ngoại lệ<strong>{report.manual}</strong></div>
        </div>
        {csv ? <p>CSV gộp hai bảng thành một, không giữ màu và định dạng Excel.</p> :
          <div className="report-tabs">{report.sheets.map((s,i) =>
            <button type="button" key={s.name} aria-pressed={sheet === i} onClick={() => setSheet(i)}>{s.name}{settings[i]?.some(c => c.enabled) ? '' : ' (đã ẩn)'}</button>)}</div>}
        <ReportColumns headers={source.headers} choices={choices} csv={csv} saving={saving}
          change={next => setSettings(prev => prev.map((cols,i) => i === current ? next : cols))}/>
        {!view.headers.length ? <p role="status">{canExport ? 'Sheet này sẽ không có trong file Excel.' : 'Hãy chọn ít nhất một cột để tải file.'}</p> : !total ? <p>Không có lượt điểm danh để xuất.</p> : <>
          <small className="report-swipe">Vuốt ngang để xem thêm cột</small>
          <div className="report-scroll" key={[sheet, csv, page].join('-')} tabIndex={0} role="region" aria-label="Bảng xem trước">
            <table><thead><tr>{view.headers.map((h,i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
              <tbody>{view.rows.map((row,i) => <tr key={i}>{row.map((v,j) =>
                <td key={j}>{(csv || sheet === 0) && view.sources[j] === report.sheets[0].headers.length - 1
                  ? <span className={v === 'Hợp lệ' ? 'report-valid' : 'report-manual'}>{v}</span> : v ?? '—'}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <div className="report-scope">
            <span>{start + 1}–{end} / {total} · File gồm đủ {total} lượt</span>
            {total > pageSize && <div><button type="button" className="text-button" disabled={!page} onClick={() => setPage(page - 1)}>Trước</button>
              <button type="button" className="text-button" disabled={end === total} onClick={() => setPage(page + 1)}>Sau</button></div>}
          </div>
          {(csv || sheet === 1) && <small>Khoảng cách tính theo ghim hiện tại. Dấu — biểu thị dữ liệu chưa có.</small>}
        </>}
      </>}
    </div>
  </Dialog>;
}
