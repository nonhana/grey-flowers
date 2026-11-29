import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

import { toast } from '@/lib/toast';

export const PwaBridge = () => {
  const {
    offlineReady: [offlineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  // 外部系统同步：service worker 的离线就绪状态 → toast。
  useEffect(() => {
    if (offlineReady) {
      toast.success('已可离线使用');
    }
  }, [offlineReady]);

  // 外部系统同步：service worker 等待中的新版本 → 可刷新 toast。
  useEffect(() => {
    if (!needRefresh) return;

    const refreshApp = async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg?.waiting) {
        window.location.reload();
        return;
      }
      await updateServiceWorker(true);
    };

    toast('新版本可用', {
      id: 'pwa-need-refresh',
      action: {
        label: '刷新',
        onClick: () => {
          void refreshApp();
        },
      },
      duration: Infinity,
    });
  }, [needRefresh, updateServiceWorker]);

  return null;
};
