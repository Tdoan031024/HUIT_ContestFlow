import { checkRange } from '@/lib/attendance-range';
import { attendanceFieldError, maxAttendanceCustomAnswerLength } from '@/lib/attendance-form';
import { attendanceWindowState } from '@/lib/attendance-time';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  checkinRateLimitKey, consumeAttendanceRateLimit, getAttendanceToken, hasAttendancePhoto,
  getClientAddress, promoteOneWaitingTicket, readLimitedBody, removeAttendanceTicketPhotos,
  saveAttendancePhoto, sha256, uploadRateLimitKey,
} from '@/lib/attendance';

export const dynamic = 'force-dynamic';

const submissionSchema = z.object({
  idempotencyKey: z.string().uuid(),
  fullName: z.string().trim().min(2).max(180),
  studentId: z.string().trim().max(80).optional().default(''),
  email: z.string().trim().max(255).optional().or(z.literal('')).default(''),
  organization: z.string().trim().max(180).optional().default(''),
  customAnswers: z.record(z.string(), z.string().max(maxAttendanceCustomAnswerLength)).default({}),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  accuracy: z.number().min(0).max(5000).nullable().optional(),
  locationCapturedAt: z.string().datetime({ offset: true }).nullable().optional(),
  photoKey: z.string().max(255).nullable().optional(),
});

async function failedResponse(eventId: string, request: Request, status: number, reasonCode: string, message: string, ticketId?: string) {
  await prisma.attendanceFailure.create({ data: { eventId, reasonCode, sourceHash: sha256(getClientAddress(request)) } }).catch(() => undefined);
  if (ticketId) await removeAttendanceTicketPhotos(eventId, ticketId);
  return Response.json({ code: reasonCode, error: message }, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const requestStartedAt = performance.now();
  const { code } = await params;
  if (!/^[A-Za-z0-9_-]{20,48}$/.test(code)) return Response.json({ error: 'Liên kết điểm danh không hợp lệ.' }, { status: 404 });
  const token = await getAttendanceToken(code);
  if (!token) return Response.json({ error: 'Lượt điểm danh không còn hiệu lực. Hãy quét lại mã QR.' }, { status: 401 });
  const tokenHash = sha256(token);
  const ticket = await prisma.attendanceQueueTicket.findUnique({ where: { tokenHash }, include: { event: true, record: { select: { id: true, checkedInAt: true } } } });
  if (!ticket || ticket.event.publicCode !== code) return Response.json({ error: 'Không tìm thấy lượt điểm danh.' }, { status: 404 });
  const reject = (status: number, reasonCode: string, message: string) => failedResponse(ticket.eventId, request, status, reasonCode, message, ticket.id);
  if (ticket.record) return Response.json({ ok: true, duplicate: true, checkedInAt: ticket.record.checkedInAt }, { headers: { 'Cache-Control': 'private, no-store' } });
  if (ticket.status !== 'ACTIVE' || !ticket.activeUntil || ticket.activeUntil <= new Date()) return reject(409, 'QUEUE_EXPIRED', 'Lượt điểm danh đã hết hạn. Hãy vào lại hàng đợi.');
  if (attendanceWindowState(ticket.event) !== 'open') return reject(409, 'EVENT_CLOSED', 'Sự kiện đã đóng điểm danh.');
  const now = new Date();
  const retryAfter = await consumeAttendanceRateLimit(checkinRateLimitKey(code, request), 300, 60_000);
  if (retryAfter) return Response.json({ error: 'Có quá nhiều yêu cầu. Hãy thử lại sau.' }, { status: 429, headers: { 'Retry-After': String(Math.ceil(retryAfter / 1000)) } });
  const isMultipart = request.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data') ?? false;
  if (isMultipart) {
    const photoRetryAfter = await consumeAttendanceRateLimit(uploadRateLimitKey(code, tokenHash), 5, 60_000);
    if (photoRetryAfter) return Response.json({ error: 'Bạn đã chụp ảnh quá nhiều lần. Hãy chờ một phút.' }, { status: 429, headers: { 'Retry-After': String(Math.ceil(photoRetryAfter / 1000)) } });
  }
  const bodyLength = Number(request.headers.get('content-length') ?? 0);
  const maxBodyLength = isMultipart ? 2_100_000 : 20_000;
  if (bodyLength > maxBodyLength) return Response.json({ error: 'Thông tin gửi lên vượt giới hạn.' }, { status: 413 });
  let raw: unknown;
  let uploadedPhoto: File | null = null;
  try {
    const bytes = await readLimitedBody(request, maxBodyLength);
    if (isMultipart) {
      const headers = new Headers(request.headers);
      headers.delete('content-length'); headers.delete('transfer-encoding');
      const formData = await new Request(request.url, { method: 'POST', headers, body: bytes }).formData();
      const submission = formData.get('submission');
      if (typeof submission !== 'string') return Response.json({ error: 'Thiếu thông tin điểm danh.' }, { status: 400 });
      raw = JSON.parse(submission);
      const photoPart = formData.get('photo');
      if (photoPart instanceof File && photoPart.size > 0) uploadedPhoto = photoPart;
      else if (photoPart != null) return Response.json({ error: 'Ảnh gửi lên không hợp lệ.' }, { status: 400 });
    } else raw = JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    if (error instanceof Error && error.message === 'PAYLOAD_TOO_LARGE') return Response.json({ error: 'Thông tin gửi lên vượt giới hạn.' }, { status: 413 });
    return Response.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
  }
  const parsed = submissionSchema.safeParse(raw);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? 'Vui lòng kiểm tra lại thông tin.' }, { status: 400 });
  const data = parsed.data;
  for (const name of ['fullName', 'studentId', 'email'] as const) {
    const message = attendanceFieldError(name, data[name], name, name === 'fullName');
    if (message) return reject(400, 'INVALID_FIELD', message);
  }
  if (!data.studentId && !data.email) return reject(400, 'IDENTITY_REQUIRED', 'Cần nhập mã sinh viên hoặc email để tránh điểm danh trùng.');
  const fields = Array.isArray(ticket.event.customFields) ? ticket.event.customFields as Array<{ key?: string; label?: string; required?: boolean; type?: string }> : [];
  for (const field of fields) {
    const value = data.customAnswers[field.key ?? '']?.trim() ?? '';
    if (field.required && !value) return reject(400, 'CUSTOM_FIELD_REQUIRED', `Vui lòng nhập ${field.label ?? 'đầy đủ thông tin'}.`);
    const message = attendanceFieldError('', value, field.type ?? 'text', false);
    if (message) return reject(400, 'CUSTOM_FIELD_INVALID', [field.label, message].join(' '));
  }
  let location: { latitude: number; longitude: number; accuracy: number; capturedAt: Date } | null = null;
  if (ticket.event.locationRequired) {
    if (data.latitude == null || data.longitude == null || data.accuracy == null || !data.locationCapturedAt) return reject(400, 'LOCATION_REQUIRED', 'Cần cho phép truy cập vị trí để điểm danh.');
    const capturedAt = new Date(data.locationCapturedAt);
    location = { latitude: data.latitude, longitude: data.longitude, accuracy: data.accuracy, capturedAt };
    const result = checkRange(ticket.event, location, now.getTime());
    if (result.code !== 'OK') return reject(result.code === 'LOCATION_OUT_OF_RANGE' ? 403 : 400, result.code, result.message);
  }
  if (ticket.event.photoRequired && !data.photoKey && !uploadedPhoto) return reject(400, 'PHOTO_REQUIRED', 'Cần chụp ảnh trực tiếp trước khi gửi điểm danh.');
  if (uploadedPhoto && data.photoKey) return reject(400, 'PHOTO_INVALID', 'Chỉ gửi một ảnh cho mỗi lượt điểm danh.');
  let photoKey = data.photoKey ?? null;
  if (uploadedPhoto) {
    const contentType = uploadedPhoto.type.toLowerCase();
    if (uploadedPhoto.size < 12 || uploadedPhoto.size > 2_000_000 || (contentType !== 'image/jpeg' && contentType !== 'image/webp')) {
      return reject(413, 'PHOTO_INVALID', 'Ảnh phải là JPEG hoặc WebP và không vượt quá 2 MB.');
    }
    const bytes = Buffer.from(await uploadedPhoto.arrayBuffer());
    const isJpeg = contentType === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isWebp = contentType === 'image/webp' && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
    if (!isJpeg && !isWebp) return reject(415, 'PHOTO_INVALID', 'Định dạng ảnh không hợp lệ.');
    photoKey = await saveAttendancePhoto(ticket.eventId, ticket.id, bytes, isJpeg ? 'jpg' : 'webp');
  }
  if (photoKey && !photoKey.startsWith(`${ticket.eventId}/${ticket.id}/`)) return reject(400, 'PHOTO_INVALID', 'Ảnh không thuộc lượt điểm danh này.');
  if (data.photoKey && !await hasAttendancePhoto(data.photoKey)) return reject(400, 'PHOTO_MISSING', 'Không tìm thấy ảnh vừa tải lên. Hãy chụp lại ảnh.');
  const identity = (data.studentId || data.email).trim().toLocaleLowerCase('en-US');
  const identityHash = sha256(`${ticket.eventId}\0${identity}`);
  const idempotencyKey = sha256(`${ticket.id}\0${data.idempotencyKey}`);
  try {
    const record = await prisma.$transaction(async (tx) => {
      const freshTicket = await tx.attendanceQueueTicket.findUnique({ where: { id: ticket.id }, select: { status: true, activeUntil: true } });
      if (!freshTicket || freshTicket.status !== 'ACTIVE' || !freshTicket.activeUntil || freshTicket.activeUntil <= new Date()) throw new Error('TICKET_EXPIRED');
      const freshEvent = await tx.attendanceEvent.findUnique({ where: { id: ticket.eventId }, select: { status: true, checkInStartsAt: true, checkInEndsAt: true } });
      if (!freshEvent || attendanceWindowState(freshEvent) !== 'open') throw new Error('EVENT_CLOSED');
      const created = await tx.attendanceRecord.create({ data: {
        eventId: ticket.eventId, ticketId: ticket.id, idempotencyKey, identityHash,
        fullName: data.fullName, studentId: data.studentId || null, email: data.email || null,
        organization: data.organization || null, customAnswers: data.customAnswers as never,
        latitude: location?.latitude ?? null, longitude: location?.longitude ?? null,
        locationAccuracyMeters: location?.accuracy ?? null, locationCapturedAt: location?.capturedAt ?? null,
        photoKey,
      } });
      await tx.attendanceQueueTicket.update({ where: { id: ticket.id }, data: { status: 'CHECKED_IN', checkedInAt: new Date(), activeUntil: null } });
      await tx.attendanceCapacitySlot.updateMany({ where: { ticketId: ticket.id }, data: { ticketId: null } });
      await tx.auditEvent.create({ data: { action: 'ATTENDANCE_CHECKED_IN', entityType: 'AttendanceRecord', entityId: created.id, details: { eventId: ticket.eventId, hasLocation: Boolean(location), hasPhoto: Boolean(photoKey) } } });
      return created;
    });
    // The record and freed slot are committed. Queue promotion can run off the
    // attendee's response path; waiting participants also promote while polling.
    void promoteOneWaitingTicket(ticket.eventId).catch(() => undefined);
    return Response.json({ ok: true, checkedInAt: record.checkedInAt }, { status: 201, headers: {
      'Cache-Control': 'private, no-store',
      'Server-Timing': `checkin;dur=${(performance.now() - requestStartedAt).toFixed(1)}`,
    } });
  } catch (error) {
    if (error instanceof Error && error.message === 'TICKET_EXPIRED') return reject(409, 'QUEUE_EXPIRED', 'Lượt điểm danh đã hết hạn. Hãy vào lại hàng đợi.');
    if (error instanceof Error && error.message === 'EVENT_CLOSED') return reject(409, 'EVENT_CLOSED', 'Sự kiện đã đóng điểm danh.');
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return reject(409, 'DUPLICATE_IDENTITY', 'Thông tin này đã được dùng để điểm danh sự kiện.');
    throw error;
  }
}
