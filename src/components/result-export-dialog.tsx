'use client';

import { useState, type FormEvent } from 'react';
import { Dialog, Notice } from '@/components/ui';
import { userErrorMessage } from '@/lib/user-error';

export function ResultExportDialog({ competitionId }: { competitionId: string }) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState('xlsx');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function download(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/competitions/${competitionId}/results?format=${format}`);
      if (!response.ok || !response.headers.get('content-disposition')?.startsWith('attachment;')) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || 'Không tải được tệp kết quả. Vui lòng thử lại.');
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = `contestflow-results.${format}`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setOpen(false);
    } catch (reason) {
      setError(userErrorMessage(reason, 'Không tải được tệp kết quả. Vui lòng thử lại.'));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button className="button secondary-button small-button" type="button" onClick={() => { setError(''); setOpen(true); }}>↓ Xuất kết quả</button>
    <Dialog open={open} title="Xuất kết quả" description="Tải toàn bộ kết quả đã công bố của cuộc thi." onClose={() => { if (!busy) setOpen(false); }}>
      <form className="form-stack" onSubmit={download} aria-busy={busy}>
        {error && <Notice tone="error">{error}</Notice>}
        <label className="field-label">Định dạng tệp
          <select className="field-input" value={format} disabled={busy} onChange={(event) => setFormat(event.target.value)}>
            <option value="xlsx">Excel (.xlsx)</option>
            <option value="csv">CSV (.csv)</option>
            <option value="tsv">Văn bản phân tách bằng tab (.tsv)</option>
            <option value="json">Dữ liệu JSON (.json)</option>
            <option value="html">Trang in (.html)</option>
          </select>
        </label>
        {format === 'html' && <p className="field-help">Mở tệp bằng trình duyệt, rồi chọn In → Lưu dưới dạng PDF.</p>}
        <div className="form-actions">
          <button className="button secondary-button" type="button" disabled={busy} onClick={() => setOpen(false)}>Hủy</button>
          <button className="button primary-button" type="submit" disabled={busy}>{busy ? 'Đang tạo tệp…' : 'Tải xuống'}</button>
        </div>
      </form>
    </Dialog>
  </>;
}
