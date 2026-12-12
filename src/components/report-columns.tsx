import { defaultColumns, type ColumnChoice } from '@/lib/report-columns';
import { Icon } from './icons';

export function ReportColumns({ headers, choices, change, csv, saving }: {
  headers: string[]; choices: ColumnChoice[]; change: (next: ColumnChoice[]) => void; csv: boolean; saving: boolean;
}) {
  const count = choices.filter(c => c.enabled).length;
  function move(index: number, delta: number) {
    const next = choices.slice();
    next.splice(index + delta, 0, ...next.splice(index, 1));
    change(next);
  }
  return <details className="report-columns">
    <summary><Icon name="menu" size={16}/> Tùy chỉnh cột <span>{count}/{choices.length}</span><Icon name="chevron-down" size={16}/></summary>
    <fieldset disabled={saving}>
      <p>{csv ? 'Cài đặt riêng cho CSV.' : 'Chỉ áp dụng cho sheet đang xem.'} Bỏ tích để ẩn, sửa tên ngay trong ô và dùng mũi tên để đổi thứ tự.</p>
      <div className="report-presets">
        <button type="button" onClick={() => change(choices.map(c => ({ ...c, enabled: true })))}>Chọn tất cả</button>
        <button type="button" onClick={() => change(choices.map(c => ({ ...c, enabled: false })))}>Bỏ chọn tất cả</button>
        <button type="button" onClick={() => change(defaultColumns(headers))}>Khôi phục mặc định</button>
      </div>
      <div className="report-options">
        {choices.map((column, i) => {
          const name = headers[column.source];
          const update = (patch: Partial<ColumnChoice>) => change(choices.map(c => c === column ? { ...c, ...patch } : c));
          return <div key={column.source}>
            <label><input type="checkbox" checked={column.enabled} aria-label={'Xuất cột ' + name}
              onChange={e => update({ enabled: e.target.checked })}/></label>
            <input type="text" aria-label={'Tiêu đề cột ' + name} title={name} placeholder={name} maxLength={100}
              value={column.label} disabled={!column.enabled} onChange={e => update({ label: e.target.value })}/>
            <button type="button" disabled={!i} aria-label={'Đưa ' + name + ' lên'} onClick={() => move(i, -1)}><Icon name="arrow-up" size={16}/></button>
            <button type="button" disabled={i === choices.length - 1} aria-label={'Đưa ' + name + ' xuống'} onClick={() => move(i, 1)}><Icon name="arrow-down" size={16}/></button>
          </div>;
        })}
      </div>
    </fieldset>
  </details>;
}
