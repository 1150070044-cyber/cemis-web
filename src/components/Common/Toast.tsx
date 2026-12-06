import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'warning' | 'error' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

type ToastListener = (toasts: ToastItem[]) => void;

class ToastManager {
  private toasts: ToastItem[] = [];
  private listeners: Set<ToastListener> = new Set();

  private notify() {
    this.listeners.forEach((listener) => listener([...this.toasts]));
  }

  public subscribe(listener: ToastListener) {
    this.listeners.add(listener);
    listener([...this.toasts]);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public show(type: ToastType, message: string, title?: string, duration = 4200) {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const newToast: ToastItem = { id, type, message, title, duration };
    this.toasts.push(newToast);
    this.notify();

    if (duration > 0) {
      setTimeout(() => {
        this.remove(id);
      }, duration);
    }
  }

  public remove(id: string) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notify();
  }

  public success(message: string, title?: string) {
    this.show('success', message, title ?? 'Thành công');
  }

  public warning(message: string, title?: string) {
    this.show('warning', message, title ?? 'Cảnh báo');
  }

  public error(message: string, title?: string) {
    this.show('error', message, title ?? 'Đã xảy ra lỗi');
  }

  public info(message: string, title?: string) {
    this.show('info', message, title ?? 'Thông báo');
  }
}

export const toast = new ToastManager();

if (typeof window !== 'undefined') {
  (window as any).toast = toast;
}

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return toast.subscribe((updatedToasts) => {
      setToasts(updatedToasts);
    });
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none">
      {toasts.map((t) => {
        let config = {
          accent: 'bg-[#059669]',
          border: 'border-emerald-200/80',
          iconBg: 'bg-emerald-50 text-[#059669]',
          icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
          title: t.title || 'Thành công',
        };

        if (t.type === 'error') {
          config = {
            accent: 'bg-rose-600',
            border: 'border-rose-200/80',
            iconBg: 'bg-rose-50 text-rose-600',
            icon: <AlertCircle className="w-4 h-4 shrink-0" />,
            title: t.title || 'Đã xảy ra lỗi',
          };
        } else if (t.type === 'warning') {
          config = {
            accent: 'bg-amber-500',
            border: 'border-amber-200/80',
            iconBg: 'bg-amber-50 text-amber-600',
            icon: <AlertTriangle className="w-4 h-4 shrink-0" />,
            title: t.title || 'Cảnh báo',
          };
        } else if (t.type === 'info') {
          config = {
            accent: 'bg-[#0D9488]',
            border: 'border-teal-200/80',
            iconBg: 'bg-teal-50 text-[#0D9488]',
            icon: <Info className="w-4 h-4 shrink-0" />,
            title: t.title || 'Thông tin',
          };
        }

        return (
          <div
            key={t.id}
            className={`pointer-events-auto relative overflow-hidden flex items-start gap-3 p-4 pl-5 rounded-2xl bg-white/98 border ${config.border} shadow-xl backdrop-blur-md animate-slide-in-right`}
            role="alert"
          >
            <span className={`absolute left-0 top-0 bottom-0 w-1 ${config.accent}`} />

            <div className={`p-2 rounded-xl shrink-0 ${config.iconBg}`}>
              {config.icon}
            </div>

            <div className="flex-1 min-w-0 pt-0.5">
              <h4 className="text-[13px] font-bold text-[#0F172A] leading-tight mb-1">
                {config.title}
              </h4>
              <p className="text-[12.5px] leading-relaxed text-slate-600 whitespace-pre-line break-words">
                {t.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => toast.remove(t.id)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
