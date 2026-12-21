import { useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { canInstall, isInstalled, promptInstall } = usePWAInstall();
  if (!canInstall || isInstalled) return null;

  return (
    <button
      type="button"
      onClick={() => void promptInstall()}
      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FF2D55]/35 bg-[#FF2D55]/10 px-3 py-2 text-xs font-bold text-[#FF2D55] hover:bg-[#FF2D55]/20 transition-colors"
    >
      <Download className="h-3.5 w-3.5" />
      <span>تثبيت تطبيق نبض</span>
    </button>
  );
}

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="fixed top-0 inset-x-0 z-[80] flex items-center justify-center gap-2 bg-amber-500 px-3 py-1.5 text-xs font-bold text-[#0B0C10]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>أنت تتصفح في وضع عدم الاتصال — ستُستأنف المزامنة فور عودة الإنترنت.</span>
    </div>
  );
}
