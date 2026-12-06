import React, { useState } from 'react';
import {
  User,
  Lock,
  Leaf,
  ShieldCheck,
  BarChart3,
  FileCheck2,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { toast } from '../Common/Toast';
import { UserProfile } from '../../types';

interface LoginModalProps {
  onLoginSuccess: (user: UserProfile) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (u = username, p = password) => {
    setIsLoading(true);
    setError('');
    try {
      const res = await apiClient.post('/Auth/login', { tenDangNhap: u, matKhau: p });
      if (res.data?.data?.token) {
        localStorage.setItem('cemis_token', res.data.data.token);
        toast.success(`Đăng nhập thành công! Xin chào ${res.data.data.user?.hoTen || u}`);
        onLoginSuccess(res.data.data.user);
      } else {
        setError('Phản hồi đăng nhập không hợp lệ.');
        toast.error('Phản hồi đăng nhập không hợp lệ.');
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        'Không thể đăng nhập. Vui lòng kiểm tra thông tin hoặc kết nối máy chủ.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-[#F1F5F9] via-[#F8FAFC] to-[#ECFDF5]/60 flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Enterprise Brand Panel */}
      <section className="lg:col-span-6 xl:col-span-7 relative overflow-hidden flex flex-col justify-between px-6 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-12 xl:px-16 xl:py-14 text-white bg-gradient-to-br from-[#0B1222] via-[#0F172A] to-[#0B2E2B] lg:border-r lg:border-emerald-400/15">
        {/* Subtle Architectural Grid & Carbon Ambient Glow */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94A3B8 1px, transparent 1px), linear-gradient(to bottom, #94A3B8 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 18%, #10B981 0%, transparent 45%), radial-gradient(circle at 85% 88%, #0D9488 0%, transparent 48%)',
          }}
        />
        <div className="pointer-events-none absolute -top-28 -left-24 w-80 h-80 rounded-full bg-[#059669]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-16 w-96 h-96 rounded-full bg-[#0D9488]/20 blur-3xl" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-[#059669] to-[#0D9488] flex items-center justify-center text-white shadow-lg shadow-emerald-950/60 ring-1 ring-white/20 shrink-0">
              <Leaf className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-2xl font-extrabold tracking-tight text-white">CEMIS</span>
                <span className="text-[10.5px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                  Enterprise ESG
                </span>
              </div>
              <p className="text-xs text-slate-300/80 mt-0.5">
                Carbon &amp; GHG Management Platform
              </p>
            </div>
          </div>
        </div>

        {/* Hero Title & Feature Pillars */}
        <div className="relative z-10 my-8 lg:my-6 max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-emerald-400/25 text-emerald-200 text-xs font-medium backdrop-blur-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>ISO 14064-1 · GHG Protocol · Nghị định 06/2022/NĐ-CP</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-[1.45rem] sm:text-[1.85rem] lg:text-[1.95rem] xl:text-[2.25rem] font-extrabold tracking-[0.01em] leading-[1.32] text-white uppercase">
              HỆ THỐNG QUẢN LÝ VÀ BÁO CÁO DẤU CHÂN CARBON CHO DOANH NGHIỆP
            </h1>
            <div className="w-16 h-1 rounded-full bg-gradient-to-r from-[#10B981] to-[#14B8A6]" />
            <p className="text-sm text-slate-300/90 leading-relaxed max-w-xl">
              Nền tảng kiểm kê phát thải Scope 1, Scope 2, Scope 3 đa cơ sở với quy trình thẩm định minh bạch, lưu trữ minh chứng kiểm toán và xuất báo cáo chuẩn Bộ TN&amp;MT &amp; GRI.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
            <div className="p-4 rounded-2xl bg-white/[0.045] hover:bg-white/[0.07] border border-white/10 backdrop-blur-xs transition-colors flex flex-col gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div className="text-[13px] font-bold text-white">Kiểm kê Scope 1–3</div>
              <p className="text-xs text-slate-300/80 leading-relaxed">
                Hệ số EF IPCC AR5/AR6 &amp; Bộ TN&amp;MT tự động quy đổi tCO₂e.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.045] hover:bg-white/[0.07] border border-white/10 backdrop-blur-xs transition-colors flex flex-col gap-2">
              <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-400/20 text-teal-300 flex items-center justify-center shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div className="text-[13px] font-bold text-white">Kiểm toán ISO 14064-3</div>
              <p className="text-xs text-slate-300/80 leading-relaxed">
                Đối chiếu hóa đơn VAT, khóa sổ kỳ báo cáo và truy vết Audit Trail.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.045] hover:bg-white/[0.07] border border-white/10 backdrop-blur-xs transition-colors flex flex-col gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-[13px] font-bold text-white">Báo cáo ESG &amp; GRI</div>
              <p className="text-xs text-slate-300/80 leading-relaxed">
                Xuất Excel GRI 305, GRI 302 và PDF kiểm kê KNK có xác nhận.
              </p>
            </div>
          </div>
        </div>

        {/* Refined English Brand Footer */}
        <div className="relative z-10 pt-5 border-t border-white/10 flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-[#10B981] shadow-[0_0_10px_rgba(16,185,129,0.75)] shrink-0" />
          <span className="text-xs sm:text-[13px] font-semibold tracking-[0.22em] uppercase text-emerald-200/90">
            CARBON FOOTPRINT TRACKING
          </span>
        </div>
      </section>

      {/* Right Login Form Panel */}
      <section className="lg:col-span-6 xl:col-span-5 relative flex items-center justify-center px-5 py-8 sm:px-10 sm:py-12 lg:px-10 xl:px-14">
        {/* Soft Ambient Backdrop Syncing Left & Right */}
        <div className="pointer-events-none absolute top-0 right-0 w-72 h-72 rounded-full bg-emerald-500/[0.06] blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 w-72 h-72 rounded-full bg-teal-500/[0.06] blur-3xl" />

        <div className="relative z-10 w-full max-w-[436px] bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] overflow-hidden">
          {/* Top Emerald-Teal Accent Strip */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0F172A] via-[#059669] to-[#0D9488]" />

          <div className="p-6 sm:p-8 lg:p-9 space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-50 text-[#059669] border border-emerald-200/80 text-[11px] font-semibold">
                <Leaf className="w-3.5 h-3.5 shrink-0" />
                <span>Cổng xác thực doanh nghiệp</span>
              </div>
              <h2 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
                Đăng Nhập Hệ Thống
              </h2>
              <p className="text-[13px] text-slate-500 leading-relaxed">
                Sử dụng tài khoản nội bộ được cấp để truy cập bảng điều khiển và dữ liệu kiểm kê phát thải.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLogin();
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="block text-xs font-semibold text-[#1E293B]"
                >
                  Tên đăng nhập
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    placeholder="Nhập tên đăng nhập..."
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="cemis-input pl-10 pr-3.5 py-2.5 text-sm font-medium bg-slate-50/50 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#1E293B]"
                >
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Nhập mật khẩu..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="cemis-input pl-10 pr-10 py-2.5 text-sm font-medium bg-slate-50/50 focus:bg-white"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#047857] hover:to-[#0F766E] active:opacity-95 text-white rounded-xl font-semibold text-sm shadow-lg shadow-emerald-900/15 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang xác thực...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng Nhập</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-[11.5px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
                <span>Xác thực JWT &amp; Phân quyền RBAC</span>
              </span>
              <span className="font-mono text-[11px] text-slate-400 shrink-0">CEMIS ESG</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
