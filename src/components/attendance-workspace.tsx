'use client';

import { userErrorMessage } from '@/lib/user-error';

import { attendanceScheduleNotice, attendanceTimeToIso, attendanceWindowState, defaultAttendanceInputTime } from '@/lib/attendance-time';
import { AttendanceLocationPicker } from '@/components/attendance-location-picker';

import { useSearchParams } from 'next/navigation';
import { maxAttendanceCustomFields, parseAttendanceCustomFields } from '@/lib/attendance-form';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Icon } from '@/components/icons';
import { Dialog, Notice, PageHeader } from '@/components/ui';

type EventStatus = 'DRAFT' | 'OPEN' | 'CLOSED' | 'COMPLETED' | 'ARCHIVED';
type AttendanceEvent = {
  id: string;
  publicCode: string;
  name: string;
  venue: string;
  eventStartsAt: string;
  eventEndsAt: string;
  checkInStartsAt: string;
  checkInEndsAt: string;
  expectedAttendees: number;
  checkedIn: number;
  failedAttempts: number;
  waiting: number;
  active: number;
  status: EventStatus;
};

const eventStatuses: Record<EventStatus, { label: string; className: string }> = {
  DRAFT: { label: 'Bản nháp', className: 'attendance-status-draft' },
  OPEN: { label: 'Đang mở', className: 'attendance-status-live' },
  CLOSED: { label: 'Đã đóng', className: 'attendance-status-complete' },
  COMPLETED: { label: 'Đã hoàn tất', className: 'attendance-status-complete' },
  ARCHIVED: { label: 'Đã lưu trữ', className: 'attendance-status-complete' },
};

function dateTime(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value));
}

async function responseError(response: Response) {
  const body = await response.json().catch(() => ({}));
  return typeof body.error === 'string' ? body.error : 'Không thể hoàn tất thao tác.';
}

export function AttendanceWorkspace() {
  const [events, setEvents] = useState<AttendanceEvent[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const filterParam = useSearchParams().get('status') ?? '';
  const filter = Object.hasOwn(eventStatuses, filterParam) ? filterParam : 'ALL';
  function setFilter(value: string) {
    window.history.replaceState(null, '', value === 'ALL' ? '/attendance' : `/attendance?status=${encodeURIComponent(value)}`);
  }
  const creatingRef = useRef(false);
  const [creating, setCreating] = useState(false);
  const [draftStart, setDraftStart] = useState('');
  const [draftEnd, setDraftEnd] = useState('');
  const invalidSchedule = Boolean(draftStart && draftEnd && draftEnd <= draftStart);
  function openCreate() {
    setDraftStart(defaultAttendanceInputTime(1, 9));
    setDraftEnd(defaultAttendanceInputTime(1, 17));
    setFormError('');
    setShowCreate(true);
  }
  function closeCreate() {
    if (!creatingRef.current) setShowCreate(false);
  }
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/attendance', { cache: 'no-store' });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(typeof body?.error === 'string' ? body.error : 'Không tải được danh sách sự kiện. Vui lòng thử lại.');
      }
      const data = await response.json() as { events: AttendanceEvent[] };
      if (!Array.isArray(data.events)) throw new Error('Máy chủ trả danh sách sự kiện không hợp lệ.');
      setEvents(data.events);
      setLoaded(true);
    } catch (reason) {
      setError(userErrorMessage(reason, 'Không tải được danh sách sự kiện.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const visibleEvents = useMemo(() => events.filter((event) => {
    const matchesFilter = filter === 'ALL' || event.status === filter;
    return matchesFilter && `${event.name} ${event.venue}`.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi'));
  }), [events, filter, query]);

  const totalCheckedIn = events.reduce((sum, event) => sum + event.checkedIn, 0);
  const totalExpected = events.reduce((sum, event) => sum + event.expectedAttendees, 0);
  const activeEvents = events.filter((event) => attendanceWindowState(event) === 'open').length;
  const totalWaiting = events.reduce((sum, event) => sum + event.waiting, 0);
  const totalFailed = events.reduce((sum, event) => sum + event.failedAttempts, 0);

  async function createEvent(form: FormEvent<HTMLFormElement>) {
    form.preventDefault();
    if (creatingRef.current || invalidSchedule) return;
    setFormError('');
    const formData = new FormData(form.currentTarget);
    const locationRequired = formData.get('locationRequired') === 'on';
    const latitude = String(formData.get('latitude') ?? '').trim();
    const longitude = String(formData.get('longitude') ?? '').trim();
    let customFields;
    try {
      customFields = parseAttendanceCustomFields(String(formData.get('customFieldLabels') ?? ''));
    } catch (reason) {
      setFormError(userErrorMessage(reason, 'Trường bổ sung không hợp lệ.'));
      return;
    }
    const body = {
      name: String(formData.get('name') ?? ''), description: String(formData.get('description') ?? ''), venue: String(formData.get('venue') ?? ''),
      eventStartsAt: attendanceTimeToIso(formData.get('eventStartsAt')), eventEndsAt: attendanceTimeToIso(formData.get('eventEndsAt')),
      checkInStartsAt: attendanceTimeToIso(formData.get('eventStartsAt')), checkInEndsAt: attendanceTimeToIso(formData.get('eventEndsAt')),
      latitude: latitude ? Number(latitude) : null, longitude: longitude ? Number(longitude) : null,
      geofenceRadiusMeters: Number(formData.get('geofenceRadiusMeters') || 150), locationRequired,
      photoRequired: formData.get('photoRequired') === 'on', expectedAttendees: Number(formData.get('expectedAttendees') || 0),
      maxActiveCheckins: Number(formData.get('maxActiveCheckins') || 30), maxQueueSize: Number(formData.get('maxQueueSize') || 5000), customFields,
    };
    if (locationRequired && (!latitude || !longitude)) { setFormError('Chọn vị trí trên bản đồ hoặc tắt xác minh vị trí.'); return; }
    creatingRef.current = true;
    setCreating(true);
    try {
      const response = await fetch('/api/attendance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!response.ok) throw new Error(await responseError(response));
      setShowCreate(false);
      setNotice('Đã tạo sự kiện. Hãy kiểm tra cấu hình rồi mở điểm danh khi sẵn sàng.');
      await load();
    } catch (reason) {
      setFormError(userErrorMessage(reason, 'Không thể tạo sự kiện.'));
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  }

  async function changeStatus(event: AttendanceEvent, action: 'OPEN' | 'CLOSE' | 'COMPLETE' | 'ARCHIVE') {
    if (action === 'ARCHIVE' && !window.confirm(`Lưu trữ sự kiện “${event.name}”?`)) return;
    setBusyId(event.id);
    setError('');
    try {
      const response = await fetch(`/api/attendance/${event.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
      if (!response.ok) throw new Error(await responseError(response));
      setNotice(action === 'OPEN' ? 'Điểm danh đã được mở.' : action === 'CLOSE' ? 'Điểm danh đã đóng.' : action === 'COMPLETE' ? 'Sự kiện đã hoàn tất.' : 'Sự kiện đã lưu trữ.');
      await load();
    } catch (reason) {
      setError(userErrorMessage(reason, 'Không thể cập nhật sự kiện.'));
    } finally {
      setBusyId(null);
    }
  }

  return <div className="attendance-page attendance-index">
    <PageHeader eyebrow="VẬN HÀNH SỰ KIỆN" title="Điểm danh" description="Mở điểm danh, chia sẻ liên kết và theo dõi người tham dự." action={<button className="button primary-button" type="button" onClick={openCreate}><Icon name="plus" size={17} /> Tạo sự kiện</button>} />
    {notice && <Notice tone="success">{notice}</Notice>}
    {error && <Notice tone="error">{error} <button className="text-button" type="button" onClick={() => void load()}>Thử lại</button></Notice>}

    {loaded && <section className="attendance-metrics" aria-label="Tổng quan điểm danh">
      <div className="attendance-metric"><span className="attendance-metric-label">Sự kiện đang mở</span><strong>{activeEvents}</strong><small>Đang tiếp nhận điểm danh</small></div>
      <div className="attendance-metric"><span className="attendance-metric-label">Đã điểm danh</span><strong>{totalCheckedIn.toLocaleString('vi-VN')}<i> / {totalExpected.toLocaleString('vi-VN')}</i></strong><small>Tổng các sự kiện</small></div>
      <div className="attendance-metric"><span className="attendance-metric-label">Đang trong hàng đợi</span><strong>{totalWaiting}</strong><small>Đang chờ đến lượt</small></div>
      <div className="attendance-metric"><span className="attendance-metric-label">Lượt chưa thành công</span><strong>{totalFailed.toLocaleString('vi-VN')}</strong><small>Các lần gửi bị từ chối khi xác minh</small></div>
    </section>}

    <section className="attendance-workspace" aria-labelledby="attendance-events-heading">
      <div className="attendance-section-heading">
        <div><h2 id="attendance-events-heading">Sự kiện</h2><p>{loading ? 'Đang tải…' : loaded ? `${visibleEvents.length} sự kiện phù hợp` : 'Danh sách chưa tải được'}</p></div>
        <div className="attendance-toolbar attendance-list-toolbar">
          <label className="attendance-search"><Icon name="search" size={17} /><span className="sr-only">Tìm sự kiện</span><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm tên hoặc địa điểm" /></label>
          <label className="attendance-filter"><span className="sr-only">Lọc theo trạng thái</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="ALL">Tất cả</option><option value="OPEN">Đã bật điểm danh</option><option value="DRAFT">Bản nháp</option><option value="CLOSED">Đã đóng</option><option value="COMPLETED">Đã hoàn tất</option><option value="ARCHIVED">Đã lưu trữ</option></select></label>
          <button className="button secondary-button small-button" type="button" onClick={() => void load()} disabled={loading}>Tải lại</button>
        </div>
      </div>

      {loading ? <div className="attendance-loading" role="status">Đang tải sự kiện…</div> : !loaded ? null : visibleEvents.length ? <div className="attendance-event-list">
        {visibleEvents.map((event) => {
          const percent = event.expectedAttendees ? Math.min(100, Math.round((event.checkedIn / event.expectedAttendees) * 100)) : 0;
          const scheduleNotice = attendanceScheduleNotice(event);
          const status = scheduleNotice
            ? { label: scheduleNotice, className: 'attendance-status-upcoming' }
            : eventStatuses[event.status];
          const publicUrl = typeof window === 'undefined' ? `/check-in/${event.publicCode}` : `${window.location.origin}/check-in/${event.publicCode}`;
          return <article className="attendance-event-row" key={event.id}>
            <div className="attendance-event-main">
              <div className="attendance-event-titleline"><Link href={{ pathname: `/attendance/${event.id}`, query: filter !== 'ALL' ? { status: filter } : {} }}><h3>{event.name}</h3></Link><span className={`attendance-status ${status.className}`}><i />{status.label}</span></div>
              <p className="attendance-event-venue">{event.venue}</p>
              <div className="attendance-event-meta"><span><Icon name="calendar" size={15} /> {dateTime(event.eventStartsAt)}</span></div>
              {event.status !== 'DRAFT' && <a className="attendance-public-link" href={publicUrl} target="_blank" rel="noreferrer">Mở trang người tham gia <Icon name="arrow" size={14} /></a>}
            </div>
            <div className="attendance-event-progress"><div className="attendance-progress-label"><span>Đã có mặt</span><strong>{event.checkedIn}<i> / {event.expectedAttendees}</i></strong></div><div className="attendance-progress-track" role="progressbar" aria-label="Tiến độ điểm danh" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${percent}% đã điểm danh`}><span style={{ width: `${percent}%` }} /></div><small>{percent}% người tham dự</small></div>
            <div className="attendance-event-queue"><span>Hàng đợi</span><strong>{event.waiting}</strong><small>{event.active} đang xử lý</small></div>
            <div className="attendance-row-actions">
              <Link className="button secondary-button small-button" href={{ pathname: `/attendance/${event.id}`, query: filter !== 'ALL' ? { status: filter } : {} }}>Quản lý sự kiện</Link>
              {event.status === 'DRAFT' || event.status === 'CLOSED' ? <button className="button secondary-button small-button" type="button" onClick={() => void changeStatus(event, 'OPEN')} disabled={busyId === event.id}>{busyId === event.id ? 'Đang mở…' : event.status === 'DRAFT' ? 'Mở điểm danh' : 'Mở lại'}</button> : null}
              {event.status === 'OPEN' ? <button className="button secondary-button small-button" type="button" onClick={() => void changeStatus(event, 'CLOSE')} disabled={busyId === event.id}>Đóng điểm danh</button> : null}
              {event.status === 'CLOSED' ? <button className="button secondary-button small-button" type="button" onClick={() => void changeStatus(event, 'COMPLETE')} disabled={busyId === event.id}>Hoàn tất</button> : null}
            </div>
          </article>;
        })}
      </div> : <div className="attendance-empty"><span className="attendance-empty-mark"><Icon name="calendar" size={22} /></span><h3>{events.length ? 'Không tìm thấy sự kiện' : 'Chưa có sự kiện'}</h3><p>{events.length ? 'Thử từ khóa hoặc trạng thái khác.' : 'Tạo sự kiện để cấu hình thời gian, vị trí và luồng điểm danh.'}</p>{events.length ? <button className="button secondary-button" type="button" onClick={() => { setQuery(''); setFilter('ALL'); searchRef.current?.focus(); }}>Xóa bộ lọc</button> : <button className="button primary-button" type="button" onClick={openCreate}><Icon name="plus" size={17} /> Tạo sự kiện</button>}</div>}
    </section>

    <Dialog open={showCreate} closeOnBackdrop={false} title="Tạo sự kiện" description="Thiết lập sự kiện và điều kiện xác nhận có mặt." onClose={closeCreate} className="attendance-modal" footer={<div className="attendance-form-actions"><button className="button secondary-button" type="button" onClick={closeCreate} disabled={creating}>Hủy</button><button className="button primary-button" type="submit" form="attendance-create-form" disabled={creating || invalidSchedule}>{creating ? 'Đang tạo…' : 'Tạo bản nháp'}</button></div>}>
      {showCreate && <form id="attendance-create-form" className="attendance-create-form" onSubmit={createEvent}>
        <label className="field-label">Tên sự kiện *<input className="field-input" name="name" placeholder="Ví dụ: Hội thảo chuyên đề" maxLength={180} required /></label>
        <label className="field-label">Mô tả<textarea className="field-textarea" name="description" rows={2} maxLength={5000} placeholder="Thông tin hiển thị cho người tham gia" /></label>
        <label className="field-label">Địa điểm *<input className="field-input" name="venue" placeholder="Tòa nhà, phòng hoặc khu vực" maxLength={240} required /></label>
        <div className="attendance-form-pair"><label className="field-label">Bắt đầu (giờ Việt Nam) *<input className="field-input" name="eventStartsAt" type="datetime-local" value={draftStart} onChange={(event) => setDraftStart(event.target.value)} required /></label><label className="field-label">Kết thúc (giờ Việt Nam) *<input className="field-input" name="eventEndsAt" type="datetime-local" value={draftEnd} onChange={(event) => setDraftEnd(event.target.value)} aria-invalid={invalidSchedule} aria-describedby={invalidSchedule ? 'attendance-create-schedule-error' : undefined} required /></label></div>
        {invalidSchedule && <p className="field-help radius-error" id="attendance-create-schedule-error" role="alert">Thời gian kết thúc phải sau thời gian bắt đầu.</p>}
        <AttendanceLocationPicker active={showCreate} />
        <label className="field-label">Số người dự kiến *<input className="field-input" name="expectedAttendees" type="number" min="0" max="100000" defaultValue="120" required /></label>
        <div className="attendance-form-pair"><label className="field-label">Lượt xử lý song song *<input className="field-input" name="maxActiveCheckins" type="number" min="1" max="250" defaultValue="30" required /></label><label className="field-label">Giới hạn hàng đợi *<input className="field-input" name="maxQueueSize" type="number" min="10" max="50000" defaultValue="5000" required /></label></div>
        <label className="field-label">Trường thông tin bổ sung <span className="field-help">Tối đa {maxAttendanceCustomFields} trường. Mỗi dòng: Tên | text/email/tel | required/optional</span><textarea className="field-textarea" name="customFieldLabels" rows={3} maxLength={1200} placeholder={'Lớp | text | required\nEmail liên hệ | email | optional'} /></label>
        <div className="attendance-check-options"><label><input type="checkbox" name="photoRequired" defaultChecked /> Ảnh chụp trực tiếp</label></div>
        {formError && <Notice tone="error">{formError}</Notice>}
      </form>}
    </Dialog>
  </div>;
}
