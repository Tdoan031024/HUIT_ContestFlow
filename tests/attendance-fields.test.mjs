import test from 'node:test';
import assert from 'node:assert/strict';
import { attendanceFieldError as error } from '../src/lib/attendance-form.ts';

test('Kiểm tra email chính và email bổ sung', () => {
  for (const key of ['email', 'extra_1']) {
    for (const bad of ['a@b', 'a b@huit.edu.vn', 'a@@b.vn', 'a..b@example.com']) assert.ok(error(key, bad, 'email', false));
    assert.equal(error(key, ' an+lop@example.com ', 'email', false), '');
    assert.equal(error(key, '', 'email', false), '');
    assert.ok(error(key, '  ', 'email', true));
  }
});

test('Thông tin cá nhân và số điện thoại', () => {
  assert.equal(error('fullName', 'Đỗ Ánh', 'text', true), '');
  for (const bad of ['123', '  ', 'A', 'An1']) assert.ok(error('fullName', bad, 'text', true));
  assert.equal(error('studentId', 'SV-0012', 'text', false), '');
  assert.ok(error('studentId', 'a@b.vn', 'text', false));
  assert.equal(error('extra_1', '+84 912 345 678', 'tel', false), '');
  assert.ok(error('extra_1', '123abc', 'tel', false));
  assert.ok(error('extra_1', '  ', 'text', true));
});

test('Trình tạo trường giữ đúng mã, loại và lựa chọn bắt buộc sau khi xóa một dòng', async () => {
  const { readAttendanceFields } = await import('../src/lib/attendance-form.ts');
  const form = new FormData();
  assert.deepEqual(readAttendanceFields(form), []);
  form.append('extraKey', 'extra_2');
  form.set('label_extra_2', '  Lớp | nhóm  ');
  form.set('type_extra_2', 'text');
  form.append('extraKey', 'extra_1');
  form.set('label_extra_1', 'Số điện thoại');
  form.set('type_extra_1', 'tel');
  form.set('required_extra_1', 'on');
  assert.deepEqual(readAttendanceFields(form), [
    { key: 'extra_2', label: 'Lớp | nhóm', type: 'text', required: false },
    { key: 'extra_1', label: 'Số điện thoại', type: 'tel', required: true },
  ]);
  form.set('label_extra_1', '  ');
  assert.throws(() => readAttendanceFields(form), /tên trường/);
});
