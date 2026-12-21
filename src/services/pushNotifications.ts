export interface PushSupportInfo {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
}

export function getPushSupportInfo(): PushSupportInfo {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { supported: false, permission: 'unsupported' };
  }
  return {
    supported: true,
    permission: Notification.permission,
  };
}

export async function requestPushPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export async function showLocalPushNotification(
  title: string,
  body: string,
  url = '/'
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/assets/aistudio/logo_46006908.webp',
          badge: '/assets/aistudio/logo_46006908.webp',
          dir: document.documentElement.dir === 'ltr' ? 'ltr' : 'rtl',
          data: { url },
        });
        return true;
      }
    }
    new Notification(title, { body, icon: '/assets/aistudio/logo_46006908.webp' });
    return true;
  } catch {
    return false;
  }
}

export function syncAppBadgeCount(unreadCount: number): void {
  if (typeof navigator === 'undefined') return;
  const nav = navigator as Navigator & {
    setAppBadge?: (count?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  if (unreadCount > 0 && typeof nav.setAppBadge === 'function') {
    void nav.setAppBadge(Math.min(99, unreadCount)).catch(() => {});
  } else if (unreadCount <= 0 && typeof nav.clearAppBadge === 'function') {
    void nav.clearAppBadge().catch(() => {});
  }
}

export function registerNabdServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Service worker registration is non-fatal in restricted preview frames
    });
  });
}
