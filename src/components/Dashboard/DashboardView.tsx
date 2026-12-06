import React, { useCallback, useEffect, useState } from 'react';
import {
  Leaf,
  Zap,
  Fuel,
  AlertTriangle,
  TrendingUp,
  Building,
  BarChart3,
  PieChart as PieIcon,
  CheckCircle2,
  Building2,
  Layers,
  Globe,
  RefreshCw,
  Droplets,
  Factory,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { apiClient } from '../../api/client';
import { toast } from '../Common/Toast';
import {
  DashboardSummary,
  MonthlyTrend,
  EmissionBySource,
  Alert,
  FacilityComparison,
} from '../../types';
import {
  EmptyState,
  ErrorBanner,
  PageHeader,
  ScopeBadge,
} from '../Common/UI';
import {
  formatEmission,
  formatExact,
  formatIntensity,
  formatPercent,
  formatQuantity,
} from '../../utils/format';

interface DashboardViewProps {
  selectedFacility: string;
  selectedFacilityName?: string;
  selectedYear: number;
}

const SCOPE_COLORS = {
  Scope1: '#EA580C', // Warm Amber-Orange
  Scope2: '#0D9488', // Enterprise Teal
  Scope3: '#4F46E5', // Deep Indigo
};

const EMPTY_SUMMARY: DashboardSummary = {
  tongPhatThaiTanCo2e: 0,
  scope1TanCo2e: 0,
  scope2TanCo2e: 0,
  scope3TanCo2e: 0,
  phanTramScope1: 0,
  phanTramScope2: 0,
  phanTramScope3: 0,
  tongDienTieuThuKWh: 0,
  tongNhienLieuLit: 0,
  tongSoCoSo: 0,
  soLuongCanhBaoChuaXuLy: 0,
  cuongDoPhatThaiTheoSanPham: 0,
  cuongDoPhatThaiTheoDoanhThu: 0,
  cuongDoPhatThaiTheoDienTich: 0,
  coDuLieuSanLuong: false,
  coDuLieuDoanhThu: false,
  coDuLieuDienTich: false,
};

interface CustomChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
}

const MonthlyTooltip: React.FC<CustomChartTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  const total = payload.reduce((acc, p) => acc + (Number(p.value) || 0), 0);

  return (
    <div className="bg-[#0F172A] text-white rounded-xl p-3.5 shadow-xl border border-slate-700/80 text-[13px] min-w-[220px] space-y-2">
      <div className="font-bold text-slate-200 border-b border-slate-700/80 pb-1.5 flex items-center justify-between gap-3">
        <span>{label}</span>
        <span className="text-emerald-400 font-extrabold tabular-nums">
          {formatEmission(total, 2)} tCO₂e
        </span>
      </div>
      <div className="space-y-1.5">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-slate-300">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.name}</span>
            </div>
            <span className="font-semibold text-white tabular-nums">
              {formatEmission(Number(entry.value) || 0, 2)} t
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const PieTooltip: React.FC<CustomChartTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  return (
    <div className="bg-[#0F172A] text-white rounded-xl px-3.5 py-2.5 shadow-xl border border-slate-700/80 text-[13px]">
      <div className="font-semibold text-slate-200">{item.name}</div>
      <div className="font-bold text-emerald-400 mt-0.5 tabular-nums">
        {formatEmission(Number(item.value) || 0, 2)} tCO₂e
      </div>
      <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
        Chính xác: {formatExact(Number(item.value) || 0)} tCO₂e
      </div>
    </div>
  );
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  selectedFacility,
  selectedFacilityName,
  selectedYear,
}) => {
  const [summary, setSummary] = useState<DashboardSummary>(EMPTY_SUMMARY);
  const [monthlyData, setMonthlyData] = useState<MonthlyTrend[]>([]);
  const [sourceData, setSourceData] = useState<EmissionBySource[]>([]);
  const [facilityData, setFacilityData] = useState<FacilityComparison[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [resolvingId, setResolvingId] = useState<number | null>(null);

  const isEnterpriseScope = selectedFacility === 'all';
  const scopeDisplayName = isEnterpriseScope
    ? 'Toàn doanh nghiệp'
    : selectedFacilityName || `Cơ sở #${selectedFacility}`;

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const facilityParam = selectedFacility !== 'all' ? `toChucId=${selectedFacility}&` : '';
      const [sumRes, trendRes, sourceRes, alertRes, facRes] = await Promise.all([
        apiClient.get(`/Dashboard/summary?${facilityParam}nam=${selectedYear}`),
        apiClient.get(`/Dashboard/monthly-trend?${facilityParam}nam=${selectedYear}`),
        apiClient.get(`/Dashboard/emission-by-source?${facilityParam}nam=${selectedYear}`),
        apiClient.get(`/Dashboard/alerts?${facilityParam}daXuLy=false`),
        apiClient.get(`/Dashboard/facility-comparison?nam=${selectedYear}`),
      ]);

      setSummary(sumRes.data?.data ?? EMPTY_SUMMARY);
      setMonthlyData(Array.isArray(trendRes.data?.data) ? trendRes.data.data : []);
      setSourceData(Array.isArray(sourceRes.data?.data) ? sourceRes.data.data : []);
      setAlerts(Array.isArray(alertRes.data?.data) ? alertRes.data.data : []);
      setFacilityData(Array.isArray(facRes.data?.data) ? facRes.data.data : []);
    } catch (err: any) {
      console.error('Error fetching dashboard stats', err);
      setError(
        err.response?.data?.message ||
          'Không thể tải dữ liệu tổng quan phát thải từ máy chủ. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedFacility, selectedYear]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleResolveAlert = async (id: number) => {
    setResolvingId(id);
    try {
      await apiClient.patch(`/Dashboard/alerts/${id}/resolve`);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      toast.success('Đã xử lý cảnh báo thành công!');
    } catch {
      toast.error('Có lỗi khi xử lý cảnh báo.');
    } finally {
      setResolvingId(null);
    }
  };

  const scopePieData = [
    {
      name: 'Scope 1 (Trực tiếp)',
      shortName: 'Scope 1',
      value: Math.max(0, Number(summary.scope1TanCo2e) || 0),
      percent: Number(summary.phanTramScope1) || 0,
      color: SCOPE_COLORS.Scope1,
    },
    {
      name: 'Scope 2 (Điện lưới)',
      shortName: 'Scope 2',
      value: Math.max(0, Number(summary.scope2TanCo2e) || 0),
      percent: Number(summary.phanTramScope2) || 0,
      color: SCOPE_COLORS.Scope2,
    },
    {
      name: 'Scope 3 (Gián tiếp)',
      shortName: 'Scope 3',
      value: Math.max(0, Number(summary.scope3TanCo2e) || 0),
      percent: Number(summary.phanTramScope3) || 0,
      color: SCOPE_COLORS.Scope3,
    },
  ];

  const hasEmissionData = scopePieData.some((item) => item.value > 0);
  const hasMonthlyValues = monthlyData.some(
    (m) => (m.scope1 || 0) > 0 || (m.scope2 || 0) > 0 || (m.scope3 || 0) > 0
  );

  return (
    <div className="p-5 sm:p-6 lg:p-7 space-y-6">
      {/* Page Header with Explicit Scope Indicator */}
      <PageHeader
        icon={<BarChart3 className="w-5 h-5" />}
        title={`Tổng Quan Phát Thải KNK & ESG (${selectedYear})`}
        subtitle={
          <>
            Dữ liệu tổng hợp theo tiêu chuẩn <strong className="text-[#1E293B]">ISO 14064-1</strong> &amp;{' '}
            <strong className="text-[#1E293B]">GHG Protocol Corporate Standard</strong>
          </>
        }
        badge={
          <span
            title={
              isEnterpriseScope
                ? `Toàn doanh nghiệp (${summary.tongSoCoSo} cơ sở)`
                : `Cơ sở đang chọn: ${scopeDisplayName}`
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border max-w-full ${
              isEnterpriseScope
                ? 'bg-[#0F172A] text-emerald-300 border-slate-800'
                : 'bg-teal-50 text-[#0D9488] border-teal-200'
            }`}
          >
            {isEnterpriseScope ? (
              <Globe className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Factory className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">
              {isEnterpriseScope
                ? `Toàn doanh nghiệp (${summary.tongSoCoSo} cơ sở)`
                : `Cơ sở đang chọn: ${scopeDisplayName}`}
            </span>
          </span>
        }
        actions={
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-[13px] font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#059669]' : ''}`} />
            <span>Làm mới dữ liệu</span>
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

      {/* Active Emission Threshold Alert Banner */}
      {alerts.length > 0 && (
        <div className="p-4 sm:p-5 bg-amber-50/90 border border-amber-200/90 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-4 text-amber-950 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[13px] font-bold text-amber-950">{alerts[0].tieuDe}</span>
              <span className="px-2 py-0.5 bg-amber-200/80 text-amber-900 rounded-md font-mono font-bold text-[11px]">
                Vượt {formatPercent(alerts[0].phanTramVuot)}
              </span>
              {alerts.length > 1 && (
                <span className="text-xs font-semibold text-amber-700">
                  (+{alerts.length - 1} cảnh báo khác)
                </span>
              )}
            </div>
            <p className="text-[13px] text-amber-800/90 mt-1 leading-relaxed">{alerts[0].noiDung}</p>
          </div>
          <button
            type="button"
            disabled={resolvingId === alerts[0].id}
            onClick={() => handleResolveAlert(alerts[0].id)}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-[13px] font-semibold transition-colors shrink-0 cursor-pointer disabled:opacity-60"
          >
            {resolvingId === alerts[0].id ? 'Đang xử lý...' : 'Đánh dấu đã xử lý'}
          </button>
        </div>
      )}

      {/* 4 Premium KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-6 h-[168px] animate-pulse ${
                idx === 0
                  ? 'bg-slate-800'
                  : 'bg-white border border-slate-200'
              }`}
            >
              <div className={`h-3 w-32 rounded ${idx === 0 ? 'bg-slate-700' : 'bg-slate-200'}`} />
              <div className={`h-8 w-40 rounded mt-5 ${idx === 0 ? 'bg-slate-700' : 'bg-slate-200'}`} />
              <div className={`h-3 w-full rounded mt-6 ${idx === 0 ? 'bg-slate-700' : 'bg-slate-100'}`} />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {/* KPI 1: Total Emissions Hero Card */}
          <div
            className="bg-gradient-to-br from-[#0F172A] via-[#0F172A] to-slate-800 text-white rounded-2xl p-6 shadow-lg shadow-slate-900/15 relative overflow-hidden border border-slate-800 flex flex-col justify-between"
            title={`Giá trị chính xác: ${formatExact(summary.tongPhatThaiTanCo2e)} tCO₂e`}
          >
            <div className="pointer-events-none absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#059669]/20 blur-2xl" />
            <div className="pointer-events-none absolute right-4 top-4 opacity-[0.09]">
              <Leaf className="w-20 h-20" />
            </div>

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-slate-200">
                  {isEnterpriseScope ? 'Tổng Phát Thải Toàn Doanh Nghiệp' : 'Tổng Phát Thải Cơ Sở'}
                </span>
              </div>
              {!isEnterpriseScope && (
                <div
                  title={scopeDisplayName}
                  className="text-xs text-emerald-300/95 font-medium mt-0.5 truncate"
                >
                  {scopeDisplayName}
                </div>
              )}

              <div className="mt-3.5 flex items-baseline gap-2 flex-wrap">
                <span className="text-3xl sm:text-[34px] font-extrabold tracking-tight text-white tabular-nums leading-none">
                  {formatEmission(summary.tongPhatThaiTanCo2e, 2)}
                </span>
                <span className="text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-md">
                  tCO₂e
                </span>
              </div>
            </div>

            <div className="relative z-10 mt-5 pt-3.5 border-t border-slate-700/70 flex flex-col gap-1.5 text-xs text-slate-300">
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <span className="text-slate-300">Cường độ:</span>
                <span className="font-semibold text-white tabular-nums whitespace-nowrap">
                  {summary.coDuLieuDienTich
                    ? `${formatIntensity(summary.cuongDoPhatThaiTheoDienTich)} tCO₂e/m²`
                    : '— tCO₂e/m²'}
                </span>
              </div>
              <div className="flex items-center justify-end">
                <span className="text-[11px] text-emerald-400 font-semibold tracking-wide">
                  Net Zero 2050
                </span>
              </div>
            </div>
          </div>

          {/* KPI 2: Scope 1 */}
          <div
            className="cemis-card cemis-card-interactive p-6 flex flex-col justify-between"
            title={`Scope 1 chính xác: ${formatExact(summary.scope1TanCo2e)} tCO₂e`}
          >
            <div>
              <div className="flex items-center justify-between">
                <ScopeBadge scope="scope_1" />
                <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                  <Fuel className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-[26px] sm:text-[28px] font-extrabold text-[#0F172A] tracking-tight tabular-nums leading-none">
                  {formatEmission(summary.scope1TanCo2e, 2)}
                </span>
                <span className="text-xs font-medium text-slate-500">tCO₂e</span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span
                  title={`Trực tiếp (${formatQuantity(summary.tongNhienLieuLit, 0)} lít)`}
                  className="text-slate-600 truncate"
                >
                  Trực tiếp ({formatQuantity(summary.tongNhienLieuLit, 0)} lít)
                </span>
                <strong className="text-[#0F172A] tabular-nums shrink-0">
                  {formatPercent(summary.phanTramScope1)}
                </strong>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, summary.phanTramScope1 || 0))}%`,
                    backgroundColor: SCOPE_COLORS.Scope1,
                  }}
                />
              </div>
            </div>
          </div>

          {/* KPI 3: Scope 2 */}
          <div
            className="cemis-card cemis-card-interactive p-6 flex flex-col justify-between"
            title={`Scope 2 chính xác: ${formatExact(summary.scope2TanCo2e)} tCO₂e`}
          >
            <div>
              <div className="flex items-center justify-between">
                <ScopeBadge scope="scope_2" />
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-[26px] sm:text-[28px] font-extrabold text-[#0F172A] tracking-tight tabular-nums leading-none">
                  {formatEmission(summary.scope2TanCo2e, 2)}
                </span>
                <span className="text-xs font-medium text-slate-500">tCO₂e</span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span
                  title={`Điện lưới (${formatQuantity(summary.tongDienTieuThuKWh, 0)} kWh)`}
                  className="text-slate-600 truncate"
                >
                  Điện lưới ({formatQuantity(summary.tongDienTieuThuKWh, 0)} kWh)
                </span>
                <strong className="text-[#0F172A] tabular-nums shrink-0">
                  {formatPercent(summary.phanTramScope2)}
                </strong>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, summary.phanTramScope2 || 0))}%`,
                    backgroundColor: SCOPE_COLORS.Scope2,
                  }}
                />
              </div>
            </div>
          </div>

          {/* KPI 4: Scope 3 */}
          <div
            className="cemis-card cemis-card-interactive p-6 flex flex-col justify-between"
            title={`Scope 3 chính xác: ${formatExact(summary.scope3TanCo2e)} tCO₂e`}
          >
            <div>
              <div className="flex items-center justify-between">
                <ScopeBadge scope="scope_3" />
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Droplets className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-[26px] sm:text-[28px] font-extrabold text-[#0F172A] tracking-tight tabular-nums leading-none">
                  {formatEmission(summary.scope3TanCo2e, 2)}
                </span>
                <span className="text-xs font-medium text-slate-500">tCO₂e</span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span
                  title="Gián tiếp khác (Nước, thải)"
                  className="text-slate-600 truncate"
                >
                  Gián tiếp khác (Nước, thải)
                </span>
                <strong className="text-[#0F172A] tabular-nums shrink-0">
                  {formatPercent(summary.phanTramScope3)}
                </strong>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, summary.phanTramScope3 || 0))}%`,
                    backgroundColor: SCOPE_COLORS.Scope3,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Trend Stacked Bar Chart */}
        <div className="lg:col-span-8 cemis-card p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-bold text-[15px] text-[#0F172A] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#059669]" />
                Diễn Biến Phát Thải Theo Tháng ({selectedYear})
              </h2>
              <p className="text-[13px] text-slate-500 mt-0.5">
                Phân bổ lượng phát thải (tCO₂e) theo Scope 1, Scope 2, Scope 3 —{' '}
                <strong className="text-slate-700">{scopeDisplayName}</strong>
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg self-start sm:self-auto shrink-0">
              Đơn vị: tCO₂e
            </span>
          </div>

          <div className="h-[310px] w-full">
            {loading ? (
              <div className="h-full rounded-xl bg-slate-100/80 animate-pulse" />
            ) : !hasMonthlyValues ? (
              <EmptyState
                icon={<BarChart3 className="w-6 h-6" />}
                title={`Chưa có dữ liệu phát thải theo tháng trong năm ${selectedYear}`}
                description="Dữ liệu biểu đồ sẽ tự động hiển thị sau khi hoạt động tiêu thụ được phê duyệt."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyData}
                  margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
                  barCategoryGap="24%"
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="thang"
                    tick={{ fontSize: 12, fill: '#475569', fontWeight: 500 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    width={54}
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatEmission(Number(v), 1)}
                  />
                  <Tooltip content={<MonthlyTooltip />} cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }} />
                  <Legend
                    iconType="circle"
                    iconSize={9}
                    wrapperStyle={{ fontSize: '13px', paddingTop: '14px', color: '#334155' }}
                  />
                  <Bar
                    dataKey="scope1"
                    name="Scope 1 (Trực tiếp)"
                    stackId="a"
                    fill={SCOPE_COLORS.Scope1}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="scope2"
                    name="Scope 2 (Điện lưới)"
                    stackId="a"
                    fill={SCOPE_COLORS.Scope2}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="scope3"
                    name="Scope 3 (Gián tiếp)"
                    stackId="a"
                    fill={SCOPE_COLORS.Scope3}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Scope Proportion Donut Chart */}
        <div className="lg:col-span-4 cemis-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-[15px] text-[#0F172A] flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-[#059669]" />
              Tỷ Trọng Scope 1, 2, 3
            </h2>
            <p className="text-[13px] text-slate-500 mt-0.5">
              Cơ cấu phát thải theo phạm vi — <strong className="text-slate-700">{scopeDisplayName}</strong>
            </p>
          </div>

          <div className="h-[220px] relative my-2">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <div className="w-40 h-40 rounded-full border-[18px] border-slate-100 animate-pulse" />
              </div>
            ) : hasEmissionData ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={scopePieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={88}
                      paddingAngle={3}
                      dataKey="value"
                      stroke="none"
                    >
                      {scopePieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Tổng cộng
                  </span>
                  <span className="text-xl font-extrabold text-[#0F172A] tabular-nums leading-tight mt-0.5">
                    {formatEmission(summary.tongPhatThaiTanCo2e, 2)}
                  </span>
                  <span className="text-xs font-medium text-slate-500">tCO₂e</span>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-[13px] text-slate-400">
                <PieIcon className="w-8 h-8 text-slate-300 mb-2" />
                Chưa có dữ liệu phát thải
              </div>
            )}
          </div>

          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            {scopePieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-[13px] gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-slate-600 truncate" title={item.name}>
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span className="text-xs font-medium text-slate-500">
                    {formatPercent(item.percent)}
                  </span>
                  <span
                    className="font-bold text-[#0F172A] min-w-[68px] text-right"
                    title={`${formatExact(item.value)} tCO₂e`}
                  >
                    {formatEmission(item.value, 2)} t
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Emission Sources Breakdown (Real API Data) */}
      {sourceData.length > 0 && (
        <div className="cemis-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-[15px] text-[#0F172A] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#059669]" />
                Cơ Cấu Theo Nguồn Phát Thải Chính ({selectedYear})
              </h2>
              <p className="text-[13px] text-slate-500 mt-0.5">
                Phân tích tỷ trọng từng nguồn năng lượng / nhiên liệu —{' '}
                <strong className="text-slate-700">{scopeDisplayName}</strong>
              </p>
            </div>
            <span className="text-[13px] text-slate-500">
              {sourceData.length} nguồn phát thải ghi nhận
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sourceData.map((src, idx) => {
              const normScope = (src.phamVi || '').toLowerCase();
              const barColor = normScope.includes('1')
                ? SCOPE_COLORS.Scope1
                : normScope.includes('2')
                  ? SCOPE_COLORS.Scope2
                  : SCOPE_COLORS.Scope3;

              return (
                <div
                  key={`${src.tenNguon}-${idx}`}
                  className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/70 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ScopeBadge scope={src.phamVi} />
                      <span
                        title={src.tenNguon}
                        className="text-[13px] font-bold text-[#0F172A] truncate"
                      >
                        {src.tenNguon}
                      </span>
                    </div>
                    <span
                      className="text-[13px] font-extrabold text-[#0F172A] tabular-nums shrink-0"
                      title={`${formatExact(src.tongTanCo2e)} tCO₂e`}
                    >
                      {formatEmission(src.tongTanCo2e, 2)} tCO₂e
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-slate-200/80 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(2, src.phanTram || 0))}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                    <span className="text-xs font-bold text-slate-600 w-12 text-right tabular-nums">
                      {formatPercent(src.phanTram)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Facility Comparison (Whole Enterprise Context) */}
      <div className="cemis-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-[15px] text-[#0F172A] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#059669]" />
                So Sánh Phát Thải &amp; Cường Độ Giữa Các Cơ Sở ({selectedYear})
              </h2>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                Toàn doanh nghiệp
              </span>
            </div>
            <p className="text-[13px] text-slate-500 mt-0.5">
              Đối chiếu tổng lượng phát thải và chỉ số cường độ (tCO₂e / m² diện tích sàn) phục vụ đánh giá phân cấp
            </p>
          </div>
        </div>

        {loading ? (
          <div className="h-64 rounded-xl bg-slate-100/80 animate-pulse" />
        ) : facilityData.length === 0 ? (
          <EmptyState
            icon={<Building2 className="w-6 h-6" />}
            title={`Chưa có dữ liệu so sánh cơ sở trong năm ${selectedYear}`}
            description="Khi các nhà máy/cơ sở hoàn tất phê duyệt dữ liệu hoạt động, bảng đối chiếu sẽ xuất hiện tại đây."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Grouped Bar Chart */}
            <div className="lg:col-span-8 h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={facilityData}
                  margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
                  barGap={4}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="tenToChuc"
                    tick={{ fontSize: 12, fill: '#475569', fontWeight: 500 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    width={54}
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatEmission(Number(v), 1)}
                  />
                  <Tooltip content={<MonthlyTooltip />} cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }} />
                  <Legend
                    iconType="circle"
                    iconSize={9}
                    wrapperStyle={{ fontSize: '13px', paddingTop: '12px', color: '#334155' }}
                  />
                  <Bar
                    dataKey="scope1"
                    name="Scope 1"
                    fill={SCOPE_COLORS.Scope1}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="scope2"
                    name="Scope 2"
                    fill={SCOPE_COLORS.Scope2}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="scope3"
                    name="Scope 3"
                    fill={SCOPE_COLORS.Scope3}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Intensity Metrics List */}
            <div className="lg:col-span-4 space-y-3 border-t lg:border-t-0 lg:border-l border-slate-200/80 pt-4 lg:pt-0 lg:pl-6 max-h-[280px] overflow-y-auto">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Chỉ Số Cường Độ Theo Cơ Sở
              </div>

              {facilityData.map((f) => {
                const isSelectedRow =
                  !isEnterpriseScope && String(f.idToChuc) === String(selectedFacility);

                return (
                  <div
                    key={f.idToChuc}
                    className={`p-3.5 rounded-xl border space-y-1.5 text-[13px] transition-colors ${
                      isSelectedRow
                        ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-500/20'
                        : 'bg-[#F8FAFC] border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold text-[#0F172A]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span title={f.tenToChuc} className="truncate">
                          {f.tenToChuc}
                        </span>
                        {isSelectedRow && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#059669] text-white shrink-0">
                            Đang chọn
                          </span>
                        )}
                      </div>
                      <span
                        className="text-[#059669] font-extrabold tabular-nums shrink-0"
                        title={`${formatExact(f.tongPhatThai)} tCO₂e`}
                      >
                        {formatEmission(f.tongPhatThai, 2)} t
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-slate-600 text-xs">
                      <span>Cường độ diện tích sàn:</span>
                      <strong className="text-[#1E293B] font-mono tabular-nums shrink-0">
                        {f.coDienTichSan
                          ? `${formatIntensity(f.cuongDoM2)} tCO₂e/m²`
                          : 'Chưa có dữ liệu'}
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ESG Intensity Benchmarks */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="cemis-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#059669] border border-emerald-200/70 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-slate-600">Cường độ / Đơn vị sản phẩm</div>
            <div className="text-lg font-extrabold text-[#0F172A] mt-0.5 tabular-nums truncate">
              {summary.coDuLieuSanLuong
                ? `${formatIntensity(summary.cuongDoPhatThaiTheoSanPham)} tCO₂e/sp`
                : 'Chưa có dữ liệu'}
            </div>
            <div className="text-xs text-[#059669] font-medium mt-0.5">
              Đánh giá hiệu suất sản xuất
            </div>
          </div>
        </div>

        <div className="cemis-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-[#0D9488] border border-teal-200/70 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-slate-600">Cường độ / Doanh thu</div>
            <div className="text-lg font-extrabold text-[#0F172A] mt-0.5 tabular-nums truncate">
              {summary.coDuLieuDoanhThu
                ? `${formatIntensity(summary.cuongDoPhatThaiTheoDoanhThu)} tCO₂e/tỷ VNĐ`
                : 'Chưa có dữ liệu'}
            </div>
            <div className="text-xs text-[#0D9488] font-medium mt-0.5">
              Chỉ số công bố GRI 305-4
            </div>
          </div>
        </div>

        <div className="cemis-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200/70 flex items-center justify-center shrink-0">
            <Building className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-slate-600">Cường độ / Diện tích sàn</div>
            <div className="text-lg font-extrabold text-[#0F172A] mt-0.5 tabular-nums truncate">
              {summary.coDuLieuDienTich
                ? `${formatIntensity(summary.cuongDoPhatThaiTheoDienTich)} tCO₂e/m²`
                : 'Chưa có dữ liệu'}
            </div>
            <div className="text-xs text-indigo-600 font-medium mt-0.5">
              Hiệu quả sử dụng năng lượng
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
