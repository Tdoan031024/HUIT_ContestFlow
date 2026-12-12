import { z } from 'zod';
import { consumeAttendanceRateLimit, getAttendanceToken, sha256 } from '@/lib/attendance';
import { checkRange } from '@/lib/attendance-range';
import { attendanceWindowState } from '@/lib/attendance-time';
import { prisma } from '@/lib/prisma';

const fixSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative(),
  capturedAt: z.string().datetime({ offset: true }),
});

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const token = /^[A-Za-z0-9_-]{20,48}$/.test(code) ? await getAttendanceToken(code) : null;
  if (!token) return Response.json({ error: 'Không tìm thấy lượt điểm danh.' }, { status: 401 });
  const tokenHash = sha256(token);
  const ticket = await prisma.attendanceQueueTicket.findUnique({ where: { tokenHash }, include: { event: true } });
  if (!ticket || ticket.event.publicCode !== code || ticket.status !== 'ACTIVE' || !ticket.activeUntil
    || ticket.activeUntil <= new Date() || attendanceWindowState(ticket.event) !== 'open' || !ticket.event.locationRequired) {
    return Response.json({ error: 'Lượt xác minh vị trí không còn hiệu lực. Hãy tải lại trang.' }, { status: 409 });
  }
  if (await consumeAttendanceRateLimit('attendance:location:' + tokenHash, 20, 60_000)) {
    return Response.json({ error: 'Bạn đã thử nhiều lần. Hãy đợi một phút rồi thử lại.' }, { status: 429 });
  }
  const fix = fixSchema.safeParse(await request.json().catch(() => null));
  if (!fix.success) return Response.json({ error: 'Vị trí không hợp lệ. Hãy đo lại.' }, { status: 400 });
  const result = checkRange(ticket.event, { ...fix.data, capturedAt: new Date(fix.data.capturedAt) }, Date.now());
  return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
}
