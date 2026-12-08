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
