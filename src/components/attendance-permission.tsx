'use client';

import { useEffect, useRef } from 'react';
import { Icon } from './icons';
import './attendance-permission.css';

export type Access = 'location' | 'camera';

function instructions(location: boolean) {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const embedded = /Zalo|FBAN|FBAV|FB_IAB|Instagram|; wv\)/i.test(ua);
  const safari = ios && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  const permission = location ? 'Vị trí' : 'Camera';
  const app = /CriOS|Chrome\//.test(ua) ? 'Chrome' : safari ? 'Safari' : 'trình duyệt';
  if (embedded) return [
    'Mở menu ⋯ rồi chọn Mở bằng ' + (ios ? 'Safari' : 'Chrome') + '.',
    'Nếu không có tùy chọn này, hãy sao chép liên kết và mở trong trình duyệt.',
    'Vào lại trang điểm danh và chọn Cho phép khi được hỏi.',
  ];
  const system = location ? 'Dịch vụ định vị' : 'Camera';
  return [
    safari ? 'Trong Safari, mở menu cạnh thanh địa chỉ → Cài đặt trang web → ' + permission + ' → Hỏi hoặc Cho phép.'
      : ios ? 'Mở Cài đặt trên iPhone → Ứng dụng → ' + app + ' và kiểm tra quyền ' + permission + '.'
      : 'Mở biểu tượng cạnh thanh địa chỉ → Quyền của trang web → ' + permission + ' → Cho phép.',
    ios ? 'Trong Cài đặt → Quyền riêng tư & Bảo mật → ' + system + ', kiểm tra quyền của ' +
      (safari && location ? 'Trang web Safari' : app) + (location ? ' và bật Vị trí chính xác.' : '.')
      : 'Kiểm tra quyền ' + permission + ' của ' + app + ' trong cài đặt thiết bị.',
    'Quay lại trang này và nhấn thử lại.',
  ];
}

export function AttendancePermission({ kind, busy, error, onAllow, onClose }: {
  kind: Access; busy: boolean; error: string; onAllow: () => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const help = useRef<HTMLDetailsElement>(null);
  const gps = kind === 'location';
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => {
    if (error && help.current) help.current.open = true;
  }, [error]);

  return <dialog ref={dialog} className="access-sheet" aria-labelledby="access-heading" aria-describedby="access-copy"
    onCancel={e => { e.preventDefault(); onClose(); }}>
    <div className="access-art" aria-hidden="true">
      <span>{gps ? <Icon name="map-pin" size={34}/> :
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M3 6.5h4L9 4h6l2 2.5h4a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>
        </svg>}</span>
    </div>
    <button className="access-close" type="button" aria-label="Đóng hướng dẫn" onClick={onClose}><Icon name="close" size={18}/></button>
    <div className="access-body">
      <h2 id="access-heading">{gps ? 'Xác minh vị trí' : 'Cho phép dùng camera'}</h2>
      <p id="access-copy">{gps ? 'ContestFlow gửi vị trí của bạn đến máy chủ để kiểm tra khoảng cách tới địa điểm sự kiện.' :
        'Bạn sẽ xem được ảnh và có thể chụp lại trước khi gửi cho ban tổ chức. Camera không thu âm.'}</p>
      {error && <p className="access-error" role="alert">{error}</p>}
      <button className="button primary-button" type="button" disabled={busy} onClick={onAllow}>
        {busy ? 'Đang chờ phản hồi…' : error ? 'Thử lại' : gps ? 'Cho phép sử dụng vị trí' : 'Cho phép mở camera'}
      </button>
      <p className="access-hint">Chọn <b>Cho phép</b> nếu trình duyệt hỏi.</p>
      <details ref={help}>
        <summary>Không thấy yêu cầu cấp quyền?<Icon name="chevron-down" size={17}/></summary>
        <ol>{instructions(gps).map(step => <li key={step}>{step}</li>)}</ol>
      </details>
    </div>
  </dialog>;
}
