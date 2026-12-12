import { z } from 'zod';

export const maxAttendanceCustomFields = 12;
export const maxAttendanceCustomAnswerLength = 500;

export function parseAttendanceCustomFields(value: string) {
  const lines = value.split('\n').map((text, index) => ({ text: text.trim(), number: index + 1 })).filter(({ text }) => text);
  if (lines.length > maxAttendanceCustomFields) {
    throw new Error(`Chỉ được thêm tối đa ${maxAttendanceCustomFields} trường thông tin bổ sung.`);
  }
  return lines.map(({ text, number }, index) => {
    const [label, type = 'text', requirement = 'optional', ...extra] = text.split('|').map((part) => part.trim());
    if (!label || extra.length || (type !== 'text' && type !== 'email' && type !== 'tel') || (requirement !== 'required' && requirement !== 'optional')) {
      throw new Error(`Dòng ${number} không hợp lệ. Dùng định dạng: Tên | text/email/tel | required/optional.`);
    }
    return { key: `extra_${index + 1}`, label, type, required: requirement === 'required' };
  });
}

export function attendanceFieldError(name: string, value: string, type: string, required: boolean) {
  const text = value.trim();
  if (!text) return required ? 'Vui lòng điền thông tin này.' : '';
  if (name === 'fullName' && (!/^[\p{L}\p{M} .'’ʼ·-]+$/u.test(text) || (text.match(/\p{L}/gu)?.length ?? 0) < 2)) {
    return 'Họ tên cần ít nhất hai chữ cái và không chứa số.';
  }
  if (name === 'studentId' && !/^[A-Za-z0-9]+(?:[-_.][A-Za-z0-9]+)*$/.test(text)) {
    return 'Dùng chữ cái không dấu và số. Có thể ngăn cách bằng dấu chấm, gạch ngang hoặc gạch dưới.';
  }
  if (type === 'email' && (text.length > 255 || !z.email().safeParse(text).success)) {
    return 'Nhập email hợp lệ, ví dụ an@example.com.';
  }
  if (type === 'tel' && (!/^\+?[0-9 ().-]+$/.test(text) || !/^\d{7,15}$/.test(text.replace(/\D/g, '')))) {
    return 'Nhập số điện thoại có từ 7 đến 15 chữ số.';
  }
  return '';
}

export function readAttendanceFields(form: FormData) {
  const keys = form.getAll('extraKey');
  if (keys.length > maxAttendanceCustomFields) throw new Error('Chỉ được thêm tối đa 12 trường.');
  return keys.map((value, index) => {
    const key = String(value);
    const label = String(form.get('label_' + key) ?? '').trim();
    const type = form.get('type_' + key);
    if (!label || label.length > 100) throw new Error('Vui lòng kiểm tra tên trường thứ ' + (index + 1) + '.');
    if (type !== 'text' && type !== 'email' && type !== 'tel') throw new Error('Hãy chọn loại câu trả lời.');
    return { key, label, type, required: form.has('required_' + key) };
  });
}
