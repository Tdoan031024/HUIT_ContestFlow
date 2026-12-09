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

export function attendanceWindowState(event: {
  status: string;
  checkInStartsAt: string | Date;
  checkInEndsAt: string | Date;
}, now = Date.now()) {
  if (event.status !== 'OPEN') return event.status === 'DRAFT' ? 'pending' : 'closed';
  if (now < new Date(event.checkInStartsAt).getTime()) return 'pending';
  if (now >= new Date(event.checkInEndsAt).getTime()) return 'closed';
  return 'open';
}
