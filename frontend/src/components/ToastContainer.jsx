import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useGame } from '../context/GameContext';

const styles = {
  success: 'bg-emerald-600 border-emerald-400 text-white',
  error: 'bg-rose-600 border-rose-400 text-white',
  info: 'bg-arena-800 border-indigo-400/50 text-white',
};

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

const ToastContainer = () => {
  const { toasts, dismissToast } = useGame();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-xs w-full pointer-events-none">
      {toasts.map((toast) => {
        const Icon = icons[toast.type] || Info;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-pop-in flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-xl text-sm font-bold ${
              styles[toast.type] || styles.info
            }`}
          >
            <Icon className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-75 hover:opacity-100 transition-opacity"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default ToastContainer;
