import { useEffect, useState } from 'react';
import { CheckCircle2, WifiOff } from 'lucide-react';

const getInitialOnlineState = () => {
  if (typeof navigator === 'undefined') return true;

  return navigator.onLine;
};

const OfflineBanner = () => {
  const [isOnline, setIsOnline] = useState(getInitialOnlineState);
  const [showRestored, setShowRestored] = useState(false);

  useEffect(() => {
    const handleOffline = () => {
      setIsOnline(false);
      setShowRestored(false);
    };
    const handleOnline = () => {
      setIsOnline(true);
      setShowRestored(true);
      window.setTimeout(() => setShowRestored(false), 3200);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (isOnline && !showRestored) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-[70] mx-auto max-w-xl rounded-2xl border border-white/70 bg-fw-dark-blue px-5 py-4 text-white shadow-2xl shadow-slate-900/25 backdrop-blur-xl dark:border-white/10 md:bottom-6"
    >
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isOnline ? 'bg-fw-green' : 'bg-amber-500'}`}>
          {isOnline ? <CheckCircle2 size={18} aria-hidden="true" /> : <WifiOff size={18} aria-hidden="true" />}
        </div>
        <div>
          <p className="text-sm font-black">{isOnline ? 'Connection restored' : 'You are offline'}</p>
          <p className="mt-1 text-xs font-bold leading-relaxed text-white/65">
            {isOnline
              ? 'Live availability, bookings, and payment status can refresh again.'
              : 'You can keep browsing loaded content. New searches and bookings will resume when your connection returns.'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default OfflineBanner;
