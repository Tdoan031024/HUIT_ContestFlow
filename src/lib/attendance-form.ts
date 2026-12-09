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
