import assert from 'node:assert/strict';
import test from 'node:test';
import { attendanceScheduleNotice, attendanceWindowState } from '../src/lib/attendance-time.ts';
import { parseAttendanceCustomFields } from '../src/lib/attendance-form.ts';
import { normalizeVietnameseSearch } from '../src/lib/search-text.ts';

test('Điểm danh mở đúng giờ bắt đầu và dừng đúng giờ kết thúc', () => {
  const event = {
    status: 'OPEN',
    checkInStartsAt: '2026-12-10T09:00:00+07:00',
    checkInEndsAt: new Date('2026-12-10T17:00:00+07:00'),
  };
  const start = Date.parse(event.checkInStartsAt);
  const end = event.checkInEndsAt.getTime();
  assert.equal(attendanceWindowState(event, start - 1), 'pending');
  assert.equal(attendanceWindowState(event, start), 'open');
  assert.equal(attendanceWindowState(event, end - 1), 'open');
  assert.equal(attendanceWindowState(event, end), 'closed');
  assert.equal(attendanceWindowState({ ...event, status: 'CLOSED' }, start), 'closed');
  assert.equal(attendanceWindowState({ ...event, status: 'DRAFT' }, start), 'pending');
  assert.equal(attendanceScheduleNotice(event, start - 1), 'Chưa đến giờ điểm danh');
  assert.equal(attendanceScheduleNotice(event, start), null);
  assert.equal(attendanceScheduleNotice(event, end), 'Hết giờ điểm danh');
  assert.equal(attendanceScheduleNotice({ ...event, status: 'CLOSED' }, end), null);
});

test('Trường điểm danh giữ kiểu dữ liệu và từ chối dòng sai hoặc vượt giới hạn', () => {
  assert.deepEqual(parseAttendanceCustomFields('Email liên hệ | email | required\nLớp'), [
    { key: 'extra_1', label: 'Email liên hệ', type: 'email', required: true },
    { key: 'extra_2', label: 'Lớp', type: 'text', required: false },
  ]);
  assert.throws(() => parseAttendanceCustomFields('\nEmail | emial | required'), /Dòng 2/);
  assert.throws(() => parseAttendanceCustomFields('Email | email | requird'), /Dòng 1/);
  assert.throws(() => parseAttendanceCustomFields(Array(13).fill('Lớp').join('\n')), /tối đa 12/);
});

test('Tìm kiếm xử lý dấu tiếng Việt và hai kiểu dấu nháy', () => {
  assert.equal(normalizeVietnameseSearch('HUIT’s ICONIC'), normalizeVietnameseSearch("HUIT's ICONIC"));
  assert.equal(normalizeVietnameseSearch('Đặng Thị Ánh'), 'dang thi anh');
});
