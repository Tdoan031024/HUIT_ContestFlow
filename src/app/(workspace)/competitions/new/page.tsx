'use client';

import { AttendanceLocationPicker } from '@/components/attendance-location-picker';

import { userErrorMessage } from '@/lib/user-error';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Notice, PageHeader, SectionCard } from '@/components/ui';

export default function NewCompetitionPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const saved = useRef(false);

  useEffect(() => {
    function hasUnsavedChanges() {
      return !saved.current && formRef.current
        && [...new FormData(formRef.current).values()].some((value) => typeof value === 'string' && value.trim());
    }
    function confirmNavigation(event: MouseEvent) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const target = new URL(link.href);
      if (target.origin !== location.origin || target.pathname === location.pathname || !hasUnsavedChanges()) return;
      if (!window.confirm('Bạn có thay đổi chưa lưu. Bạn muốn rời trang?')) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    function confirmUnload(event: BeforeUnloadEvent) {
      if (!hasUnsavedChanges()) return;
      event.preventDefault();
      event.returnValue = true;
    }
    document.addEventListener('click', confirmNavigation, true);
    window.addEventListener('beforeunload', confirmUnload);
    return () => {
      document.removeEventListener('click', confirmNavigation, true);
      window.removeEventListener('beforeunload', confirmUnload);
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    const form = new FormData(event.currentTarget);
    const start = String(form.get('startsAt') || '');
    const end = String(form.get('endsAt') || '');
    const body = { name: form.get('name'), description: form.get('description'), organizingUnit: form.get('organizingUnit'), location: form.get('location'), latitude: form.get('latitude') ? Number(form.get('latitude')) : null, longitude: form.get('longitude') ? Number(form.get('longitude')) : null, modality: 'ONSITE', startsAt: start ? new Date(start).toISOString() : '', endsAt: end ? new Date(end).toISOString() : '' };
    try {
      const response = await fetch('/api/competitions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Không tạo được cuộc thi.');
      saved.current = true;
      router.push(`/competitions/${result.competition.id}`); router.refresh();
    } catch (reason) { setError(userErrorMessage(reason, 'Có lỗi xảy ra.')); } finally { setBusy(false); }
  }
  return <>
    <PageHeader eyebrow="THIẾT LẬP" title="Tạo cuộc thi mới" description="Khai báo thông tin cuộc thi trước khi thêm thí sinh, tiêu chí và giám khảo." action={<Link href="/competitions" className="button secondary-button">← Danh sách</Link>} />
    <div className="card-grid creation-workspace">
      <SectionCard title="Thông tin cuộc thi" subtitle="Có thể chỉnh sửa sau.">
        {error && <Notice tone="error">{error}</Notice>}
        <form ref={formRef} className="form-stack" onSubmit={submit}>
          <label className="field-label">Tên cuộc thi *<input className="field-input" name="name" required minLength={3} maxLength={180} placeholder="Ví dụ: HUIT Startup 2026" /></label>
          <label className="field-label">Mô tả<textarea className="field-textarea" name="description" maxLength={5000} placeholder="Mục tiêu, đối tượng tham gia và thông tin giới thiệu…" /></label>
          <label className="field-label">Đơn vị tổ chức<input className="field-input" name="organizingUnit" maxLength={180} placeholder="Trường / khoa / đơn vị" /></label>
          <AttendanceLocationPicker venue />
          <div className="form-grid"><label className="field-label">Ngày bắt đầu<input className="field-input" name="startsAt" type="datetime-local" /></label><label className="field-label">Ngày kết thúc<input className="field-input" name="endsAt" type="datetime-local" /></label></div>
          <div className="form-actions"><Link className="button secondary-button" href="/competitions">Hủy</Link><button className="button primary-button" type="submit" disabled={busy}>{busy ? 'Đang tạo…' : 'Tạo cuộc thi'}</button></div>
        </form>
      </SectionCard>
      <SectionCard title="Tiếp theo">
        <div className="quick-links"><div className="quick-link"><span className="quick-icon">1</span><span className="quick-link-copy"><strong>Thêm thí sinh</strong><small>Nhập danh sách dự thi</small></span></div><div className="quick-link"><span className="quick-icon">2</span><span className="quick-link-copy"><strong>Phân công giám khảo</strong><small>Gán giám khảo cho cuộc thi</small></span></div><div className="quick-link"><span className="quick-icon">3</span><span className="quick-link-copy"><strong>Rà soát tiêu chí</strong><small>Tiêu chí và trọng số</small></span></div><div className="quick-link"><span className="quick-icon">4</span><span className="quick-link-copy"><strong>Điều phối chấm</strong><small>Bắt đầu phiên chấm thi</small></span></div></div>
      </SectionCard>
    </div>
  </>;
}
