'use client';

import { useEffect } from 'react';

export function useUnsavedNavigation(hasUnsavedChanges: () => boolean) {
  useEffect(() => {
    function confirmNavigation(event: MouseEvent) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const target = new URL(link.href);
      if (target.origin !== location.origin || target.pathname === location.pathname || !hasUnsavedChanges()) return;
      if (!window.confirm('Bạn có thay đổi chưa lưu. Bạn muốn rời trang?')) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    function confirmUnload(event: BeforeUnloadEvent) {
      if (!hasUnsavedChanges()) return;
      event.preventDefault();
      event.returnValue = true;
    }
    document.addEventListener('click', confirmNavigation, true);
    window.addEventListener('beforeunload', confirmUnload);
    return () => {
      document.removeEventListener('click', confirmNavigation, true);
      window.removeEventListener('beforeunload', confirmUnload);
    };
  }, [hasUnsavedChanges]);
}
