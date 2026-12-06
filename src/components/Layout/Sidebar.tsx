import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  FileSpreadsheet,
  CheckSquare,
  Building2,
  GitBranch,
  Flame,
  FileText,
  ShieldCheck,
  Leaf,
  Users,
  ChevronDown,
  LogOut,
  X,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userRole?: string;
  onLogout: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string | null;
  role?: string[];
  isParent?: boolean;
  group: 'operations' | 'master' | 'governance';
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  userRole = 'super_admin',
  onLogout,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const isReportTabActive = activeTab === 'reports' || activeTab.startsWith('report_');
  const [isReportsOpen, setIsReportsOpen] = useState(true);

  useEffect(() => {
    if (isReportTabActive) {
      setIsReportsOpen(true);
    }
  }, [isReportTabActive]);

  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    onCloseMobile?.();
  };

  const reportSubItems = [
    { id: 'report_kiem_ke_knk_vn', label: 'Kiểm kê KNK (Bộ TN&MT)', badge: 'NĐ 06' },
    { id: 'report_gri_305', label: 'Phát thải KNK (GRI 305)', badge: 'GRI 305' },
    { id: 'report_gri_302', label: 'Tiêu thụ Năng lượng (GRI 302)', badge: 'GRI 302' },
    { id: 'report_audit_trail', label: 'Nhật ký Kiểm toán (Audit Trail)', badge: 'Audit' },
  ];

  const menuItems: MenuItem[] = [
    { id: 'dashboard', label: 'Tổng quan Dashboard', icon: LayoutDashboard, badge: null, group: 'operations' },
    { id: 'activity_data', label: 'Kê khai Dữ liệu (Activity)', icon: FileSpreadsheet, badge: null, group: 'operations' },
    { id: 'approvals', label: 'Thẩm định & Phê duyệt', icon: CheckSquare, badge: null, role: ['super_admin', 'quan_ly_co_so'], group: 'operations' },
    { id: 'facilities', label: 'Cơ sở', icon: Building2, badge: null, group: 'master' },
    { id: 'branches', label: 'Chi nhánh', icon: GitBranch, badge: null, group: 'master' },
    { id: 'emission_factors', label: 'Hệ số Phát thải (EF)', icon: Flame, badge: 'IPCC', group: 'master' },
    { id: 'reports', label: 'Xuất Báo cáo ESG / KNK', icon: FileText, badge: 'GRI', isParent: true, group: 'governance' },
    { id: 'users', label: 'Người dùng & Phân quyền', icon: Users, badge: 'RBAC', role: ['super_admin'], group: 'governance' },
  ];

  const visibleMenuItems = menuItems.filter((item) => {
    if (!item.role) return true;
    return item.role.includes(userRole);
  });

  const groups: { key: MenuItem['group']; label: string }[] = [
    { key: 'operations', label: 'Vận hành & Kiểm kê' },
    { key: 'master', label: 'Tổ chức & Hệ số chuẩn' },
    { key: 'governance', label: 'Báo cáo & Quản trị' },
  ];

  const renderMenuItem = (item: MenuItem) => {
    const Icon = item.icon;

    if (item.isParent) {
      return (
        <div key={item.id} className="space-y-1">
          <button
            type="button"
            title={item.label}
            onClick={() => {
              if (!isReportsOpen) {
                setIsReportsOpen(true);
                if (!isReportTabActive) {
                  handleSelectTab('report_kiem_ke_knk_vn');
                }
              } else {
                setIsReportsOpen(false);
              }
            }}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] leading-snug text-left transition-all cursor-pointer ${
              isReportTabActive
                ? 'bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-500/25 font-semibold'
                : 'text-slate-300 hover:bg-white/[0.06] hover:text-white font-medium'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isReportTabActive ? 'text-emerald-400' : 'text-slate-400'
                }`}
              />
              <span className="leading-snug">{item.label}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {item.badge && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-md font-semibold tracking-wide bg-slate-800/90 text-slate-300 border border-slate-700/80">
                  {item.badge}
                </span>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                  isReportsOpen ? 'rotate-180 text-emerald-400' : ''
                }`}
              />
            </div>
          </button>

          {isReportsOpen && (
            <ul className="pl-3 pr-0.5 py-1 space-y-1 border-l border-slate-700/80 ml-4">
              {reportSubItems.map((sub) => {
                const isSubActive = activeTab === sub.id;
                return (
                  <li key={sub.id}>
                    <button
                      type="button"
                      title={sub.label}
                      onClick={() => handleSelectTab(sub.id)}
                      className={`w-full text-left px-2.5 py-2 rounded-lg text-[12.5px] leading-snug transition-all flex items-start justify-between gap-2 cursor-pointer ${
                        isSubActive
                          ? 'bg-[#059669] text-white font-semibold shadow-sm shadow-emerald-950/50'
                          : 'text-slate-300 hover:text-white hover:bg-white/[0.06] font-medium'
                      }`}
                    >
                      <span className="leading-snug break-words">{sub.label}</span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 mt-0.5 ${
                          isSubActive
                            ? 'bg-emerald-800/80 text-emerald-50'
                            : 'bg-slate-800/90 text-slate-400'
                        }`}
                      >
                        {sub.badge}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      );
    }

    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        title={item.label}
        onClick={() => handleSelectTab(item.id)}
        className={`relative w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] leading-snug text-left transition-all cursor-pointer group ${
          isActive
            ? 'bg-gradient-to-r from-[#059669] to-[#0D9488] text-white font-semibold shadow-md shadow-emerald-950/50'
            : 'text-slate-300 hover:bg-white/[0.06] hover:text-white font-medium'
        }`}
      >
        {isActive && (
          <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-emerald-200" />
        )}
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon
            className={`w-4 h-4 shrink-0 transition-colors ${
              isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
            }`}
          />
          <span className="leading-snug break-words">{item.label}</span>
        </div>
        {item.badge && (
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold tracking-wide shrink-0 ${
              isActive
                ? 'bg-black/20 text-emerald-50'
                : 'bg-slate-800/90 text-slate-300 border border-slate-700/80'
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <aside className="w-[292px] xl:w-[304px] bg-[#0F172A] text-slate-300 flex flex-col h-full min-h-0 border-r border-slate-800/90 shrink-0 select-none relative overflow-hidden">
      {/* Subtle top ambient ESG glow */}
      <div className="pointer-events-none absolute -top-20 -left-16 w-56 h-56 rounded-full bg-emerald-500/10 blur-3xl" />

      {/* Brand Header */}
      <div className="relative z-10 shrink-0 px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#059669] to-[#0D9488] flex items-center justify-center text-white shadow-lg shadow-emerald-950/70 ring-1 ring-white/15 shrink-0">
            <Leaf className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base text-white tracking-tight">CEMIS</h1>
              <span className="text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded-md font-semibold tracking-wider">
                ESG
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-tight mt-0.5">Carbon &amp; GHG Platform</p>
          </div>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng thanh điều hướng"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Compliance Standard Pill */}
      <div className="relative z-10 shrink-0 px-4 py-2.5 mx-3.5 mt-3 mb-1.5 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/20 text-emerald-200 flex items-center gap-2.5">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs font-semibold text-emerald-200 leading-tight">
            ISO 14064-1 · GHG Protocol
          </div>
          <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
            Chuẩn NĐ 06/2022 &amp; GRI 305
          </div>
        </div>
      </div>

      {/* Grouped Navigation */}
      <nav
        aria-label="Điều hướng phân hệ"
        className="relative z-10 flex-1 min-h-0 px-3 pt-2 pb-4 space-y-4 overflow-y-auto overscroll-contain sidebar-scroll"
      >
        {groups.map((group) => {
          const itemsInGroup = visibleMenuItems.filter((i) => i.group === group.key);
          if (itemsInGroup.length === 0) return null;

          return (
            <div key={group.key} className="space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 pt-1 pb-1">
                {group.label}
              </div>
              {itemsInGroup.map(renderMenuItem)}
            </div>
          );
        })}
      </nav>

      {/* Footer Logout */}
      <div className="relative z-10 shrink-0 p-3.5 border-t border-slate-800/80 bg-slate-950/30">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-slate-300 hover:bg-rose-500/15 hover:text-rose-300 border border-transparent hover:border-rose-500/25 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Đăng xuất hệ thống</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:flex h-screen shrink-0">{sidebarContent}</div>

      {/* Tablet / Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex animate-fade-in">
          <div
            className="fixed inset-0 bg-[#0F172A]/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
