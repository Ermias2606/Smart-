import React, { useEffect, useState } from 'react';
import { WifiOff, ShieldCheck } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) {
    return (
      <div
        className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full cursor-help"
        title="PWA Offline Ready: All assets, tellers & vault records cached locally in browser storage"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        <span>PWA Offline-Ready</span>
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-full animate-pulse cursor-help"
      title="Operating 100% Offline: All transactions and signatures are preserved in local storage"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-700" />
      <span>Offline Standalone Mode (Local Storage Synced)</span>
    </div>
  );
};
