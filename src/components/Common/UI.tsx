import React, { useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Inbox,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react';

interface PageHeaderProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  icon,
  title,
  subtitle,
  badge,
  actions,
}) => (
  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
    <div className="flex items-start gap-3.5 min-w-0">
      <div className="w-11 h-11 rounded-2xl bg-[#0F172A] text-emerald-400 flex items-center justify-center shrink-0 shadow-sm ring-1 ring-slate-900/10">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-[22px] font-bold text-[#0F172A] tracking-tight leading-snug">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="text-[13px] text-slate-500 mt-1 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </div>
    {actions && (
      <div className="flex items-center gap-2.5 flex-wrap shrink-0">
        {actions}
      </div>
    )}
  </div>
);

export const ScopeBadge: React.FC<{ scope?: string; size?: 'sm' | 'md' }> = ({
  scope,
  size = 'sm',
}) => {
  const normalized = (scope || '').toLowerCase().replace(/\s+/g, '_');
  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-[13px]';

  if (normalized.includes('1')) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap bg-orange-50 text-orange-700 border border-orange-200/80 ${padding}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
        Scope 1
      </span>
    );
  }
  if (normalized.includes('2')) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap bg-teal-50 text-[#0D9488] border border-teal-200/80 ${padding}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488] shrink-0" />
        Scope 2
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap bg-indigo-50 text-indigo-700 border border-indigo-200/80 ${padding}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
      Scope 3
    </span>
  );
};

export const ApprovalStatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  if (status === 'da_duyet') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-emerald-50 text-[#059669] border border-emerald-200/80">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Đã duyệt
      </span>
    );
  }
  if (status === 'tu_choi') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-rose-50 text-rose-700 border border-rose-200/80">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        Từ chối
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-amber-50 text-amber-700 border border-amber-200/80">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      Chờ duyệt
    </span>
  );
};

export const ErrorBanner: React.FC<{ message: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => (
  <div
    role="alert"
    className="p-4 bg-rose-50/90 border border-rose-200 rounded-2xl text-[13px] text-rose-800 flex items-center justify-between gap-3"
  >
    <div className="flex items-center gap-2.5">
      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
      <span className="font-medium leading-relaxed">{message}</span>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-rose-100/70 text-rose-700 border border-rose-200 font-semibold text-xs transition-colors cursor-pointer shrink-0"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Thử lại
      </button>
    )}
  </div>
);

export const LoadingState: React.FC<{ message?: string }> = ({
  message = 'Đang tải dữ liệu từ máy chủ...',
}) => (
  <div className="cemis-card p-12 flex flex-col items-center justify-center text-center">
    <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-3">
      <RefreshCw className="w-5 h-5 text-[#059669] animate-spin" />
    </div>
    <p className="text-sm font-semibold text-[#1E293B]">{message}</p>
    <p className="text-[13px] text-slate-400 mt-1">Vui lòng đợi trong giây lát</p>
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="p-12 flex flex-col items-center justify-center text-center">
    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3.5">
      {icon || <Inbox className="w-6 h-6" />}
    </div>
    <h3 className="text-[15px] font-bold text-[#0F172A]">{title}</h3>
    {description && (
      <p className="text-[13px] text-slate-500 mt-1 max-w-md leading-relaxed">
        {description}
      </p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

interface PaginationBarProps {
  totalItems: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  if (totalItems === 0) return null;

  const getPageNumbers = () => {
    const pages: (number | 'ellipsis')[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safePage > 3) pages.push('ellipsis');
      const rangeStart = Math.max(2, safePage - 1);
      const rangeEnd = Math.min(totalPages - 1, safePage + 1);
      for (let i = rangeStart; i <= rangeEnd; i++) pages.push(i);
      if (safePage < totalPages - 2) pages.push('ellipsis');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px]">
      <div className="flex items-center gap-3 text-slate-600 flex-wrap">
        <span>
          Hiển thị <strong className="text-[#0F172A] tabular-nums">{start}–{end}</strong> trong tổng số{' '}
          <strong className="text-[#0F172A] tabular-nums">{totalItems}</strong> bản ghi
        </span>
        {onPageSizeChange && (
          <select
            aria-label="Số dòng mỗi trang"
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 outline-none focus:border-[#059669] cursor-pointer"
          >
            <option value={10}>10 / trang</option>
            <option value={20}>20 / trang</option>
            <option value={50}>50 / trang</option>
          </select>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Trang trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {getPageNumbers().map((p, idx) =>
            p === 'ellipsis' ? (
              <span key={`e-${idx}`} className="px-2 text-slate-400">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={`min-w-8 h-8 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                  safePage === p
                    ? 'bg-[#0F172A] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {p}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Trang tiếp"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

interface ModalShellProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxWidthClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-lg',
  onClose,
  children,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`bg-white rounded-2xl ${maxWidthClass} w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200/80 animate-scale-in`}
        style={{ boxShadow: 'var(--shadow-modal)' }}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#059669] border border-emerald-200/70 flex items-center justify-center shrink-0">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="font-bold text-base text-[#0F172A] leading-snug truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-[13px] text-slate-500 mt-0.5 leading-snug">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};
