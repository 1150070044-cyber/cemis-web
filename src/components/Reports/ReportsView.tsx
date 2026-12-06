import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Download,
  Search,
  Filter,
  ExternalLink,
  CheckCircle,
  AlertCircle,
  Calendar,
  RefreshCw,
  Printer,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { apiClient, API_ORIGIN, viewProofFile } from '../../api/client';
import { toast } from '../Common/Toast';
import { DuLieuHoatDong, UserProfile } from '../../types';
import {
  EmptyState,
  ErrorBanner,
  ModalShell,
  PageHeader,
  PaginationBar,
  ScopeBadge,
} from '../Common/UI';
import {
  formatEmissionFactor,
  formatExact,
  formatPeriodLabel,
  formatVietnamDateTime,
} from '../../utils/format';

interface ReportsViewProps {
  selectedFacility: string;
  selectedYear: number;
  reportType?: string;
  onSelectReportType?: (type: string) => void;
  currentUser?: UserProfile | null;
}

// Luôn hiển thị phép tính từ hệ số CO2e hiệu dụng mà API trả về.
// Chuỗi congThucApDung đã lưu trong DB cũ có thể chứa hệ số trước khi
// quy đổi GWP, nên không dùng chuỗi đó để đối chiếu kiểm toán.
const formatAuditFormula = (item: DuLieuHoatDong): string => {
  if (
    item.heSoPhatThai == null ||
    item.ketQuaPhatThaiTanCo2e == null ||
    item.soLuongQuyChuan <= 0
  ) {
    return 'Chưa có kết quả tính để đối chiếu';
  }

  const ef = formatEmissionFactor(item.heSoPhatThai);
  const unit = item.donViHeSo?.includes('/')
    ? item.donViHeSo.split('/').slice(1).join('/')
    : item.donViNhap;
  const efUnit = item.donViHeSo || `kgCO₂e/${unit}`;

  return `${item.soLuongQuyChuan} ${unit} × ${ef} ${efUnit} / 1000 ≈ ${item.ketQuaPhatThaiTanCo2e.toFixed(4)} tCO₂e`;
};

const formatPrecise = (value: number): string =>
  value !== 0 && Math.abs(value) < 1e-12
    ? value.toExponential(4)
    : value.toLocaleString('vi-VN', { maximumFractionDigits: 12 });

export const ReportsView: React.FC<ReportsViewProps> = ({
  selectedFacility,
  selectedYear,
  reportType = 'kiem_ke_knk_vn',
  onSelectReportType,
  currentUser,
}) => {
  const currentReportType = reportType;
  const canConfirmPdf =
    currentUser?.maVaiTro === 'super_admin' || currentUser?.maVaiTro === 'quan_ly_co_so';
  const [dataList, setDataList] = useState<DuLieuHoatDong[]>([]);
  const [kyList, setKyList] = useState<any[]>([]);
  // 'all' là tổng hợp xem trước theo năm; xuất chứng từ phải chọn một kỳ cụ thể.
  const [selectedKyId, setSelectedKyId] = useState<string>('all');
  const [facilityArea, setFacilityArea] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedScope, setSelectedScope] = useState('all');

  // Pagination for row-level reports
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal xác nhận báo cáo PDF bằng chữ ký tay
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [confirmError, setConfirmError] = useState('');

  const fetchReportData = async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const facilityId =
        selectedFacility === 'all'
          ? currentUser?.maVaiTro === 'super_admin'
            ? undefined
            : currentUser?.idToChuc
          : Number(selectedFacility);

      const [resData, resKy, resFac] = await Promise.all([
        apiClient.get('/DuLieuHoatDong', {
          params: {
            toChucId: facilityId,
            trangThaiDuyet: 'da_duyet',
          },
        }),
        apiClient.get('/DuLieuHoatDong/ky-bao-cao', {
          params: {
            toChucId: facilityId,
            nam: selectedYear,
          },
        }),
        apiClient.get('/ToChuc/flat'),
      ]);

      setDataList(resData.data?.data || []);
      setKyList(resKy.data?.data || []);

      if (resFac.data?.data) {
        if (facilityId) {
          const fac = resFac.data.data.find((f: any) => f.id === facilityId);
          setFacilityArea(fac?.dienTichSanM2 || 0);
        } else {
          const totalArea = resFac.data.data.reduce(
            (sum: number, f: any) => sum + (f.dienTichSanM2 || 0),
            0
          );
          setFacilityArea(totalArea);
        }
      }
    } catch (err: any) {
      console.error('Lỗi nạp dữ liệu báo cáo:', err);
      setFetchError(
        err.response?.data?.message || 'Không thể tải dữ liệu báo cáo từ máy chủ.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setSelectedKyId('all');
    fetchReportData();
  }, [selectedFacility, selectedYear]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedKyId, searchTerm, selectedScope, currentReportType]);

  // Xuất file Excel chuẩn hóa
  const handleExportExcel = async () => {
    const facilityId =
      selectedFacility === 'all'
        ? currentUser?.maVaiTro === 'super_admin'
          ? null
          : currentUser?.idToChuc
        : Number(selectedFacility);

    if (!facilityId) {
      toast.warning('Vui lòng chọn cơ sở cụ thể ở góc trên thanh công cụ để xuất báo cáo.');
      return;
    }

    const selectedKy = kyList.find(
      (k) => String(k.id) === selectedKyId && k.idToChuc === facilityId
    );
    if (!selectedKy) {
      toast.warning(
        'Hãy chọn một kỳ báo cáo cụ thể của cơ sở để xuất Excel. Xem trước đang ở chế độ tổng hợp năm.'
      );
      return;
    }
    const kyBaoCaoId = selectedKy.id;

    setIsExporting(true);
    try {
      const payload = {
        idToChuc: facilityId,
        idKyBaoCao: kyBaoCaoId,
        loaiBaoCao: currentReportType,
        dinhDang: 'excel',
      };

      const res = await apiClient.post('/BaoCao/export', payload, { responseType: 'blob' });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `BaoCao_${currentReportType}_${selectedYear}_Ky${kyBaoCaoId}.xlsx`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Đã xuất báo cáo Excel [${currentReportType}] thành công!`);
    } catch {
      toast.error('Đã xảy ra lỗi khi xuất file Excel từ server.');
    } finally {
      setIsExporting(false);
    }
  };

  // Xác nhận báo cáo PDF bằng chữ ký tay và tải về
  const handleConfirmAndExportPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirmPdf) {
      toast.warning('Chỉ quản trị viên hoặc quản lý cơ sở mới được xác nhận báo cáo PDF.');
      return;
    }
    if (!currentUser?.duongDanChuKyAnh) {
      toast.warning(
        'Tài khoản của bạn chưa được cài đặt ảnh chữ ký tay. Không thể xuất bản báo cáo có xác nhận.'
      );
      return;
    }

    const facilityId =
      selectedFacility === 'all'
        ? currentUser?.maVaiTro === 'super_admin'
          ? null
          : currentUser?.idToChuc
        : Number(selectedFacility);

    if (!facilityId) {
      toast.warning(
        'Vui lòng chọn cơ sở cụ thể ở góc trên thanh công cụ để xuất báo cáo kiểm kê KNK có xác nhận.'
      );
      return;
    }

    const selectedKy = kyList.find(
      (k) => String(k.id) === selectedKyId && k.idToChuc === facilityId
    );
    if (!selectedKy) {
      toast.warning('Hãy chọn một kỳ báo cáo cụ thể của cơ sở trước khi in PDF.');
      return;
    }
    const kyBaoCaoId = selectedKy.id;

    setIsConfirming(true);
    setConfirmError('');
    try {
      const payload = {
        idToChuc: facilityId,
        idKyBaoCao: kyBaoCaoId,
        loaiBaoCao: 'kiem_ke_knk_vn_confirmed',
        dinhDang: 'pdf',
      };

      const res = await apiClient.post('/BaoCao/export-pdf-confirmed', payload, {
        responseType: 'blob',
      });
      const fileName = `BaoCao_KNK_XacNhan_${selectedYear}_Ky${kyBaoCaoId}.pdf`;

      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: 'application/pdf' })
      );
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(
        `Xác nhận báo cáo thành công! Đã tải xuống tệp PDF có ảnh chữ ký tay người đại diện: ${fileName}`
      );
      setIsConfirmModalOpen(false);
    } catch (err: any) {
      let msg = 'Đã xảy ra lỗi khi tạo báo cáo PDF có xác nhận chữ ký.';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const json = JSON.parse(text);
          if (json.message) msg = json.message;
        } catch {}
      } else if (err.response?.data?.message) {
        msg = err.response.data.message;
      }
      setConfirmError(msg);
      toast.error(`Không thể xuất báo cáo: ${msg}`);
    } finally {
      setIsConfirming(false);
    }
  };

  // Chỉ lấy dữ liệu thuộc các kỳ của năm đã chọn; tránh cộng nhầm năm khác.
  const yearPeriodIds = useMemo(() => new Set(kyList.map((k) => k.id)), [kyList]);
  const filteredData = useMemo(
    () =>
      dataList.filter((item) => {
        if (!yearPeriodIds.has(item.idKyBaoCao)) return false;
        if (selectedKyId !== 'all' && String(item.idKyBaoCao) !== selectedKyId) return false;
        const q = searchTerm.trim().toLowerCase();
        const matchSearch =
          q === '' ||
          item.tenNguon.toLowerCase().includes(q) ||
          (item.soHoaDon && item.soHoaDon.toLowerCase().includes(q)) ||
          (item.nhaCungCap && item.nhaCungCap.toLowerCase().includes(q));

        const itemScope = item.phamVi?.toLowerCase().replace(/\s+/g, '_') || '';
        const matchScope =
          selectedScope === 'all' || itemScope === selectedScope.toLowerCase();

        return matchSearch && matchScope;
      }),
    [dataList, yearPeriodIds, selectedKyId, searchTerm, selectedScope]
  );

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  // Tính toán số liệu tổng (chuẩn hóa mã Scope)
  const totalEmissions = filteredData.reduce(
    (sum, item) => sum + (item.ketQuaPhatThaiTanCo2e || 0),
    0
  );
  const scope1Emissions = filteredData
    .filter((d) => (d.phamVi?.toLowerCase().replace(/\s+/g, '_') || '') === 'scope_1')
    .reduce((sum, d) => sum + (d.ketQuaPhatThaiTanCo2e || 0), 0);
  const scope2Emissions = filteredData
    .filter((d) => (d.phamVi?.toLowerCase().replace(/\s+/g, '_') || '') === 'scope_2')
    .reduce((sum, d) => sum + (d.ketQuaPhatThaiTanCo2e || 0), 0);
  const scope3Emissions = filteredData
    .filter((d) => (d.phamVi?.toLowerCase().replace(/\s+/g, '_') || '') === 'scope_3')
    .reduce((sum, d) => sum + (d.ketQuaPhatThaiTanCo2e || 0), 0);

  const reportTabs = [
    { id: 'kiem_ke_knk_vn', label: 'Kiểm kê KNK (NĐ 06)' },
    { id: 'gri_305_phat_thai', label: 'GRI 305 — Phát thải' },
    { id: 'gri_302_nang_luong', label: 'GRI 302 — Năng lượng' },
    { id: 'audit_trail', label: 'Audit Trail' },
  ];

  const reportMeta: Record<string, { title: string; standard: string; badge: string }> = {
    kiem_ke_knk_vn: {
      title: 'Báo Cáo Kiểm Kê Khí Nhà Kính Cấp Cơ Sở (Bộ TN&MT)',
      standard: 'Nghị định 06/2022/NĐ-CP & Thông tư 01/2022/TT-BTNMT',
      badge: 'Báo cáo tham khảo',
    },
    gri_305_phat_thai: {
      title: 'Báo Cáo Bền Vững ESG – Tiêu Chuẩn Quốc Tế GRI 305 (Phát Thải)',
      standard: 'Global Reporting Initiative (GRI Standards 2016)',
      badge: 'ESG Bền Vững',
    },
    gri_302_nang_luong: {
      title: 'Báo Cáo Tiêu Thụ Năng Lượng – Tiêu Chuẩn GRI 302',
      standard: 'GRI 302: Energy Consumption & Energy Intensity',
      badge: 'ESG Năng Lượng',
    },
    audit_trail: {
      title: 'Bảng Đối Chiếu Kiểm Toán & Truy Vết Minh Chứng (Audit Trail)',
      standard: 'ISO 14064-3 (Verification & Validation of GHG Assertions)',
      badge: 'Đối chiếu nội bộ',
    },
  };

  const currentMeta = reportMeta[currentReportType] || reportMeta['kiem_ke_knk_vn'];

  return (
    <div className="p-5 sm:p-6 lg:p-7 space-y-5">
      {/* Page Header */}
      <PageHeader
        icon={<FileText className="w-5 h-5" />}
        title={currentMeta.title}
        subtitle={
          <>
            Quy chuẩn tham chiếu:{' '}
            <strong className="text-[#1E293B]">{currentMeta.standard}</strong> • Năm kiểm kê:{' '}
            <strong className="text-[#059669]">{selectedYear}</strong>
          </>
        }
        badge={
          <span className="text-[11px] font-semibold bg-emerald-50 text-[#059669] px-2.5 py-0.5 rounded-full border border-emerald-200/80">
            {currentMeta.badge}
          </span>
        }
        actions={
          <>
            <button
              type="button"
              onClick={fetchReportData}
              title="Làm mới dữ liệu xem trước"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-[#0F172A] text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#059669]' : ''}`}
              />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            {currentReportType === 'kiem_ke_knk_vn' && canConfirmPdf && (
              <button
                type="button"
                onClick={() => {
                  setConfirmError('');
                  setIsConfirmModalOpen(true);
                }}
                className="px-3.5 py-2 bg-[#0F172A] hover:bg-slate-800 text-emerald-300 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border border-slate-800 shadow-xs transition-colors cursor-pointer"
                title="In báo cáo kiểm kê KNK dạng PDF"
              >
                <Printer className="w-4 h-4 text-emerald-400" />
                <span>In PDF</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExporting}
              className="px-4 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Đang tạo Excel...' : 'Xuất Excel (.xlsx)'}</span>
            </button>
          </>
        }
      />

      {/* Quick Report Type Switcher */}
      {onSelectReportType && (
        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-xs overflow-x-auto">
          {reportTabs.map((tab) => {
            const active = currentReportType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectReportType(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0F172A] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {fetchError && <ErrorBanner message={fetchError} onRetry={fetchReportData} />}

      {/* Filter & Period Toolbar */}
      <div className="cemis-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[#1E293B] font-semibold">
              <Calendar className="w-4 h-4 text-[#059669] shrink-0" />
              <span className="shrink-0">Kỳ báo cáo:</span>
              <select
                value={selectedKyId}
                onChange={(e) => setSelectedKyId(e.target.value)}
                className="cemis-input !w-auto px-3 py-2 text-[13px] font-medium max-w-[340px] cursor-pointer"
              >
                <option value="all">Cả năm {selectedYear} (chỉ xem trước)</option>
                {kyList.map((ky) => (
                  <option key={ky.id} value={String(ky.id)}>
                    {formatPeriodLabel(ky.tenKy)} – {ky.tenToChuc}
                  </option>
                ))}
              </select>
            </label>

            {/* Lọc theo Scope */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-slate-500 font-semibold flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                Phạm vi:
              </span>
              <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'scope_1', label: 'Scope 1' },
                  { id: 'scope_2', label: 'Scope 2' },
                  { id: 'scope_3', label: 'Scope 3' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedScope(s.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedScope === s.id
                        ? 'bg-white text-[#059669] shadow-xs font-bold'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ô Tìm kiếm */}
          <div className="relative w-full sm:w-68">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo nguồn, số hóa đơn, NCC..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="cemis-input pl-9 pr-3 py-2 text-[13px] font-medium"
            />
          </div>
        </div>

        {selectedKyId === 'all' && (
          <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50/80 border border-amber-200/80 rounded-xl px-3.5 py-2.5">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Đang xem trước tổng hợp cả năm {selectedYear}. Vui lòng chọn một <strong>kỳ báo cáo cụ thể</strong> để xuất file Excel/PDF khớp chính xác với số liệu hiển thị.
            </span>
          </div>
        )}
      </div>

      {/* Report Data Card */}
      <div className="cemis-card overflow-hidden">
        {/* Summary Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/70 bg-slate-50/80 border-b border-slate-200/80">
          <div className="p-4" title={`Chính xác: ${formatExact(totalEmissions)} tCO₂e`}>
            <div className="text-xs text-slate-600 font-medium">Tổng phát thải kiểm kê</div>
            <div className="text-xl font-extrabold text-[#059669] mt-0.5 tabular-nums">
              {totalEmissions.toFixed(4)}{' '}
              <span className="text-xs font-medium text-slate-500">tCO₂e</span>
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-600 font-medium">Scope 1 (Trực tiếp)</div>
            <div className="text-lg font-bold text-[#0F172A] mt-0.5 tabular-nums">
              {scope1Emissions.toFixed(4)}{' '}
              <span className="text-xs font-normal text-slate-500">tCO₂e</span>
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-600 font-medium">Scope 2 (Điện lưới)</div>
            <div className="text-lg font-bold text-[#0F172A] mt-0.5 tabular-nums">
              {scope2Emissions.toFixed(4)}{' '}
              <span className="text-xs font-normal text-slate-500">tCO₂e</span>
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-600 font-medium">Scope 3 (Gián tiếp khác)</div>
            <div className="text-lg font-bold text-[#0F172A] mt-0.5 tabular-nums">
              {scope3Emissions.toFixed(4)}{' '}
              <span className="text-xs font-normal text-slate-500">tCO₂e</span>
            </div>
          </div>
        </div>

        {/* Report Table Views */}
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#059669] mb-2.5" />
            <div className="font-semibold text-[#0F172A]">Đang tải dữ liệu báo cáo từ máy chủ...</div>
          </div>
        ) : filteredData.length === 0 ? (
          <EmptyState
            icon={<AlertCircle className="w-6 h-6 text-amber-500" />}
            title="Chưa có dữ liệu đã phê duyệt cho kỳ này"
            description="Vui lòng hoàn tất quy trình thẩm định dữ liệu hoạt động trước khi lập báo cáo."
          />
        ) : (
          <div className="overflow-x-auto">
            {/* VIEW 1: KIỂM KÊ KNK NGHỊ ĐỊNH 06 */}
            {currentReportType === 'kiem_ke_knk_vn' && (
              <>
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-slate-50/90 text-slate-600 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 whitespace-nowrap">
                    <tr>
                      <th className="px-5 py-3.5">Nguồn phát thải</th>
                      <th className="px-4 py-3.5">Phạm vi</th>
                      <th className="px-4 py-3.5 text-right">Hoạt động tiêu thụ</th>
                      <th className="px-4 py-3.5">Đơn vị</th>
                      <th className="px-4 py-3.5">Hệ số phát thải (EF)</th>
                      <th className="px-4 py-3.5 text-right">Phát thải (tCO₂e)</th>
                      <th className="px-5 py-3.5 text-right">Tỷ trọng (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedData.map((item) => {
                      const em = item.ketQuaPhatThaiTanCo2e || 0;
                      const percent =
                        totalEmissions > 0 ? ((em / totalEmissions) * 100).toFixed(2) : '0.00';
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/90 transition-colors">
                          <td className="px-5 py-3.5 min-w-[190px]">
                            <div className="font-semibold text-[#0F172A]">{item.tenNguon}</div>
                            <div className="text-xs text-slate-500">{item.tenToChuc}</div>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <ScopeBadge scope={item.phamVi} />
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold text-[#1E293B] tabular-nums whitespace-nowrap">
                            {item.soLuongQuyChuan.toLocaleString('vi-VN')}
                          </td>
                          <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                            {item.donViNhap}
                          </td>
                          <td
                            className="px-4 py-3.5 text-slate-600 font-mono text-xs whitespace-nowrap"
                            title={
                              item.heSoPhatThai != null
                                ? `${item.heSoPhatThai} ${item.donViHeSo || ''}`.trim()
                                : undefined
                            }
                          >
                            {item.heSoPhatThai != null
                              ? `${formatEmissionFactor(item.heSoPhatThai)} ${item.donViHeSo || ''}`.trim()
                              : 'Theo IPCC/BTNMT'}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-[#059669] font-mono tabular-nums whitespace-nowrap">
                            {em.toFixed(4)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                            {percent}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-200">
                    <tr>
                      <td colSpan={5} className="px-5 py-3.5 text-right text-[#1E293B]">
                        {selectedFacility === 'all'
                          ? 'TỔNG PHÁT THẢI CÁC CƠ SỞ:'
                          : 'TỔNG PHÁT THẢI CƠ SỞ ĐƯỢC CHỌN:'}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[#059669] font-extrabold text-[15px] font-mono tabular-nums whitespace-nowrap">
                        {totalEmissions.toFixed(4)} tCO₂e
                      </td>
                      <td className="px-5 py-3.5 text-right text-[#0F172A] tabular-nums whitespace-nowrap">
                        100.00%
                      </td>
                    </tr>
                  </tfoot>
                </table>
                <PaginationBar
                  totalItems={filteredData.length}
                  currentPage={currentPage}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={setPageSize}
                />
              </>
            )}

            {/* VIEW 2: GRI 305 PHÁT THẢI */}
            {currentReportType === 'gri_305_phat_thai' && (
              <table className="w-full text-left text-[13px]">
                <thead className="bg-slate-50/90 text-slate-600 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 whitespace-nowrap">
                  <tr>
                    <th className="px-5 py-3.5">Chỉ tiêu GRI</th>
                    <th className="px-4 py-3.5">Mô tả nội dung</th>
                    <th className="px-4 py-3.5">Phạm vi</th>
                    <th className="px-4 py-3.5">Lượng hoạt động</th>
                    <th className="px-4 py-3.5 text-right">Phát thải (tCO₂e)</th>
                    <th className="px-5 py-3.5 text-right">Tỷ trọng (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="hover:bg-orange-50/30 transition-colors">
                    <td className="px-5 py-4 font-mono font-bold text-orange-700 whitespace-nowrap">
                      GRI 305-1
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-[#0F172A]">
                        Phát thải KNK trực tiếp (Direct GHG Emissions)
                      </div>
                      <div className="text-xs text-slate-500">
                        Nhiên liệu tĩnh và di động (Dầu Diesel, Gas LPG, Xăng)
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <ScopeBadge scope="scope_1" />
                    </td>
                    <td className="px-4 py-4 text-slate-600">Đốt nhiên liệu tại nguồn</td>
                    <td className="px-4 py-4 text-right font-extrabold text-[#0F172A] font-mono tabular-nums whitespace-nowrap">
                      {scope1Emissions.toFixed(4)}
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-slate-700 tabular-nums whitespace-nowrap">
                      {totalEmissions > 0
                        ? ((scope1Emissions / totalEmissions) * 100).toFixed(2)
                        : '0.00'}
                      %
                    </td>
                  </tr>

                  <tr className="hover:bg-teal-50/30 transition-colors">
                    <td className="px-5 py-4 font-mono font-bold text-[#0D9488] whitespace-nowrap">
                      GRI 305-2
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-[#0F172A]">
                        Phát thải gián tiếp từ năng lượng (Energy Indirect)
                      </div>
                      <div className="text-xs text-slate-500">
                        Điện năng tiêu thụ từ lưới điện quốc gia (EVN)
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <ScopeBadge scope="scope_2" />
                    </td>
                    <td className="px-4 py-4 text-slate-600">Điện lưới (Location-based)</td>
                    <td className="px-4 py-4 text-right font-extrabold text-[#0F172A] font-mono tabular-nums whitespace-nowrap">
                      {scope2Emissions.toFixed(4)}
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-slate-700 tabular-nums whitespace-nowrap">
                      {totalEmissions > 0
                        ? ((scope2Emissions / totalEmissions) * 100).toFixed(2)
                        : '0.00'}
                      %
                    </td>
                  </tr>

                  <tr className="hover:bg-indigo-50/30 transition-colors">
                    <td className="px-5 py-4 font-mono font-bold text-indigo-700 whitespace-nowrap">
                      GRI 305-3
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-[#0F172A]">
                        Phát thải gián tiếp khác (Other Indirect Emissions)
                      </div>
                      <div className="text-xs text-slate-500">
                        Nước sạch, hàng không công tác, rác thải chôn lấp
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <ScopeBadge scope="scope_3" />
                    </td>
                    <td className="px-4 py-4 text-slate-600">Chuỗi cung ứng &amp; Vận hành</td>
                    <td className="px-4 py-4 text-right font-extrabold text-[#0F172A] font-mono tabular-nums whitespace-nowrap">
                      {scope3Emissions.toFixed(4)}
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-slate-700 tabular-nums whitespace-nowrap">
                      {totalEmissions > 0
                        ? ((scope3Emissions / totalEmissions) * 100).toFixed(2)
                        : '0.00'}
                      %
                    </td>
                  </tr>

                  <tr className="bg-emerald-50/50 font-semibold">
                    <td className="px-5 py-4 font-mono font-bold text-[#059669] whitespace-nowrap">
                      GRI 305-4
                    </td>
                    <td className="px-4 py-4" colSpan={3}>
                      <div className="font-bold text-[#0F172A]">
                        Cường độ phát thải KNK (GHG Emissions Intensity)
                      </div>
                      <div className="text-xs text-slate-600">
                        {facilityArea > 0
                          ? `Quy đổi trên ${facilityArea.toLocaleString('vi-VN')} m² diện tích sàn thực tế`
                          : 'Chưa có thông tin diện tích sàn cơ sở'}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-extrabold text-[#059669] font-mono tabular-nums whitespace-nowrap">
                      {facilityArea > 0 ? formatPrecise(totalEmissions / facilityArea) : '—'}
                    </td>
                    <td className="px-5 py-4 text-right text-[#059669] font-bold whitespace-nowrap">
                      {facilityArea > 0 ? 'tCO₂e / m²' : 'Chưa có dữ liệu'}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}

            {/* VIEW 3: GRI 302 NĂNG LƯỢNG */}
            {currentReportType === 'gri_302_nang_luong' &&
              (() => {
                const energyItems = filteredData.filter((item) =>
                  ['DIEN_LUOI', 'DAU_DO', 'XANG_RON95', 'GAS_LPG'].includes(item.maNguon)
                );

                const getRowGj = (item: DuLieuHoatDong) => {
                  const q = item.soLuongQuyChuan || 0;
                  if (item.maNguon === 'DIEN_LUOI') return q * 0.0036;
                  if (item.maNguon === 'DAU_DO') return q * 0.0386;
                  if (item.maNguon === 'XANG_RON95') return q * 0.0342;
                  if (item.maNguon === 'GAS_LPG') return q * 0.0461;
                  return 0;
                };

                const totalGj = energyItems.reduce((sum, item) => sum + getRowGj(item), 0);

                return (
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-slate-50/90 text-slate-600 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 whitespace-nowrap">
                      <tr>
                        <th className="px-5 py-3.5">Loại năng lượng</th>
                        <th className="px-4 py-3.5">Phân loại nguồn</th>
                        <th className="px-4 py-3.5 text-right">Lượng tiêu thụ gốc</th>
                        <th className="px-4 py-3.5">Hệ số nhiệt trị (NCV)</th>
                        <th className="px-4 py-3.5 text-right">Quy đổi năng lượng (GJ)</th>
                        <th className="px-5 py-3.5 text-right">Tỷ trọng (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {energyItems.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-10 text-center text-slate-500 italic">
                            Chưa có dữ liệu tiêu thụ năng lượng (điện, xăng, dầu, gas) trong kỳ báo cáo này.
                          </td>
                        </tr>
                      ) : (
                        energyItems.map((item) => {
                          const gj = getRowGj(item);
                          const pct = totalGj > 0 ? ((gj / totalGj) * 100).toFixed(2) : '0.00';
                          const isElec =
                            item.donViNhap?.toLowerCase().includes('kwh') ||
                            item.tenNguon?.toLowerCase().includes('điện');
                          const ncvText = isElec
                            ? '0.0036 GJ/kWh (1 kWh = 3.6 MJ)'
                            : item.tenNguon?.toLowerCase().includes('xăng')
                              ? '0.0342 GJ/lít (NCV IPCC 2006)'
                              : item.tenNguon?.toLowerCase().includes('lpg')
                                ? '0.0461 GJ/kg (NCV IPCC 2006)'
                                : '0.0386 GJ/lít (NCV Dầu DO)';

                          return (
                            <tr key={item.id} className="hover:bg-slate-50/90 transition-colors">
                              <td className="px-5 py-3.5 font-semibold text-[#0F172A]">
                                {item.tenNguon}
                              </td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <span
                                  className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                                    isElec
                                      ? 'bg-teal-50 text-[#0D9488] border border-teal-200/80'
                                      : 'bg-orange-50 text-orange-700 border border-orange-200/80'
                                  }`}
                                >
                                  {isElec
                                    ? 'Điện năng mua ngoài'
                                    : 'Nhiên liệu hóa thạch không tái tạo'}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-right font-semibold text-[#1E293B] tabular-nums whitespace-nowrap">
                                {item.soLuongQuyChuan.toLocaleString('vi-VN')} {item.donViNhap}
                              </td>
                              <td className="px-4 py-3.5 text-slate-600 font-mono text-xs whitespace-nowrap">
                                {ncvText}
                              </td>
                              <td className="px-4 py-3.5 text-right font-bold text-indigo-700 font-mono tabular-nums whitespace-nowrap">
                                {gj.toFixed(4)} GJ
                              </td>
                              <td className="px-5 py-3.5 text-right text-slate-700 font-semibold tabular-nums whitespace-nowrap">
                                {pct}%
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {energyItems.length > 0 && (
                      <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-200">
                        <tr>
                          <td colSpan={4} className="px-5 py-3.5 text-right text-[#1E293B]">
                            TỔNG NĂNG LƯỢNG TIÊU THỤ (GJ):
                          </td>
                          <td className="px-4 py-3.5 text-right text-indigo-700 font-extrabold text-[15px] font-mono tabular-nums whitespace-nowrap">
                            {totalGj.toFixed(4)} GJ
                          </td>
                          <td className="px-5 py-3.5 text-right text-[#0F172A] tabular-nums whitespace-nowrap">
                            100.00%
                          </td>
                        </tr>
                        <tr className="bg-emerald-50/50 border-t border-emerald-100">
                          <td className="px-5 py-3.5 font-mono text-[#059669] whitespace-nowrap">
                            GRI 302-3
                          </td>
                          <td colSpan={3} className="px-4 py-3.5 text-[#1E293B]">
                            Cường độ năng lượng theo diện tích sàn
                            <div className="text-xs font-normal text-slate-600">
                              {facilityArea > 0
                                ? `${facilityArea.toLocaleString('vi-VN')} m²`
                                : 'Cần cập nhật diện tích sàn'}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right text-[#059669] font-mono tabular-nums whitespace-nowrap">
                            {facilityArea > 0 ? formatPrecise(totalGj / facilityArea) : '—'}
                          </td>
                          <td className="px-5 py-3.5 text-right text-[#059669] whitespace-nowrap">
                            {facilityArea > 0 ? 'GJ/m²' : 'Chưa có dữ liệu'}
                          </td>
                        </tr>
                        <tr>
                          <td colSpan={6} className="px-5 py-3 text-xs font-normal text-slate-500">
                            Cường độ theo sản phẩm và doanh thu (nếu có mẫu số) được trình bày thêm trong file Excel GRI 302.
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                );
              })()}

            {/* VIEW 4: AUDIT TRAIL ĐỐI CHIẾU KIỂM TOÁN */}
            {currentReportType === 'audit_trail' && (
              <>
                <table className="w-full text-left text-[12px]">
                  <thead className="bg-slate-50/90 text-slate-600 font-semibold uppercase tracking-wide text-[10.5px] leading-tight border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-3 whitespace-nowrap">Mã phiếu / Ngày</th>
                      <th className="px-2.5 py-3">Nguồn phát thải</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Lượng nhập</th>
                      <th className="px-2.5 py-3">Hóa đơn / NCC</th>
                      <th className="px-2.5 py-3">Công thức minh bạch</th>
                      <th className="px-2.5 py-3 text-right whitespace-nowrap">Phát thải (tCO₂e)</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Người phê duyệt</th>
                      <th className="px-2.5 py-3 whitespace-nowrap">Thời gian duyệt</th>
                      <th className="px-3 py-3 text-center whitespace-nowrap">Minh chứng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedData.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/90 transition-colors">
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="font-mono font-bold text-[#0F172A]">#ACT-{item.id}</div>
                          <div className="text-[11px] text-slate-500">
                            {item.ngayHoaDon || 'Chưa có ngày hóa đơn'}
                          </div>
                        </td>
                        <td className="px-2.5 py-3 space-y-1 min-w-[130px] max-w-[165px]">
                          <div className="font-semibold text-[#0F172A] leading-snug">
                            {item.tenNguon}
                          </div>
                          <ScopeBadge scope={item.phamVi} />
                        </td>
                        <td className="px-2.5 py-3 tabular-nums whitespace-nowrap">
                          <div className="font-semibold text-[#1E293B]">
                            {item.soLuongNhap} {item.donViNhap}
                          </div>
                          {item.soLuongQuyChuan !== item.soLuongNhap && (
                            <div className="text-[11px] text-[#059669] font-medium">
                              (= {item.soLuongQuyChuan.toLocaleString('vi-VN')})
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-3 max-w-[130px]">
                          <div
                            title={item.soHoaDon || undefined}
                            className="font-mono font-medium text-[#1E293B] truncate"
                          >
                            {item.soHoaDon || '—'}
                          </div>
                          <div
                            title={item.nhaCungCap || undefined}
                            className="text-[11px] text-slate-500 truncate"
                          >
                            {item.nhaCungCap || '—'}
                          </div>
                        </td>
                        <td className="px-2.5 py-3 min-w-[180px] max-w-[235px]">
                          <code className="text-[11px] leading-relaxed bg-slate-100 text-slate-700 px-2 py-1 rounded-lg font-mono inline-block break-words">
                            {formatAuditFormula(item)}
                          </code>
                        </td>
                        <td className="px-2.5 py-3 text-right font-extrabold text-[#059669] font-mono tabular-nums whitespace-nowrap">
                          {item.ketQuaPhatThaiTanCo2e != null
                            ? item.ketQuaPhatThaiTanCo2e.toFixed(4)
                            : '—'}
                        </td>
                        <td className="px-2.5 py-3 max-w-[140px]">
                          {item.tenNguoiPheDuyet ? (
                            <div
                              title={item.tenNguoiPheDuyet}
                              className="font-medium text-[#1E293B] truncate"
                            >
                              {item.tenNguoiPheDuyet}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-2.5 py-3 whitespace-nowrap font-mono text-[11.5px] text-slate-600 tabular-nums">
                          {formatVietnamDateTime(item.ngayPheDuyet)}
                        </td>
                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          {item.minhChungs && item.minhChungs.length > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                viewProofFile(
                                  item.minhChungs[0].id,
                                  item.minhChungs[0].tenFile
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#059669] border border-emerald-200/70 text-[11.5px] font-semibold transition-colors cursor-pointer"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Xem file</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Chưa có</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <PaginationBar
                  totalItems={filteredData.length}
                  currentPage={currentPage}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={setPageSize}
                />
              </>
            )}
          </div>
        )}
      </div>

      {/* MODAL XÁC NHẬN BÁO CÁO BẰNG ẢNH CHỮ KÝ TAY */}
      {canConfirmPdf && isConfirmModalOpen && (
        <ModalShell
          title="In Báo Cáo Kiểm Kê KNK (PDF)"
          subtitle="Xác nhận báo cáo bằng ảnh chữ ký tay người đại diện theo quy trình ISO 14064-1 & NĐ 06/2022/NĐ-CP"
          icon={<Printer className="w-4 h-4" />}
          onClose={() => setIsConfirmModalOpen(false)}
        >
          <div className="space-y-4 text-xs">
            {/* Thông tin người đại diện xác nhận */}
            <div className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2.5 text-slate-700">
              <div className="font-bold text-[#0F172A] flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#059669]" />
                  Thông tin người đại diện xác nhận
                </span>
                <span className="text-[10px] text-[#059669] bg-emerald-50 font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {currentUser?.tenVaiTro || 'Quản lý cơ sở'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div>
                  • Họ tên: <strong className="text-[#0F172A]">{currentUser?.hoTen || 'Chưa xác thực'}</strong>
                </div>
                <div>
                  • Tài khoản:{' '}
                  <code className="font-mono font-semibold text-[#0F172A]">
                    {currentUser?.tenDangNhap}
                  </code>
                </div>
                <div>
                  • Cơ sở:{' '}
                  <strong>
                    {currentUser?.tenToChuc ||
                      (selectedFacility === 'all'
                        ? 'Toàn bộ doanh nghiệp'
                        : `Cơ sở #${selectedFacility}`)}
                  </strong>
                </div>
                <div>
                  • Thời gian: <span>{new Date().toLocaleString('vi-VN')}</span>
                </div>
              </div>
            </div>

            {/* Kiểm tra và hiển thị ảnh chữ ký tay */}
            {currentUser?.duongDanChuKyAnh ? (
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2.5">
                <div className="flex items-center justify-between text-emerald-900 font-bold text-[11px]">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-[#059669]" />
                    Ảnh chữ ký tay người đại diện đã sẵn sàng
                  </span>
                  <span className="text-[9px] bg-[#059669] text-white px-2 py-0.5 rounded font-mono">
                    PNG NỀN TRONG
                  </span>
                </div>
                <div className="flex items-center justify-center p-3 bg-white rounded-xl border border-emerald-200/80 min-h-[72px]">
                  <img
                    src={
                      currentUser.duongDanChuKyAnh.startsWith('http')
                        ? currentUser.duongDanChuKyAnh
                        : `${API_ORIGIN}${currentUser.duongDanChuKyAnh}`
                    }
                    alt="Chữ ký tay"
                    className="max-h-14 max-w-48 object-contain"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
                <p className="text-[11px] text-emerald-800 italic">
                  * Ảnh chữ ký tay này sẽ được nhúng trực tiếp vào khu vực đại diện phê duyệt trong tài liệu PDF.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-amber-900 text-xs">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  Chưa có ảnh chữ ký tay được cài đặt
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Tài khoản <strong>{currentUser?.tenDangNhap}</strong> ({currentUser?.hoTen}) hiện chưa có đường dẫn ảnh chữ ký tay trong hồ sơ người dùng.
                </p>
                <div className="text-[11px] text-amber-800 bg-amber-100/70 p-2.5 rounded-lg border border-amber-200">
                  Hệ thống không thể xuất bản tài liệu PDF có xác nhận khi chưa có ảnh chữ ký hợp lệ. Vui lòng liên hệ Quản trị viên để cấu hình ảnh chữ ký cho tài khoản.
                </div>
              </div>
            )}

            {confirmError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{confirmError}</span>
              </div>
            )}

            <form onSubmit={handleConfirmAndExportPdf} className="pt-2">
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsConfirmModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={isConfirming || !currentUser?.duongDanChuKyAnh}
                  className="px-5 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Printer className="w-4 h-4" />
                  <span>{isConfirming ? 'Đang tạo PDF...' : 'In PDF'}</span>
                </button>
              </div>
            </form>
          </div>
        </ModalShell>
      )}
    </div>
  );
};
