'use client';

import { useState } from 'react';
import { maxAttendanceCustomFields } from '@/lib/attendance-form';
import { Icon } from './icons';
import './attendance-fields.css';

type Field = { key: string; label: string; type: string; required: boolean };
const suggestions = [
  { label: 'Số điện thoại', type: 'tel' },
  { label: 'Khoa', type: 'text' },
  { label: 'Email liên hệ', type: 'email' },
];

export function AttendanceFields({ initial = [], locked = false }: { initial?: Field[]; locked?: boolean }) {
  const [rows, setRows] = useState(initial);
  const full = rows.length >= maxAttendanceCustomFields;
  const normalize = (label: string) => label.trim().toLocaleLowerCase('vi').normalize();
  const available = suggestions.filter(item => !rows.some(row => normalize(row.label) === normalize(item.label)));

  function add(label = '', type = 'text') {
    if (full || locked) return;
    let index = 1;
    while (rows.some(row => row.key === 'extra_' + index)) index++;
    setRows([...rows, { key: 'extra_' + index, label, type, required: false }]);
  }

  return <section className="extra-fields" aria-label="Thông tin bổ sung">
    <div className="extra-title">
      <h3>Thông tin bổ sung</h3>
      <span aria-live="polite">{rows.length}/{maxAttendanceCustomFields} trường</span>
    </div>
    <p>{locked ? 'Đã có người điểm danh. Bạn chỉ có thể đổi loại câu trả lời và yêu cầu bắt buộc.'
      : 'Muốn hỏi thêm thông tin từ người tham gia? Chọn gợi ý hoặc thêm trường riêng.'}</p>
    {!locked && !full && available.length > 0 && <div className="extra-choices">
      {available.map(item => <button key={item.label} type="button" onClick={() => add(item.label, item.type)}>
        <Icon name="plus" size={15}/>{item.label}
      </button>)}
    </div>}
    {rows.map((row, index) => <div className="extra-row" key={row.key}>
      <input type="hidden" name="extraKey" value={row.key}/>
      <label className="field-label">Tên trường
        <input className="field-input" name={'label_' + row.key} required maxLength={100}
          autoFocus={!row.label && !locked} readOnly={locked} value={row.label} placeholder="Ví dụ: Ngành học"
          pattern=".*\S.*" title="Nhập tên trường hoặc xóa trường này."
          onChange={e => setRows(rows.map(item => item === row ? { ...item, label: e.target.value } : item))}/>
      </label>
      <label className="field-label">Loại câu trả lời
        <select className="field-select" name={'type_' + row.key} defaultValue={row.type}>
          <option value="text">Văn bản</option><option value="email">Email</option><option value="tel">Số điện thoại</option>
        </select>
      </label>
      <label className="extra-required"><input type="checkbox" name={'required_' + row.key} defaultChecked={row.required}/>Bắt buộc</label>
      {!locked && <button type="button" className="extra-remove" aria-label={'Xóa trường ' + (row.label || index + 1)}
        onClick={() => setRows(rows.filter(item => item !== row))}><Icon name="trash" size={16}/>Xóa</button>}
    </div>)}
    {!locked && (full ? <p role="status">Đã đủ {maxAttendanceCustomFields} trường. Xóa một trường nếu muốn thêm trường khác.</p> :
      <button className="extra-add" type="button" onClick={() => add()}><Icon name="plus" size={17}/>Thêm trường</button>)}
  </section>;
}
