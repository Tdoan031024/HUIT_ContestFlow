'use client';

import { AttendanceHeader } from '@/components/attendance-header';
import { locationLifetimeMs } from '@/lib/attendance-range';
import { attendanceWindowState } from '@/lib/attendance-time';
import { attendanceFieldError, maxAttendanceCustomAnswerLength } from '@/lib/attendance-form';
import { userErrorMessage } from '@/lib/user-error';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AttendancePermission, type Access } from './attendance-permission';
import { Icon } from '@/components/icons';

type ParticipantEvent = {
  code: string; name: string; description: string | null; venue: string;
  eventStartsAt: string; eventEndsAt: string; checkInStartsAt: string; checkInEndsAt: string; status: string;
  locationRequired: boolean; photoRequired: boolean;
  customFields: Array<{ key: string; label: string; required: boolean; type: 'text' | 'email' | 'tel' }>;
};
type QueueStatus = 'NONE' | 'WAITING' | 'ACTIVE' | 'CHECKED_IN' | 'EXPIRED';
type Location = { latitude: number; longitude: number; accuracy: number; capturedAt: string };

type RequestFailure = Error & { code?: string; status?: number };

async function errorText(response: Response) {
  const data = await response.json().catch(() => ({}));
  const failure = new Error(typeof data.error === 'string' ? data.error : 'Không thể hoàn tất yêu cầu.') as RequestFailure;
  failure.code = typeof data.code === 'string' ? data.code : undefined;
  failure.status = response.status;
  return failure;
}

const eventTime = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
});

function dateTime(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value));
}

export function AttendanceParticipant({ event, initialTime }: { event: ParticipantEvent; initialTime: number }) {
  const [status, setStatus] = useState<QueueStatus>('NONE');
  const [position, setPosition] = useState<number | null>(null);
  const [activeUntil, setActiveUntil] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [checkedInAt, setCheckedInAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errorHint, setErrorHint] = useState('');
  const [queueReady, setQueueReady] = useState(false);
  const [queueError, setQueueError] = useState('');
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [offline, setOffline] = useState(false);
  const [location, setLocation] = useState<Location | null>(null);
  const [range, setRange] = useState<{ code: string; message: string } | null>(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [locationError, setLocationError] = useState('');
  const [facing, setFacing] = useState<'user' | 'environment'>('environment');
  const cameraRequest = useRef(0);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [stream, setStream] = useState<MediaStream | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const idempotencyRef = useRef<string | null>(null);
  const expiryCheckRef = useRef<string | null>(null);
  const pollDelayRef = useRef(5000);

  const [now, setNow] = useState(initialTime);
  const stale = location && Math.abs(now - Date.parse(location.capturedAt)) > locationLifetimeMs;
  const [identityError, setIdentityError] = useState(false);
  const windowState = attendanceWindowState(event, now);
  const accepting = windowState === 'open';
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync(); window.addEventListener('online', sync); window.addEventListener('offline', sync);
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync); };
  }, []);

  useEffect(() => {
    if (!stream || !videoRef.current) return;
    videoRef.current.srcObject = stream;
    void videoRef.current.play().catch(() => undefined);
  }, [stream]);

  useEffect(() => () => { stream?.getTracks().forEach((track) => track.stop()); if (photoPreview) URL.revokeObjectURL(photoPreview); }, [stream, photoPreview]);

  useEffect(() => {
    if ((!accepting || status !== 'ACTIVE') && stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  }, [accepting, status, stream]);



  const refreshQueue = useCallback(async (signal: AbortSignal) => {
    const response = await fetch(`/api/public/attendance/${event.code}/queue`, { cache: 'no-store', signal });
    if (!response.ok) throw await errorText(response);
    const data = await response.json() as { status: QueueStatus; position?: number | null; activeUntil?: string | null; checkedInAt?: string | null };
    signal.throwIfAborted();
    setStatus(data.status);
    setPosition(data.position ?? null);
    setActiveUntil(data.activeUntil ?? null);
    setCheckedInAt(data.checkedInAt ?? null);
    return data.status;
  }, [event.code]);

  const refreshQueueNow = useCallback(async () => {
    if (offline || busy) return;
    const controller = new AbortController();
    try {
      await refreshQueue(controller.signal);
      setQueueError('');
    } catch {
      if (!controller.signal.aborted) setQueueError('Không thể kiểm tra hạn lượt. Hãy thử lại khi có mạng.');
    }
  }, [busy, offline, refreshQueue]);

  useEffect(() => {
    if (queueReady || offline) return;
    const controller = new AbortController();
    void refreshQueue(controller.signal).then(() => setQueueReady(true)).catch(() => {
      if (!controller.signal.aborted) setQueueError('Không kiểm tra được lượt điểm danh. Vui lòng thử lại.');
    });
    return () => controller.abort();
  }, [offline, queueReady, refreshQueue, restoreAttempt]);

  useEffect(() => {
    if (busy || offline || (status !== 'WAITING' && status !== 'ACTIVE')) return;
    let timer = 0;
    const controller = new AbortController();
    const poll = async () => {
      try {
        const next = await refreshQueue(controller.signal);
        pollDelayRef.current = next === 'WAITING' ? Math.min(15_000, pollDelayRef.current + 1500) : 10_000;
      } catch {
        if (controller.signal.aborted) return;
        pollDelayRef.current = Math.min(20_000, pollDelayRef.current + 3000);
      }
      if (!controller.signal.aborted) timer = window.setTimeout(poll, pollDelayRef.current + Math.random() * 700);
    };
    timer = window.setTimeout(poll, status === 'ACTIVE' ? 10_000 : pollDelayRef.current + Math.random() * 700);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [busy, offline, refreshQueue, status]);

  useEffect(() => {
    if (status !== 'ACTIVE' || !activeUntil) return;
    const update = () => {
      const remaining = Math.max(0, Math.floor((new Date(activeUntil).getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0 && expiryCheckRef.current !== activeUntil) {
        expiryCheckRef.current = activeUntil;
        void refreshQueueNow();
      }
    };
    update(); const timer = window.setInterval(update, 1000); return () => window.clearInterval(timer);
  }, [status, activeUntil, refreshQueueNow]);

  async function joinQueue() {
    setBusy(true); setError(''); setErrorHint('');
    try {
      const response = await fetch(`/api/public/attendance/${event.code}/queue`, { method: 'POST' });
      if (!response.ok) throw await errorText(response);
      const data = await response.json() as { status: QueueStatus; activeUntil?: string | null };
      setStatus(data.status);
      setActiveUntil(data.activeUntil ?? null);
      pollDelayRef.current = 5000;
    } catch (reason) { setError(userErrorMessage(reason, 'Không vào được hàng đợi.')); }
    finally { setBusy(false); }
  }

  const [access, setAccess] = useState<Access | null>(null);
  const gpsRequest = useRef(0);
  useEffect(() => () => { cameraRequest.current++; gpsRequest.current++; }, []);
  const cameraAllowed = useRef(false);
  const active = accepting && status === 'ACTIVE';

  function closeAccess() {
    gpsRequest.current++;
    cameraRequest.current++;
    setAccess(null);
    setLocationBusy(false);
    setCameraBusy(false);
  }

  useEffect(() => {
    if (!active) { closeAccess(); return; }
    let cancelled = false;
    const initial = gpsRequest.current;
    async function prepare() {
      try {
        const camera = event.photoRequired && await navigator.permissions?.query({ name: 'camera' as PermissionName });
        if (!cancelled && camera) cameraAllowed.current = camera.state === 'granted';
      } catch { /* Older Safari versions do not support this permission query. */ }
    }
    void prepare();
    if (event.locationRequired) {
      const fallback = () => {
        if (!cancelled && initial === gpsRequest.current) setAccess('location');
      };
      const timer = window.setTimeout(() => {
        fallback();
        cancelled = true;
      }, 1200);
      void (async () => {
        try {
          const state = await navigator.permissions?.query({ name: 'geolocation' });
          if (cancelled || initial !== gpsRequest.current) return;
          if (state?.state === 'granted') locate();
          else {
            if (state?.state === 'denied') setLocationError('Quyền vị trí đang bị chặn.');
            fallback();
          }
        } catch { fallback(); }
        finally { window.clearTimeout(timer); }
      })();
      return () => { cancelled = true; window.clearTimeout(timer); };
    }
    return () => { cancelled = true; };
  }, [active, event.locationRequired, event.photoRequired]);

  useEffect(() => {
    if (!locationBusy && !cameraBusy) return;
    const timer = window.setTimeout(() => {
      if (locationBusy) {
        gpsRequest.current++;
        setLocationBusy(false);
        setAccess('location');
        setLocationError('Chưa nhận được vị trí. Hãy kiểm tra quyền rồi thử lại.');
      } else {
        cameraRequest.current++;
        setCameraBusy(false);
        setAccess('camera');
        setCameraError('Camera chưa phản hồi. Hãy kiểm tra quyền rồi thử lại.');
      }
    }, locationBusy ? 30000 : 20000);
    return () => window.clearTimeout(timer);
  }, [cameraBusy, locationBusy]);

  function askCamera() {
    gpsRequest.current++;
    if (cameraAllowed.current) void startCamera();
    else setAccess('camera');
  }

  function locate() {
    const id = ++gpsRequest.current;
    setLocationBusy(true); setRange(null); setLocation(null); setLocationError(''); setError('');
    if (!navigator.geolocation) { setAccess('location'); setLocationBusy(false); setLocationError('Trình duyệt này không hỗ trợ xác định vị trí.'); return; }
    navigator.geolocation.getCurrentPosition(async ({ coords, timestamp }) => {
      if (id !== gpsRequest.current) return;
      const fix = { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy, capturedAt: new Date(timestamp).toISOString() };
      try {
        const response = await fetch('/api/public/attendance/' + event.code + '/location', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fix),
          signal: AbortSignal.timeout(12000),
        });
        if (!response.ok) throw await errorText(response);
        const result = await response.json();
        if (id !== gpsRequest.current) return;
        setRange(result);
        setAccess(null);
        setLocation(fix);
      } catch (reason) {
        if (id !== gpsRequest.current) return;
        setLocationError(userErrorMessage(reason, 'Chưa kiểm tra được khoảng cách. Hãy thử lại.'));
      } finally { if (id === gpsRequest.current) setLocationBusy(false); }
    }, (reason) => {
      if (id !== gpsRequest.current) return;
      setLocationBusy(false);
      setAccess('location');
      setLocationError(reason.code === reason.PERMISSION_DENIED ? 'Chưa có quyền truy cập vị trí.' : reason.code === reason.TIMEOUT ? 'Không xác định được vị trí kịp thời. Hãy thử lại ở khu vực thông thoáng.' : 'Chưa xác định được vị trí. Hãy kiểm tra GPS và thử lại.');
    }, { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 });
  }

  async function startCamera(switchSide = false) {
    if (cameraBusy) return;
    setCameraError('');
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) { setAccess('camera'); setCameraError('Thiết bị hoặc trình duyệt không hỗ trợ camera.'); return; }
    const request = ++cameraRequest.current;
    const next = switchSide ? (facing === 'user' ? 'environment' : 'user') : facing;
    setCameraBusy(true);
    // iOS needs the active camera released before requesting the other lens.
    stream?.getTracks().forEach(track => track.stop());
    setStream(null);
    const open = (facingMode: ConstrainDOMString) => navigator.mediaDevices.getUserMedia({
      video: { facingMode, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false,
    });
    try {
      let live: MediaStream;
      let requested = next;
      try {
        live = await open(switchSide ? { exact: next } : { ideal: next });
      } catch (reason) {
        if (!switchSide || !(reason instanceof Error) || !['OverconstrainedError', 'NotFoundError'].includes(reason.name)) throw reason;
        if (request !== cameraRequest.current) return;
        requested = facing;
        live = await open({ ideal: facing });
        setCameraError('Không tìm thấy camera còn lại. Bạn có thể tiếp tục với camera hiện tại.');
      }
      if (request !== cameraRequest.current) { live.getTracks().forEach(track => track.stop()); return; }
      const actual = live.getVideoTracks()[0]?.getSettings().facingMode;
      setFacing(actual === 'environment' || actual === 'user' ? actual : requested);
      cameraAllowed.current = true;
      setAccess(null);
      setStream(live);
      setPhoto(null);
      setPhotoPreview('');
    } catch (reason) {
      if (request !== cameraRequest.current) return;
      cameraAllowed.current = false;
      setAccess('camera');
      setCameraError(reason instanceof Error && reason.name === 'NotAllowedError'
        ? 'Mở cài đặt trang web, chọn Camera → Cho phép, rồi thử lại.'
        : 'Không mở được camera. Hãy đóng ứng dụng khác đang dùng camera rồi thử lại.');
    } finally { if (request === cameraRequest.current) setCameraBusy(false); }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) { setCameraError('Camera chưa sẵn sàng. Hãy đợi một chút rồi chụp lại.'); return; }
    const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) { setCameraError('Không thể xử lý ảnh trên thiết bị này.'); return; }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) { setCameraError('Không tạo được ảnh. Hãy chụp lại.'); return; }
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhoto(blob); setPhotoPreview(URL.createObjectURL(blob)); setCameraError('');
      stream?.getTracks().forEach((track) => track.stop()); setStream(null);
    }, 'image/jpeg', 0.78);
  }

  function validateField(input: HTMLInputElement) {
    const message = attendanceFieldError(input.name, input.value, input.type, input.required);
    setFieldErrors(previous => ({ ...previous, [input.name]: message }));
    return !message;
  }

  function fieldFeedback(name: string) {
    return fieldErrors[name] && <small role="alert" className="attendance-camera-error">{fieldErrors[name]}</small>;
  }

  const switchButton = <button className="button secondary-button" type="button" disabled={cameraBusy || locationBusy}
    aria-label={`Đổi sang camera ${facing === 'user' ? 'sau' : 'trước'}`} onClick={() => void startCamera(true)}>
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 11a9 9 0 0 1 16-5l2 3m0-6v6h-6M21 13A9 9 0 0 1 5 18l-2-3m0 6v-6h6"/>
    </svg>Đổi camera
  </button>;

  async function submitCheckIn(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (busy || status !== 'ACTIVE' || attendanceWindowState(event) !== 'open') return;
    const invalid = Array.from(formEvent.currentTarget.querySelectorAll('input')).filter(input => !validateField(input));
    if (invalid.length) { invalid[0].focus(); return; }
    const form = new FormData(formEvent.currentTarget);
    if (!String(form.get('studentId') ?? '').trim() && !String(form.get('email') ?? '').trim()) {
      setIdentityError(true);
      formEvent.currentTarget.querySelector<HTMLInputElement>('[name="studentId" placeholder="Ví dụ 2001234567"]')?.focus();
      return;
    }
    if (offline) { setError('Bạn đang ngoại tuyến. Hãy kết nối mạng rồi gửi lại.'); return; }
    if (event.locationRequired && (!location || range?.code !== 'OK' || Math.abs(Date.now() - Date.parse(location.capturedAt)) > locationLifetimeMs)) {
      if (!locationBusy) {
        if (location) locate();
        else setAccess('location');
      }
      document.getElementById('attendance-location')?.scrollIntoView({ block: 'center' });
      return;
    }
    if (event.photoRequired && !photo && !photoPreview) { if (!stream) askCamera(); document.getElementById('attendance-photo')?.scrollIntoView({ block: 'center' }); return; }
    setBusy(true); setError(''); setErrorHint('');
    try {
      let photoKey: string | null = null;
      if (photo) {
        const upload = await fetch(`/api/public/attendance/${event.code}/photo`, { method: 'POST', headers: { 'Content-Type': photo.type || 'image/jpeg' }, body: photo });
        if (!upload.ok) throw await errorText(upload);
        photoKey = (await upload.json() as { photoKey: string }).photoKey;
      }
      idempotencyRef.current ??= crypto.randomUUID();
      const body = {
        idempotencyKey: idempotencyRef.current,
        fullName: String(form.get('fullName') ?? ''), studentId: String(form.get('studentId') ?? ''),
        email: String(form.get('email') ?? ''), organization: String(form.get('organization') ?? ''),
        customAnswers: Object.fromEntries(event.customFields.map(({ key }) => [key, String(form.get(key) ?? '').trim()])),
        photoKey,
        ...(location ? { latitude: location.latitude, longitude: location.longitude, accuracy: location.accuracy, locationCapturedAt: location.capturedAt } : {}),
      };
      const response = await fetch(`/api/public/attendance/${event.code}/check-in`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!response.ok) throw await errorText(response);
      const data = await response.json() as { checkedInAt?: string };
      setCheckedInAt(data.checkedInAt ?? new Date().toISOString()); setStatus('CHECKED_IN');
    } catch (reason) {
      const failure = reason as RequestFailure;
      if (failure.code === 'QUEUE_EXPIRED') {
        setStatus('EXPIRED'); setActiveUntil(null); setError('Lượt điểm danh vừa hết hạn. Thông tin bạn đã nhập vẫn được giữ.');
        setErrorHint('Vào hàng đợi lại để nhận lượt mới rồi xác nhận điểm danh.');
      } else if (failure.code === 'LOCATION_STALE') {
        setError('Vị trí đã cũ.'); setErrorHint('Cập nhật vị trí ngay trước khi gửi lại.');
      } else if (failure.code === 'LOCATION_INACCURATE') {
        setError('Tín hiệu GPS chưa đủ chính xác.'); setErrorHint('Ra khu vực thoáng, bật vị trí chính xác rồi cập nhật vị trí. Sai số cần không quá 100 m.');
      } else if (failure.code === 'LOCATION_OUT_OF_RANGE') {
        setError('Vị trí hiện tại nằm ngoài phạm vi điểm danh.'); setErrorHint('Kiểm tra lại địa điểm sự kiện và cập nhật GPS tại khu vực tổ chức. Nếu bạn đang ở đúng địa điểm, hãy báo ban tổ chức để được hỗ trợ.');
      } else if (!navigator.onLine || reason instanceof TypeError) {
        setError(!navigator.onLine ? 'Mất kết nối khi gửi. Thông tin vẫn còn trên trang.' : 'Không kết nối được với máy chủ.');
        setErrorHint('Kiểm tra kết nối mạng rồi thử gửi lại.');
      } else {
        setError(userErrorMessage(reason, 'Không thể gửi điểm danh.'));
      }
    }
    finally { setBusy(false); }
  }

  const showForm = accepting && (status === 'ACTIVE' || status === 'EXPIRED');

  return <main className="attendance-public-shell">
    {showForm && access && <AttendancePermission key={access} kind={access}
      busy={access === 'location' ? locationBusy : cameraBusy}
      error={access === 'location' ? locationError : cameraError}
      onAllow={access === 'location' ? locate : () => void startCamera()}
      onClose={closeAccess} />}
    <AttendanceHeader />
    <section className="attendance-public-main">
      <div className="attendance-ticket">
      <div className="attendance-public-kicker"><span className={accepting && status !== 'EXPIRED' ? 'is-live' : ''} />{status === 'CHECKED_IN' ? 'ĐÃ ĐIỂM DANH' : status === 'EXPIRED' && accepting ? 'LƯỢT ĐÃ HẾT HẠN' : showForm ? 'ĐÃ ĐẾN LƯỢT' : accepting && status === 'WAITING' ? 'ĐANG XẾP HÀNG' : accepting ? 'ĐANG MỞ ĐIỂM DANH' : 'CHƯA NHẬN ĐIỂM DANH'}</div>
      <h1>{event.name}</h1>
      {event.description && <p className="attendance-public-description">{event.description}</p>}
      <div className="attendance-public-meta"><span><Icon name="calendar" size={16} /> {eventTime.formatRange(new Date(event.eventStartsAt), new Date(event.eventEndsAt))} (giờ Việt Nam)</span><span><Icon name="map-pin" size={16} /> {event.venue}</span></div>
      </div>

      {(event.eventStartsAt !== event.checkInStartsAt || event.eventEndsAt !== event.checkInEndsAt) && <p>
        Giờ nhận điểm danh: {dateTime(event.checkInStartsAt)} – {dateTime(event.checkInEndsAt)} (giờ Việt Nam)
      </p>}
      {offline && <div className="attendance-public-alert is-error" role="status">Mất kết nối mạng. Các thao tác cần mạng sẽ chưa được gửi.</div>}
      {error && <div className="attendance-public-alert is-error" role="alert">{error}{errorHint && <small className="attendance-public-alert-hint">{errorHint}</small>}</div>}
      {!queueReady && !offline && (queueError
        ? <div className="attendance-public-alert is-error"><span role="alert">{queueError}</span> <button className="text-button" type="button" onClick={() => { setQueueError(''); setRestoreAttempt((attempt) => attempt + 1); }}>Thử lại</button></div>
        : <div className="attendance-public-alert" role="status">Đang kiểm tra lượt điểm danh…</div>)}

      {status === 'CHECKED_IN' ? <div className="attendance-success-state" role="status"><span className="attendance-success-icon"><Icon name="check" size={28} /></span><h2>Điểm danh thành công</h2><p>Thông tin của bạn đã được ghi nhận vào {checkedInAt ? dateTime(checkedInAt) : 'sự kiện này'}.</p><strong>Hãy lưu màn hình xác nhận này nếu ban tổ chức yêu cầu đối chiếu.</strong></div>
        : showForm ? <form className="attendance-participant-form" noValidate onSubmit={submitCheckIn}
          onBlur={e => { if (e.target instanceof HTMLInputElement) validateField(e.target); }}
          onInput={e => { if (e.target instanceof HTMLInputElement && fieldErrors[e.target.name]) validateField(e.target); }}>
          <div className={`attendance-queue-ready${status === 'EXPIRED' ? ' is-expired' : ''}`}><span>{status === 'EXPIRED' ? 'Lượt đã hết hạn' : 'Đến lượt của bạn'}</span><strong>{status === 'EXPIRED' ? '00:00' : `Còn ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`}</strong><small>{status === 'EXPIRED' ? 'Thông tin đã nhập vẫn được giữ.' : 'Hoàn tất trước khi hết giờ.'}</small></div>
          <div className="attendance-step-heading"><span>01</span><div><h2>Thông tin của bạn</h2><p>Nhập họ tên và mã sinh viên hoặc email.</p></div></div>
          <label className="field-label">Họ và tên<input className="field-input" name="fullName" placeholder="Nguyễn Văn An" aria-invalid={Boolean(fieldErrors.fullName)} minLength={2} maxLength={180} autoComplete="name" required />{fieldFeedback('fullName')}</label>
          <div className="attendance-form-pair" onChange={() => setIdentityError(false)}><label className="field-label">Mã sinh viên<input className="field-input" name="studentId" placeholder="Ví dụ 2001234567" aria-invalid={identityError || Boolean(fieldErrors.studentId)} aria-describedby={identityError ? 'attendance-identity-error' : undefined} maxLength={80} autoComplete="off" />{fieldFeedback('studentId')}</label><label className="field-label">Email<input className="field-input" name="email" placeholder="ban@example.com" aria-invalid={identityError || Boolean(fieldErrors.email)} aria-describedby={identityError ? 'attendance-identity-error' : undefined} type="email" maxLength={255} autoComplete="email" />{fieldFeedback('email')}</label></div>
          {identityError && <p id="attendance-identity-error" className="field-help radius-error" role="alert">Cần nhập mã sinh viên hoặc email.</p>}
          <label className="field-label">Lớp / đơn vị<input className="field-input" name="organization" placeholder="Không bắt buộc" maxLength={180} autoComplete="organization" />{fieldFeedback('organization')}</label>
          {event.customFields.map((field) => <label className="field-label" key={field.key}>{field.label}{field.required && " *"}<input className="field-input" name={field.key} type={field.type} required={field.required} maxLength={maxAttendanceCustomAnswerLength} aria-invalid={Boolean(fieldErrors[field.key])} />{fieldFeedback(field.key)}</label>)}

          {event.locationRequired && <div id="attendance-location" className="attendance-participant-step">
            <div className="attendance-step-heading"><span>02</span><div>
              <h2>Xác minh vị trí</h2>
              <p>Máy chủ dùng GPS để kiểm tra khoảng cách của bạn đến sự kiện.</p>
            </div></div>
            <button className="button secondary-button" type="button" onClick={() => location ? locate() : setAccess('location')} disabled={locationBusy || cameraBusy || busy}>
              {locationBusy ? 'Đang kiểm tra…' : location ? 'Cập nhật vị trí' : 'Cho phép và xác định vị trí'}
            </button>
            {locationError && <small role="alert" className="attendance-camera-error">{locationError}</small>}
            {location && range && <div role="status" className={range.code === 'OK' && !stale ? 'attendance-location-good' : 'attendance-location-poor'}>
              <strong>{stale ? 'Vị trí đã quá 2 phút. Hãy cập nhật vị trí.' : range.message}</strong>
              <div>Sai số GPS khoảng {Math.ceil(location.accuracy)} m</div>
            </div>}
          </div>}

          {event.photoRequired && <div id="attendance-photo" className="attendance-participant-step"><div className="attendance-step-heading"><span>{event.locationRequired ? '03' : '02'}</span><div><h2>Ảnh chụp trực tiếp</h2><p>Chọn “Cho phép” khi trình duyệt hỏi quyền camera. Không dùng ảnh từ thư viện.</p></div></div>{photoPreview ? <div className="attendance-camera-preview"><img src={photoPreview} alt="Ảnh bạn vừa chụp" /><button className="button secondary-button" type="button" disabled={cameraBusy || locationBusy} onClick={() => void startCamera()}>Chụp lại</button>{switchButton}</div> : stream ? <div className="attendance-camera-view"><video ref={videoRef} playsInline muted aria-label="Khung hình camera trực tiếp" /><button className="button primary-button" type="button" onClick={capturePhoto}>Chụp ảnh</button>{switchButton}</div> : <button className="button secondary-button" type="button" onClick={askCamera} disabled={cameraBusy || locationBusy}>{cameraBusy ? 'Đang mở camera…' : 'Mở camera'}</button>}{cameraError && <small className="attendance-camera-error">{cameraError}</small>}</div>}

          {(event.locationRequired && location || event.photoRequired && photoPreview) && <p className="attendance-privacy-note">Chỉ ban tổ chức xem được {event.photoRequired && event.locationRequired ? "ảnh và vị trí" : event.photoRequired ? "ảnh" : "vị trí"} của bạn.{event.locationRequired && " GPS chỉ hỗ trợ xác minh và có thể có sai số."}</p>}
          {status === 'EXPIRED' ? <button className="button primary-button attendance-submit" type="button" onClick={() => void joinQueue()} disabled={busy || offline}>{busy ? 'Đang lấy lượt mới…' : 'Vào hàng đợi lại'}</button> : <button className="button primary-button attendance-submit" type="submit" disabled={busy || offline || cameraBusy || locationBusy}>{busy ? 'Đang gửi điểm danh…' : 'Xác nhận điểm danh'}</button>}
        </form>
        : accepting && status === 'WAITING' ? <div className="attendance-wait-state"><div className="attendance-queue-number">{position ?? '—'}</div><h2>Đang chờ đến lượt</h2><p>Vị trí của bạn trong hàng đợi. Trang sẽ tự cập nhật và giữ lượt nếu bạn tải lại.</p><div className="attendance-queue-progress"><span /></div><small>Không cần tải lại trang. Thời gian chờ chưa thể ước tính chính xác.</small></div>
        : <div className="attendance-intro-state">
          <div className="attendance-steps-preview"><span><i>1</i> Lấy lượt</span><b>→</b><span><i>2</i> Xác minh</span><b>→</b><span><i>3</i> Hoàn tất</span></div>
          <p>{accepting ? 'Nhấn bắt đầu để lấy lượt. Giữ trang này mở trong khi chờ.' : windowState === 'pending' ? 'Chưa đến thời gian điểm danh hoặc ban tổ chức chưa mở điểm danh.' : 'Đã hết thời gian điểm danh hoặc ban tổ chức đã đóng điểm danh.'}</p>
          {status === 'EXPIRED' && <div className="attendance-public-alert is-error">Lượt chờ đã hết hạn. Bạn có thể vào hàng đợi lại.</div>}
          {!accepting ? <button className="button secondary-button attendance-submit" type="button" onClick={() => window.location.reload()}>Cập nhật trạng thái</button> : <button className="button primary-button attendance-submit" type="button" onClick={() => void joinQueue()} disabled={!queueReady || !accepting || busy || offline}>{busy ? 'Đang kết nối…' : status === 'EXPIRED' ? 'Vào hàng đợi lại' : 'Bắt đầu điểm danh'}</button>}
        </div>}
      <footer className="attendance-public-footer">HUIT ContestFlow · Bảo vệ thông tin người tham gia</footer>
    </section>
  </main>;
}
