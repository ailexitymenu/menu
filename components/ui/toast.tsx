'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

type Toast = { text: string; error: boolean; key: number };
const ToastContext = createContext<(text: string, error?: boolean) => void>(() => undefined);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const show = useCallback((text: string, error = false) => setToast({ text, error, key: Date.now() }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.error ? 6000 : 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex justify-center">
        {toast && (
          <p key={toast.key} className={`max-w-sm px-4 py-3 text-sm font-medium text-white shadow-lg ${toast.error ? 'bg-red-800' : 'bg-ink'}`}>
            {toast.text}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  );
}
