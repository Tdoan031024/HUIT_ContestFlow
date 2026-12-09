const vietnamOffsetMs = 7 * 60 * 60 * 1000;

export function attendanceInputTime(value: string) {
  return new Date(new Date(value).getTime() + vietnamOffsetMs).toISOString().slice(0, 16);
}

export function attendanceTimeToIso(value: FormDataEntryValue | null) {
  return new Date(`${String(value ?? '')}+07:00`).toISOString();
}

export function defaultAttendanceInputTime(daysAhead: number, hour: number) {
  const vietnamTime = new Date(Date.now() + vietnamOffsetMs);
  vietnamTime.setUTCDate(vietnamTime.getUTCDate() + daysAhead);
  vietnamTime.setUTCHours(hour, 0, 0, 0);
  return vietnamTime.toISOString().slice(0, 16);
}

type AttendanceWindow = {
  status: string;
  checkInStartsAt: string | Date;
  checkInEndsAt: string | Date;
};

export function attendanceWindowState(event: AttendanceWindow, now = Date.now()) {
  if (event.status !== 'OPEN') return event.status === 'DRAFT' ? 'pending' : 'closed';
  if (now < new Date(event.checkInStartsAt).getTime()) return 'pending';
  if (now >= new Date(event.checkInEndsAt).getTime()) return 'closed';
  return 'open';
}

export function attendanceScheduleNotice(event: AttendanceWindow, now = Date.now()) {
  if (event.status !== 'OPEN') return null;
  const state = attendanceWindowState(event, now);
  if (state === 'pending') return 'Chưa đến giờ điểm danh';
  if (state === 'closed') return 'Hết giờ điểm danh';
  return null;
}
