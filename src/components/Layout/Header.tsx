import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  LogOut,
  Menu,
  Shield,
} from 'lucide-react';
import { Alert, UserProfile } from '../../types';
import { apiClient } from '../../api/client';

interface HeaderProps {
  currentUser: UserProfile | null;
  selectedFacility: string;
  setSelectedFacility: (val: string) => void;
  selectedYear: number;
  setSelectedYear: (val: number) => void;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
  onNavigateDashboard?: () => void;
  onSelectedFacilityNameChange?: (name: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  selectedFacility,
  setSelectedFacility,
  selectedYear,
  setSelectedYear,
  onOpenMobileMenu,
  onLogout,
  onNavigateDashboard,
  onSelectedFacilityNameChange,
}) => {
  const [facilities, setFacilities] = useState<{ id: number; tenToChuc: string }[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentUser?.maVaiTro === 'super_admin') {
      apiClient
        .get('/ToChuc/flat')
        .then((res) => setFacilities(res.data?.data || []))
        .catch(() => setFacilities([]));
    }
  }, [currentUser?.maVaiTro]);

  const currentFacilityLabel =
    currentUser?.maVaiTro === 'super_admin'
      ? selectedFacility === 'all'
        ? 'Tất cả Cơ sở (Toàn doanh nghiệp)'
        : facilities.find((f) => String(f.id) === selectedFacility)?.tenToChuc ||
          `Cơ sở #${selectedFacility}`
      : currentUser?.tenToChuc || 'Chưa được phân công cơ sở';

  useEffect(() => {
    if (!onSelectedFacilityNameChange) return;
    if (currentUser?.maVaiTro === 'super_admin') {
      if (selectedFacility === 'all') {
        onSelectedFacilityNameChange('Toàn doanh nghiệp');
      } else {
        const match = facilities.find((f) => String(f.id) === selectedFacility);
        onSelectedFacilityNameChange(match?.tenToChuc || `Cơ sở #${selectedFacility}`);
      }
    } else {
      onSelectedFacilityNameChange(currentUser?.tenToChuc || 'Cơ sở trực thuộc');
    }
  }, [selectedFacility, facilities, currentUser, onSelectedFacilityNameChange]);

  useEffect(() => {
    const facilityParam = selectedFacility !== 'all' ? `toChucId=${selectedFacility}&` : '';
    apiClient
      .get(`/Dashboard/alerts?${facilityParam}daXuLy=false`)
      .then((res) => setAlerts(res.data?.data || []))
      .catch(() => setAlerts([]));
  }, [selectedFacility, selectedYear]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const initials = currentUser?.hoTen
    ? currentUser.hoTen
        .split(' ')
        .filter(Boolean)
        .slice(-2)
        .map((w) => w.charAt(0).toUpperCase())
        .join('')
    : 'U';

  return (
    <header className="min-h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 lg:px-6 py-2 flex items-center justify-between gap-3 sticky top-0 z-30">
      {/* Left: Mobile Trigger + Global Context Selectors */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Mở menu điều hướng"
          className="lg:hidden p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0F172A] transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Facility selector — widened & tooltip-enabled so full facility name is clearly visible */}
        <div
          title={currentFacilityLabel}
          className="flex items-center gap-2 bg-[#F8FAFC] hover:bg-slate-100/80 border border-slate-200/90 rounded-xl px-3 py-2 text-[13px] text-slate-700 transition-colors min-w-0 w-full max-w-[260px] sm:max-w-[340px] md:max-w-[380px] xl:max-w-[440px]"
        >
          <Building2 className="w-4 h-4 text-[#059669] shrink-0" />
          <span className="hidden sm:inline text-slate-500 font-medium shrink-0">Cơ sở:</span>
          {currentUser?.maVaiTro === 'super_admin' ? (
            <select
              aria-label="Chọn cơ sở"
              title={currentFacilityLabel}
              value={selectedFacility}
              onChange={(e) => setSelectedFacility(e.target.value)}
              className="bg-transparent font-semibold outline-none cursor-pointer text-[#0F172A] w-full min-w-0 pr-1"
            >
              <option value="all">Tất cả Cơ sở (Toàn doanh nghiệp)</option>
              {facilities.map((f) => (
                <option key={f.id} value={String(f.id)}>
                  {f.tenToChuc}
                </option>
              ))}
            </select>
          ) : (
            <span
              title={currentFacilityLabel}
              className="font-semibold text-[#0F172A] truncate"
            >
              {currentFacilityLabel}
            </span>
          )}
        </div>

        {/* Year Selector */}
        <div
          title={`Năm kiểm kê: ${selectedYear}`}
          className="flex items-center gap-2 bg-[#F8FAFC] hover:bg-slate-100/80 border border-slate-200/90 rounded-xl px-3 py-2 text-[13px] text-slate-700 transition-colors shrink-0"
        >
          <Calendar className="w-4 h-4 text-[#0D9488] shrink-0" />
          <span className="hidden md:inline text-slate-500 font-medium">Năm:</span>
          <select
            aria-label="Chọn năm kiểm kê"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="bg-transparent font-semibold outline-none cursor-pointer text-[#0F172A]"
          >
            <option value={2026}>2026 (Hiện tại)</option>
            <option value={2025}>2025</option>
            <option value={2024}>2024</option>
          </select>
        </div>
      </div>

      {/* Right: Notifications & Account Menu */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Thông báo cảnh báo phát thải"
            title="Cảnh báo phát thải"
            className={`relative p-2.5 rounded-xl border transition-all cursor-pointer ${
              notifOpen
                ? 'bg-emerald-50 border-emerald-200 text-[#059669]'
                : 'bg-white border-slate-200/80 text-slate-500 hover:bg-slate-50 hover:text-[#0F172A]'
            }`}
          >
            <Bell className="w-4 h-4" />
            {alerts.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                {alerts.length > 9 ? '9+' : alerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-50 animate-scale-in">
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                <div className="text-[13px] font-bold text-[#0F172A]">
                  Cảnh báo định mức phát thải
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  {alerts.length} chưa xử lý
                </span>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {alerts.length === 0 ? (
                  <div className="p-6 text-center">
                    <CheckCircle2 className="w-7 h-7 text-[#059669] mx-auto mb-2" />
                    <p className="text-[13px] font-semibold text-[#0F172A]">
                      Hệ thống vận hành ổn định
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Không có cảnh báo vượt ngưỡng phát thải nào.
                    </p>
                  </div>
                ) : (
                  alerts.slice(0, 5).map((alert) => (
                    <div
                      key={alert.id}
                      className="p-3.5 hover:bg-slate-50/80 transition-colors flex items-start gap-2.5"
                    >
                      <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600 shrink-0 mt-0.5">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold text-[#0F172A] truncate">
                            {alert.tieuDe}
                          </span>
                          <span className="text-[11px] font-semibold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded shrink-0">
                            +{alert.phanTramVuot}%
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                          {alert.noiDung}
                        </p>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {alert.tenToChuc}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {onNavigateDashboard && alerts.length > 0 && (
                <div className="p-2.5 bg-slate-50 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigateDashboard();
                    }}
                    className="w-full py-2 rounded-xl text-xs font-semibold text-[#059669] hover:bg-emerald-50 transition-colors cursor-pointer"
                  >
                    Xem &amp; xử lý trên Dashboard
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Account Pill + Dropdown */}
        {currentUser && (
          <div className="relative pl-2 sm:pl-3 border-l border-slate-200" ref={userMenuRef}>
            <button
              type="button"
              title={`${currentUser.hoTen} — ${currentUser.tenVaiTro}`}
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 py-1 px-2 rounded-xl hover:bg-slate-100/80 transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0F172A] to-slate-700 text-emerald-400 flex items-center justify-center font-bold text-xs shadow-xs ring-1 ring-slate-900/10">
                {initials}
              </div>
              <div className="hidden sm:block text-left max-w-[165px]">
                <div className="text-[13px] font-bold text-[#0F172A] leading-tight truncate">
                  {currentUser.hoTen}
                </div>
                <div className="text-[11px] text-[#059669] font-semibold truncate">
                  {currentUser.tenVaiTro}
                </div>
              </div>
              <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-slate-400" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-68 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-50 animate-scale-in">
                <div className="p-4 bg-slate-50/70 border-b border-slate-100 space-y-1.5">
                  <div className="text-[13px] font-bold text-[#0F172A]">{currentUser.hoTen}</div>
                  <div className="text-xs text-slate-500 font-mono">
                    @{currentUser.tenDangNhap}
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#059669] bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-full">
                    <Shield className="w-3 h-3" />
                    {currentUser.tenVaiTro}
                  </div>
                  {currentUser.tenToChuc && (
                    <div
                      title={currentUser.tenToChuc}
                      className="text-xs text-slate-600 pt-1 flex items-center gap-1.5"
                    >
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{currentUser.tenToChuc}</span>
                    </div>
                  )}
                </div>
                <div className="p-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
