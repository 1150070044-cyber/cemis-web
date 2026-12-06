import React, { useState, useEffect } from 'react';
import { Leaf, LogOut, ShieldAlert } from 'lucide-react';
import { Sidebar } from './components/Layout/Sidebar';
import { Header } from './components/Layout/Header';
import { DashboardView } from './components/Dashboard/DashboardView';
import { ActivityDataView } from './components/ActivityData/ActivityDataView';
import { ApprovalView } from './components/Approval/ApprovalView';
import { OrganizationView } from './components/Organization/OrganizationView';
import { EmissionFactorsView } from './components/EmissionFactors/EmissionFactorsView';
import { ReportsView } from './components/Reports/ReportsView';
import { UserManagementView } from './components/UserManagement/UserManagementView';
import { LoginModal } from './components/Auth/LoginModal';
import { ToastContainer } from './components/Common/Toast';
import { UserProfile } from './types';
import { apiClient } from './api/client';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedFacility, setSelectedFacility] = useState<string>('all');
  const [selectedFacilityName, setSelectedFacilityName] = useState<string>('Toàn doanh nghiệp');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('cemis_token');
    if (token) {
      apiClient
        .get('/Auth/me')
        .then((res) => {
          if (res.data?.data) {
            setCurrentUser(res.data.data);
          }
        })
        .catch(() => {
          localStorage.removeItem('cemis_token');
        })
        .finally(() => setCheckingSession(false));
    } else {
      setCheckingSession(false);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('cemis_token');
    setCurrentUser(null);
    setActiveTab('dashboard');
    setSelectedFacility('all');
    setSelectedFacilityName('Toàn doanh nghiệp');
    setMobileMenuOpen(false);
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-[#0F172A] text-emerald-400 flex items-center justify-center shadow-lg mb-4 animate-pulse">
          <Leaf className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold text-[#0F172A]">CEMIS — Carbon &amp; GHG Platform</p>
        <p className="text-xs text-slate-500 mt-1">Đang kiểm tra phiên đăng nhập...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <ToastContainer />
        <LoginModal onLoginSuccess={setCurrentUser} />
      </>
    );
  }

  if (currentUser.maVaiTro !== 'super_admin' && !currentUser.idToChuc) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <ToastContainer />
        <div className="cemis-card max-w-md w-full p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Tài khoản chưa được phân công cơ sở
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Tài khoản <strong>{currentUser.hoTen}</strong> (@{currentUser.tenDangNhap}) chưa được gắn vào cơ sở trực thuộc. Vui lòng liên hệ quản trị viên hệ thống để được phân quyền.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
    );
  }

  const effectiveFacility =
    currentUser.maVaiTro === 'super_admin'
      ? selectedFacility
      : currentUser.idToChuc
        ? String(currentUser.idToChuc)
        : '';

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden text-[#1E293B]">
      <ToastContainer />

      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        userRole={currentUser?.maVaiTro}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          currentUser={currentUser}
          selectedFacility={effectiveFacility}
          setSelectedFacility={setSelectedFacility}
          selectedYear={selectedYear}
          setSelectedYear={setSelectedYear}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLogout={handleLogout}
          onNavigateDashboard={() => setActiveTab('dashboard')}
          onSelectedFacilityNameChange={setSelectedFacilityName}
        />

        {/* View Switcher Container */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-[1600px] mx-auto">
            {activeTab === 'dashboard' && (
              <DashboardView
                selectedFacility={effectiveFacility}
                selectedFacilityName={selectedFacilityName}
                selectedYear={selectedYear}
              />
            )}

            {activeTab === 'activity_data' && (
              <ActivityDataView
                selectedFacility={effectiveFacility}
                selectedYear={selectedYear}
                userRole={currentUser.maVaiTro}
              />
            )}

            {activeTab === 'approvals' && (
              <ApprovalView
                selectedFacility={effectiveFacility}
                selectedYear={selectedYear}
              />
            )}

            {activeTab === 'facilities' && (
              <OrganizationView
                key="facilities"
                mode="facilities"
                canManage={currentUser.maVaiTro === 'super_admin'}
              />
            )}

            {activeTab === 'branches' && (
              <OrganizationView
                key="branches"
                mode="branches"
                canManage={currentUser.maVaiTro === 'super_admin'}
              />
            )}

            {activeTab === 'emission_factors' && (
              <EmissionFactorsView canManage={currentUser.maVaiTro === 'super_admin'} />
            )}

            {(activeTab === 'reports' || activeTab.startsWith('report_')) && (
              <ReportsView
                reportType={
                  activeTab === 'report_gri_305'
                    ? 'gri_305_phat_thai'
                    : activeTab === 'report_gri_302'
                      ? 'gri_302_nang_luong'
                      : activeTab === 'report_audit_trail'
                        ? 'audit_trail'
                        : 'kiem_ke_knk_vn'
                }
                onSelectReportType={(type) => {
                  if (type === 'gri_305_phat_thai') setActiveTab('report_gri_305');
                  else if (type === 'gri_302_nang_luong') setActiveTab('report_gri_302');
                  else if (type === 'audit_trail') setActiveTab('report_audit_trail');
                  else setActiveTab('report_kiem_ke_knk_vn');
                }}
                selectedFacility={effectiveFacility}
                selectedYear={selectedYear}
                currentUser={currentUser}
              />
            )}

            {activeTab === 'users' && <UserManagementView />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
