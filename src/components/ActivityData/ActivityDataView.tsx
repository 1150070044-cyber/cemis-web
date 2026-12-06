import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Upload,
  FileSpreadsheet,
  Search,
  FileCheck,
  Download,
  FileDown,
  Info,
  CheckCircle2,
  Clock,
  XCircle,
  Paperclip,
  Lock,
  Unlock,
  Calendar,
  RefreshCw,
} from 'lucide-react';
import { apiClient, viewProofFile } from '../../api/client';
import { toast } from '../Common/Toast';
import { DuLieuHoatDong, DanhMucNguon, KyBaoCao } from '../../types';
import {
  EmptyState,
  ErrorBanner,
  ModalShell,
  PageHeader,
  PaginationBar,
} from '../Common/UI';
import {
  formatEmission,
  formatExact,
  formatPeriodLabel,
  formatQuantity,
} from '../../utils/format';

interface ActivityDataViewProps {
  selectedFacility: string;
  selectedYear: number;
  userRole: string;
}

export const ActivityDataView: React.FC<ActivityDataViewProps> = ({
  selectedFacility,
  selectedYear,
  userRole,
}) => {
  const canManagePeriods = userRole === 'super_admin' || userRole === 'quan_ly_co_so';
  const canModifyActivities = canManagePeriods || userRole === 'nhan_vien_nhap_lieu';
  const [dataList, setDataList] = useState<DuLieuHoatDong[]>([]);
  const [danhMucNguon, setDanhMucNguon] = useState<DanhMucNguon[]>([]);
  const [kyList, setKyList] = useState<KyBaoCao[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [modalFacilityId, setModalFacilityId] = useState<number>(0);
  const [selectedKyId, setSelectedKyId] = useState<number | 'all'>('all');
  const [activeFilterScope, setActiveFilterScope] = useState<string>('all');
  const [activeFilterStatus, setActiveFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recalculatingId, setRecalculatingId] = useState<number | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importKyId, setImportKyId] = useState<number>(0);
  const [selectedImportFile, setSelectedImportFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [importSuccessMsg, setImportSuccessMsg] = useState('');

  // Upload Proof Modal State
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);
  const [proofTargetItem, setProofTargetItem] = useState<DuLieuHoatDong | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofNote, setProofNote] = useState('');
  const [isUploadingProof, setIsUploadingProof] = useState(false);

  // Period Management Modal
  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);
  const [newPeriodData, setNewPeriodData] = useState(() => {
    const month = new Date().getMonth() + 1;
    const monthText = String(month).padStart(2, '0');
    const lastDay = new Date(selectedYear, month, 0).getDate();
    return {
      tenKy: `Tháng ${monthText}/${selectedYear}`,
      thang: month,
      quy: Math.ceil(month / 3),
      nam: selectedYear,
      ngayBatDau: `${selectedYear}-${monthText}-01`,
      ngayKetThuc: `${selectedYear}-${monthText}-${String(lastDay).padStart(2, '0')}`,
    };
  });

  // Form State
  const [formData, setFormData] = useState({
    idKyBaoCao: 0,
    idNguonPhatThai: 0,
    soLuongNhap: '' as number | '',
    donViNhap: 'kWh',
    soHoaDon: '',
    ngayHoaDon: '',
    nhaCungCap: '',
    ghiChu: '',
  });

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const facilityParam = selectedFacility !== 'all' ? `toChucId=${selectedFacility}&` : '';
      const [resData, resNguon, resKy, resFac] = await Promise.all([
        apiClient.get(`/DuLieuHoatDong?${facilityParam}`),
        apiClient.get('/HeSoPhatThai/danh-muc-nguon'),
        apiClient.get(`/DuLieuHoatDong/ky-bao-cao?${facilityParam}nam=${selectedYear}`),
        apiClient.get('/ToChuc/flat'),
      ]);

      if (resData.data?.data) setDataList(resData.data.data);
      if (resFac.data?.data) {
        setFacilities(resFac.data.data);
        if (resFac.data.data.length > 0 && !modalFacilityId) {
          setModalFacilityId(resFac.data.data[0].id);
        }
      }
      if (resNguon.data?.data) {
        setDanhMucNguon(resNguon.data.data);
        if (resNguon.data.data.length > 0 && !formData.idNguonPhatThai) {
          setFormData((prev) => ({
            ...prev,
            idNguonPhatThai: resNguon.data.data[0].id,
            donViNhap: resNguon.data.data[0].donViTinhChuan,
          }));
        }
      }
      if (resKy.data?.data) {
        setKyList(resKy.data.data);
        const firstOpenPeriod = resKy.data.data.find(
          (k: KyBaoCao) => k.trangThaiKhoaSo !== 'da_khoa_so'
        );
        setFormData((prev) => ({ ...prev, idKyBaoCao: firstOpenPeriod?.id || 0 }));
      }
    } catch (err: any) {
      console.error('Error loading activity data', err);
      setError(
        err.response?.data?.message || 'Không thể tải danh sách dữ liệu hoạt động từ máy chủ.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedFacility, selectedYear]);

  // Reset pagination on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilterScope, activeFilterStatus, selectedKyId, searchTerm, selectedFacility, selectedYear]);

  const openPeriods = kyList.filter((k) => k.trangThaiKhoaSo !== 'da_khoa_so');
  useEffect(() => {
    if (
      selectedKyId !== 'all' &&
      !kyList.some((k) => k.id === selectedKyId && k.trangThaiKhoaSo !== 'da_khoa_so')
    ) {
      setSelectedKyId('all');
    }
  }, [kyList, selectedKyId]);

  const currentPeriod = kyList.find((k) => k.id === selectedKyId);
  const isPeriodLocked = currentPeriod?.trangThaiKhoaSo === 'da_khoa_so';

  const canAttachProof = (item: DuLieuHoatDong) =>
    canModifyActivities &&
    kyList.find((k) => k.id === item.idKyBaoCao)?.trangThaiKhoaSo !== 'da_khoa_so' &&
    (item.trangThaiDuyet !== 'da_duyet' || canManagePeriods);

  const canRecalculate = (item: DuLieuHoatDong) =>
    userRole === 'super_admin' &&
    item.trangThaiDuyet === 'da_duyet' &&
    kyList.some((k) => k.id === item.idKyBaoCao && k.trangThaiKhoaSo !== 'da_khoa_so');

  const handleRecalculate = async (item: DuLieuHoatDong) => {
    if (!canRecalculate(item) || recalculatingId !== null) return;
    if (
      !window.confirm(
        `Tính lại phát thải cho ${item.tenNguon} (${formatPeriodLabel(item.tenKyBaoCao)}) theo hệ số đang áp dụng? Thao tác này được lưu nhật ký kiểm toán.`
      )
    ) {
      return;
    }
    setRecalculatingId(item.id);
    try {
      await apiClient.post(`/DuLieuHoatDong/${item.id}/tinh-lai-phat-thai`);
      toast.success('Đã tính lại phát thải theo hệ số hiện hành và lưu nhật ký.');
      await fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể tính lại phát thải.');
    } finally {
      setRecalculatingId(null);
    }
  };

  const importFacilityId = selectedFacility === 'all' ? modalFacilityId : Number(selectedFacility);
  const importPeriods = openPeriods.filter((k) => k.idToChuc === importFacilityId);
  const importPeriod = importPeriods.find((k) => k.id === importKyId);

  useEffect(() => {
    if (!isImportOpen) return;
    const periods = kyList.filter(
      (k) => k.idToChuc === importFacilityId && k.trangThaiKhoaSo !== 'da_khoa_so'
    );
    setImportKyId((previous) =>
      periods.some((k) => k.id === previous)
        ? previous
        : periods.find((k) => k.id === selectedKyId)?.id ||
          periods.find((k) => k.trangThaiKhoaSo !== 'da_khoa_so')?.id ||
          0
    );
  }, [isImportOpen, importFacilityId, kyList, selectedKyId]);

  const handleDownloadTemplate = async () => {
    if (isDownloadingTemplate) return;
    setIsDownloadingTemplate(true);
    try {
      const res = await apiClient.get('/DuLieuHoatDong/download-template', {
        responseType: 'blob',
      });
      if (res.data && res.data.size > 0) {
        const url = window.URL.createObjectURL(
          new Blob([res.data], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          })
        );
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'Mau_Nhap_Lieu_Phat_Thai_CEMIS.xlsx');
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      } else {
        toast.error('File mẫu trả về rỗng. Vui lòng thử lại.');
      }
    } catch {
      toast.error('Không thể tải file mẫu từ server.');
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModifyActivities) return;
    if (
      formData.soLuongNhap === '' ||
      !Number.isFinite(Number(formData.soLuongNhap)) ||
      Number(formData.soLuongNhap) <= 0
    ) {
      toast.warning('Vui lòng nhập số lượng tiêu thụ lớn hơn 0.');
      return;
    }
    if (!openPeriods.some((k) => k.id === Number(formData.idKyBaoCao))) {
      toast.warning('Vui lòng chọn kỳ báo cáo đang mở.');
      return;
    }
    if (isPeriodLocked) {
      toast.warning('Kỳ báo cáo này đã khóa sổ, không thể thêm mới dữ liệu.');
      return;
    }

    try {
      const effectiveOrgId =
        selectedFacility === 'all'
          ? modalFacilityId || facilities[0]?.id || 2
          : Number(selectedFacility);

      const payload = {
        idToChuc: effectiveOrgId,
        idKyBaoCao: Number(formData.idKyBaoCao),
        idNguonPhatThai: Number(formData.idNguonPhatThai),
        soLuongNhap: Number(formData.soLuongNhap),
        donViNhap: formData.donViNhap,
        heSoQuyDoi: 1.0,
        soHoaDon: formData.soHoaDon,
        ngayHoaDon: formData.ngayHoaDon || null,
        nhaCungCap: formData.nhaCungCap,
        ghiChu: formData.ghiChu,
      };

      const res = await apiClient.post('/DuLieuHoatDong', payload);
      if (res.data?.data) {
        setDataList([res.data.data, ...dataList]);
        toast.success('Kê khai dữ liệu thành công! Bản ghi đã chuyển vào danh sách chờ phê duyệt.');
      }
      setIsCreateOpen(false);
      setFormData((prev) => ({
        ...prev,
        soLuongNhap: '',
        soHoaDon: '',
        ngayHoaDon: '',
        nhaCungCap: '',
        ghiChu: '',
      }));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi kê khai dữ liệu.');
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFacilityId || !importPeriod) {
      toast.warning('Vui lòng chọn cơ sở và kỳ báo cáo thuộc cơ sở đó.');
      return;
    }
    if (importPeriod.trangThaiKhoaSo === 'da_khoa_so') {
      toast.warning('Kỳ báo cáo đã khóa sổ, không thể import dữ liệu.');
      return;
    }
    if (!selectedImportFile) {
      toast.warning('Vui lòng chọn tệp tin Excel trước khi import.');
      return;
    }

    setIsImporting(true);
    setImportSuccessMsg('');
    try {
      const form = new FormData();
      form.append('toChucId', String(importFacilityId));
      form.append('kyBaoCaoId', String(importPeriod.id));
      form.append('excelFile', selectedImportFile);

      const res = await apiClient.post('/DuLieuHoatDong/batch-import', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const succMsg = res.data?.message || 'Đã import thành công các dòng dữ liệu!';
      setImportSuccessMsg(succMsg);
      toast.success(succMsg);
      await fetchData();
      setTimeout(() => {
        setIsImportOpen(false);
        setImportSuccessMsg('');
        setSelectedImportFile(null);
      }, 1500);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi khi import dữ liệu Excel.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleOpenProofModal = (item: DuLieuHoatDong) => {
    if (!canAttachProof(item)) {
      toast.warning('Bạn không được bổ sung minh chứng cho bản ghi này.');
      return;
    }
    setProofTargetItem(item);
    setProofFile(null);
    setProofNote('');
    setIsProofModalOpen(true);
  };

  const handleUploadProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proofTargetItem && !canAttachProof(proofTargetItem)) {
      toast.warning('Bản ghi đã khóa hoặc bạn không có quyền bổ sung minh chứng.');
      return;
    }
    if (!proofTargetItem || !proofFile) {
      toast.warning('Vui lòng chọn tệp hóa đơn/minh chứng.');
      return;
    }

    setIsUploadingProof(true);
    try {
      const form = new FormData();
      form.append('file', proofFile);
      if (proofNote) form.append('ghiChu', proofNote);

      const res = await apiClient.post(
        `/DuLieuHoatDong/${proofTargetItem.id}/upload-minh-chung`,
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      if (res.data?.data) {
        setDataList((prev) =>
          prev.map((item) => {
            if (item.id === proofTargetItem.id) {
              return {
                ...item,
                minhChungs: [...(item.minhChungs || []), res.data.data],
              };
            }
            return item;
          })
        );
        toast.success('Tải lên minh chứng thành công!');
        setIsProofModalOpen(false);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi tải lên minh chứng.');
    } finally {
      setIsUploadingProof(false);
    }
  };

  const handleToggleLockPeriod = async (kyId: number, currentStatus: string) => {
    if (!canManagePeriods) return;
    const nextStatus = currentStatus === 'da_khoa_so' ? 'mo_so' : 'da_khoa_so';
    const confirmMsg =
      nextStatus === 'da_khoa_so'
        ? 'Bạn có chắc chắn muốn KHÓA SỔ kỳ báo cáo này? Sau khi khóa sổ, dữ liệu không thể chỉnh sửa hoặc thêm mới.'
        : 'Bạn có chắc muốn MỞ LẠI SỔ kỳ báo cáo này?';

    if (!window.confirm(confirmMsg)) return;

    try {
      await apiClient.patch(`/DuLieuHoatDong/ky-bao-cao/${kyId}/khoa-so?trangThai=${nextStatus}`);
      setKyList((prev) =>
        prev.map((k) => (k.id === kyId ? { ...k, trangThaiKhoaSo: nextStatus } : k))
      );
      toast.success(`Đã ${nextStatus === 'da_khoa_so' ? 'khóa sổ' : 'mở lại sổ'} thành công!`);
    } catch (err: any) {
      toast.error(
        err.response?.data?.message ||
          (err.response?.status === 403
            ? 'Bạn không có quyền khóa hoặc mở sổ.'
            : 'Có lỗi xảy ra.')
      );
    }
  };

  const handleCreatePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePeriods) return;
    try {
      const effectiveOrgId =
        selectedFacility === 'all'
          ? modalFacilityId || facilities[0]?.id || 2
          : Number(selectedFacility);

      const payload = {
        idToChuc: effectiveOrgId,
        tenKy: newPeriodData.tenKy,
        thang: Number(newPeriodData.thang),
        quy: Number(newPeriodData.quy),
        nam: Number(newPeriodData.nam),
        ngayBatDau: newPeriodData.ngayBatDau,
        ngayKetThuc: newPeriodData.ngayKetThuc,
      };
      const res = await apiClient.post('/DuLieuHoatDong/ky-bao-cao', payload);
      if (res.data?.data) {
        setKyList([res.data.data, ...kyList]);
        toast.success('Tạo kỳ báo cáo mới thành công!');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi khi tạo kỳ báo cáo.');
    }
  };

  const filteredData = useMemo(
    () =>
      dataList.filter((item) => {
        const matchScope = activeFilterScope === 'all' || item.phamVi === activeFilterScope;
        const matchStatus =
          activeFilterStatus === 'all' || item.trangThaiDuyet === activeFilterStatus;
        const matchKy = selectedKyId === 'all' || item.idKyBaoCao === selectedKyId;
        const q = searchTerm.trim().toLowerCase();
        const matchSearch =
          !q ||
          item.tenNguon.toLowerCase().includes(q) ||
          (item.soHoaDon && item.soHoaDon.toLowerCase().includes(q)) ||
          (item.nhaCungCap && item.nhaCungCap.toLowerCase().includes(q));
        return matchScope && matchStatus && matchKy && matchSearch;
      }),
    [dataList, activeFilterScope, activeFilterStatus, selectedKyId, searchTerm]
  );

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let totalCo2e = 0;
    for (const item of dataList) {
      if (item.trangThaiDuyet === 'da_duyet') approved++;
      else if (item.trangThaiDuyet === 'tu_choi') rejected++;
      else pending++;
      totalCo2e += item.ketQuaPhatThaiTanCo2e || 0;
    }
    return { pending, approved, rejected, totalCo2e };
  }, [dataList]);

  const renderCompactScopeBadge = (scope?: string) => {
    const normalized = (scope || '').toLowerCase().replace(/\s+/g, '_');
    if (normalized.includes('1')) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap bg-orange-50 text-orange-700 border border-orange-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
          Scope 1
        </span>
      );
    }
    if (normalized.includes('2')) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap bg-teal-50 text-[#0D9488] border border-teal-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488] shrink-0" />
          Scope 2
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap bg-indigo-50 text-indigo-700 border border-indigo-200/80">
        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
        Scope 3
      </span>
    );
  };

  const renderCompactStatusBadge = (status?: string) => {
    if (status === 'da_duyet') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap bg-emerald-50 text-[#059669] border border-emerald-200/80">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          Đã duyệt
        </span>
      );
    }
    if (status === 'tu_choi') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap bg-rose-50 text-rose-700 border border-rose-200/80">
          <XCircle className="w-3 h-3 shrink-0" />
          Từ chối
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap bg-amber-50 text-amber-700 border border-amber-200/80">
        <Clock className="w-3 h-3 shrink-0" />
        Chờ duyệt
      </span>
    );
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Page Header */}
      <PageHeader
        icon={<FileSpreadsheet className="w-5 h-5" />}
        title="Kê Khai & Thu Thập Dữ Liệu Hoạt Động"
        subtitle="Nhập chỉ số điện năng, nhiên liệu, nước và đính kèm hóa đơn VAT làm bằng chứng kiểm định KNK"
        actions={
          <>
            {canManagePeriods && (
              <button
                type="button"
                onClick={() => setIsPeriodModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-slate-500" />
                <span>Kỳ Kiểm Kê &amp; Khóa Sổ</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadTemplate}
              disabled={isDownloadingTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-emerald-200 rounded-xl text-xs font-semibold shadow-xs bg-emerald-50/70 text-[#059669] hover:bg-emerald-100/70 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait"
              title="Tải file Excel mẫu để điền dữ liệu trước khi import"
            >
              <FileDown className="w-4 h-4" />
              <span>{isDownloadingTemplate ? 'Đang tải mẫu...' : 'Tải Excel mẫu'}</span>
            </button>

            {canModifyActivities && (
              <button
                type="button"
                onClick={() => setIsImportOpen(true)}
                disabled={isPeriodLocked}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 border rounded-xl text-xs font-semibold shadow-xs transition-colors ${
                  isPeriodLocked
                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 cursor-pointer'
                }`}
              >
                <Upload className="w-4 h-4 text-[#059669]" />
                <span>Import Excel</span>
              </button>
            )}

            {canModifyActivities && (
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                disabled={isPeriodLocked}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-colors ${
                  isPeriodLocked
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    : 'bg-[#059669] hover:bg-[#047857] text-white cursor-pointer'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Kê Khai Dữ Liệu</span>
              </button>
            )}
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {/* Quick Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-slate-600">Tổng số phiếu kê khai</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
            {dataList.length}
          </div>
        </div>
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-amber-700">Đang chờ phê duyệt</div>
          <div className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
            {counts.pending}
          </div>
        </div>
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-[#059669]">Đã phê duyệt</div>
          <div className="text-2xl font-extrabold text-[#059669] mt-1 tabular-nums">
            {counts.approved}
          </div>
        </div>
        <div className="cemis-card p-4" title={`Chính xác: ${formatExact(counts.totalCo2e)} tCO₂e`}>
          <div className="text-xs font-medium text-slate-600">Tổng phát thải ước tính</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
            {formatEmission(counts.totalCo2e, 2)}{' '}
            <span className="text-xs font-medium text-slate-500">tCO₂e</span>
          </div>
        </div>
      </div>

      {/* Warning when Period is Locked */}
      {isPeriodLocked && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-3 text-amber-900 text-xs">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Kỳ báo cáo hiện tại đã khóa sổ!</strong> Chức năng kê khai, chỉnh sửa và import dữ liệu tạm thời bị khóa theo chuẩn ISO 14064-1.
            </span>
          </div>
          {canManagePeriods && (
            <button
              type="button"
              onClick={() => setIsPeriodModalOpen(true)}
              className="font-bold underline text-amber-800 hover:text-amber-950 shrink-0 cursor-pointer"
            >
              Mở lại sổ
            </button>
          )}
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="cemis-card p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm nguồn, số hóa đơn, NCC..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="cemis-input pl-9 pr-3 py-2 text-xs font-medium"
            />
          </div>

          {/* Scope Filters */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            {[
              { id: 'all', label: 'Tất cả', activeClass: 'text-[#0F172A]' },
              { id: 'scope_1', label: 'Scope 1', activeClass: 'text-orange-600' },
              { id: 'scope_2', label: 'Scope 2', activeClass: 'text-[#0D9488]' },
              { id: 'scope_3', label: 'Scope 3', activeClass: 'text-indigo-600' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveFilterScope(s.id)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeFilterScope === s.id
                    ? `bg-white ${s.activeClass} font-bold shadow-xs`
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Period selector */}
          {kyList.length > 0 && (
            <select
              aria-label="Lọc theo kỳ báo cáo"
              value={selectedKyId}
              onChange={(e) =>
                setSelectedKyId(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="cemis-input !w-auto px-3 py-2 text-xs font-medium cursor-pointer"
            >
              <option value="all">Mọi kỳ báo cáo</option>
              {openPeriods.map((k) => (
                <option key={k.id} value={k.id}>
                  {formatPeriodLabel(k.tenKy)} ({k.trangThaiKhoaSo === 'da_khoa_so' ? 'Đã khóa' : 'Mở'})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Status Pills */}
        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          {[
            {
              id: 'all',
              label: `Tất cả (${dataList.length})`,
              active: 'bg-[#0F172A] text-white border-[#0F172A]',
              idle: 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
            },
            {
              id: 'cho_duyet',
              label: `Chờ duyệt (${counts.pending})`,
              active: 'bg-amber-600 text-white border-amber-600',
              idle: 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50',
            },
            {
              id: 'da_duyet',
              label: `Đã duyệt (${counts.approved})`,
              active: 'bg-[#059669] text-white border-[#059669]',
              idle: 'bg-white text-[#059669] border-emerald-200 hover:bg-emerald-50',
            },
            {
              id: 'tu_choi',
              label: `Từ chối (${counts.rejected})`,
              active: 'bg-rose-600 text-white border-rose-600',
              idle: 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50',
            },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveFilterStatus(st.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                activeFilterStatus === st.id ? st.active : st.idle
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="cemis-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] xl:min-w-0 xl:table-fixed text-left text-[13px] border-collapse">
            <thead className="bg-slate-50/95 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wide text-[11px] leading-tight">
              <tr>
                <th className="w-[16%] pl-4 pr-2 py-3">Nguồn phát thải</th>
                <th className="w-[8.5%] px-1.5 py-3">Scope</th>
                <th className="w-[13.5%] px-2 py-3">Cơ sở / Kỳ</th>
                <th className="w-[11%] px-2 py-3 text-right">Lượng tiêu thụ</th>
                <th className="w-[13%] px-2 py-3">Hóa đơn / NCC</th>
                <th className="w-[10.5%] px-2 py-3 text-right">Phát thải (tCO₂e)</th>
                <th className="w-[10.5%] px-1.5 py-3 text-center">Trạng thái</th>
                <th className="w-[8.5%] px-1.5 py-3 text-center">Minh chứng</th>
                <th className="w-[8.5%] pl-1.5 pr-3 py-3 text-center max-xl:sticky max-xl:right-0 max-xl:z-10 max-xl:bg-slate-50 max-xl:shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.12)]">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2.5 text-[#059669]" />
                    <div className="font-semibold text-[#0F172A]">Đang tải dữ liệu hoạt động...</div>
                  </td>
                </tr>
              ) : paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-0">
                    <EmptyState
                      icon={<FileSpreadsheet className="w-6 h-6" />}
                      title="Không tìm thấy dữ liệu hoạt động phù hợp"
                      description="Thử thay đổi bộ lọc phạm vi, trạng thái hoặc tạo mới phiếu kê khai dữ liệu tiêu thụ."
                    />
                  </td>
                </tr>
              ) : (
                paginatedData.map((item) => (
                  <tr
                    key={item.id}
                    className="group hover:bg-slate-50/90 transition-colors align-middle"
                  >
                    {/* Nguồn phát thải */}
                    <td className="pl-4 pr-2 py-3">
                      <div
                        title={item.tenNguon}
                        className="font-semibold text-[#0F172A] leading-snug line-clamp-2 break-words"
                      >
                        {item.tenNguon}
                      </div>
                      <span
                        title={item.maNguon}
                        className="block font-mono text-[11px] text-slate-400 truncate mt-0.5"
                      >
                        {item.maNguon}
                      </span>
                    </td>

                    {/* Scope */}
                    <td className="px-1.5 py-3">
                      {renderCompactScopeBadge(item.phamVi)}
                    </td>

                    {/* Cơ sở / Kỳ */}
                    <td className="px-2 py-3 text-slate-700">
                      <div
                        title={item.tenToChuc}
                        className="font-medium leading-snug line-clamp-2 break-words"
                      >
                        {item.tenToChuc}
                      </div>
                      <div
                        title={formatPeriodLabel(item.tenKyBaoCao)}
                        className="text-[11px] text-slate-500 truncate mt-0.5"
                      >
                        {formatPeriodLabel(item.tenKyBaoCao)}
                      </div>
                    </td>

                    {/* Lượng tiêu thụ */}
                    <td className="px-2 py-3 text-right tabular-nums">
                      <div className="font-bold text-[#0F172A] leading-snug break-words">
                        {formatQuantity(item.soLuongNhap)}{' '}
                        <span className="font-normal text-slate-500 text-xs">{item.donViNhap}</span>
                      </div>
                      {item.soLuongQuyChuan !== item.soLuongNhap && (
                        <div className="text-[11px] text-[#059669] font-mono">
                          (= {formatQuantity(item.soLuongQuyChuan)})
                        </div>
                      )}
                    </td>

                    {/* Hóa đơn / Nhà cung cấp */}
                    <td className="px-2 py-3 text-slate-600">
                      <div
                        title={item.soHoaDon || undefined}
                        className="font-mono text-xs font-medium text-[#1E293B] truncate"
                      >
                        {item.soHoaDon || '—'}
                      </div>
                      {item.nhaCungCap && (
                        <div
                          title={item.nhaCungCap}
                          className="text-[11px] text-slate-500 leading-snug line-clamp-2 break-words mt-0.5"
                        >
                          {item.nhaCungCap}
                        </div>
                      )}
                    </td>

                    {/* Phát thải (tCO2e) */}
                    <td
                      className="px-2 py-3 text-right font-bold text-[#059669] font-mono tabular-nums whitespace-nowrap"
                      title={
                        item.ketQuaPhatThaiTanCo2e != null
                          ? `${formatExact(item.ketQuaPhatThaiTanCo2e)} tCO₂e`
                          : undefined
                      }
                    >
                      {item.ketQuaPhatThaiTanCo2e != null
                        ? item.ketQuaPhatThaiTanCo2e.toFixed(4)
                        : '—'}
                    </td>

                    {/* Trạng thái */}
                    <td className="px-1.5 py-3 text-center">
                      {renderCompactStatusBadge(item.trangThaiDuyet)}
                    </td>

                    {/* Minh chứng */}
                    <td className="px-1.5 py-3 text-center">
                      {item.minhChungs && item.minhChungs.length > 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            viewProofFile(item.minhChungs[0].id, item.minhChungs[0].tenFile)
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#059669] border border-emerald-200/80 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          title={`Xem minh chứng: ${item.minhChungs[0].tenFile}`}
                        >
                          <FileCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>{item.minhChungs.length} file</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 text-[11px] italic whitespace-nowrap">
                          Chưa có
                        </span>
                      )}
                    </td>

                    {/* Thao tác */}
                    <td className="pl-1.5 pr-3 py-3 text-center max-xl:sticky max-xl:right-0 max-xl:bg-white group-hover:bg-slate-50 max-xl:shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.12)] transition-colors">
                      <div className="flex items-center justify-center gap-1.5">
                        {canAttachProof(item) && (
                          <button
                            type="button"
                            onClick={() => handleOpenProofModal(item)}
                            className="w-7 h-7 xl:w-8 xl:h-8 inline-flex items-center justify-center rounded-lg bg-white hover:bg-emerald-50 text-slate-600 hover:text-[#059669] border border-slate-200 hover:border-emerald-300 transition-colors cursor-pointer shrink-0"
                            title="Đính kèm minh chứng / hóa đơn VAT"
                            aria-label="Đính kèm minh chứng"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canRecalculate(item) && (
                          <button
                            type="button"
                            disabled={recalculatingId !== null}
                            onClick={() => handleRecalculate(item)}
                            className="w-7 h-7 xl:w-8 xl:h-8 inline-flex items-center justify-center rounded-lg bg-teal-50/80 hover:bg-teal-100 text-[#0D9488] border border-teal-200/80 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                            title="Tính lại phát thải theo hệ số đang áp dụng (có nhật ký)"
                            aria-label="Tính lại phát thải"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${
                                recalculatingId === item.id ? 'animate-spin' : ''
                              }`}
                            />
                          </button>
                        )}
                        {!canAttachProof(item) && !canRecalculate(item) && (
                          <span
                            title="Bản ghi đã khóa, không thể chỉnh sửa"
                            aria-label="Bản ghi đã khóa"
                            className="w-7 h-7 inline-flex items-center justify-center rounded-lg bg-slate-50 text-slate-400 border border-slate-200/70"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          totalItems={filteredData.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Modal Đính Kèm Minh Chứng */}
      {isProofModalOpen && proofTargetItem && canAttachProof(proofTargetItem) && (
        <ModalShell
          title="Tải Lên Minh Chứng Kiểm Toán"
          subtitle="Đính kèm hóa đơn VAT hoặc biên bản bàn giao làm căn cứ thẩm định"
          icon={<Paperclip className="w-4 h-4" />}
          maxWidthClass="max-w-md"
          onClose={() => setIsProofModalOpen(false)}
        >
          <div className="space-y-4 text-xs">
            <div className="bg-[#F8FAFC] p-3.5 rounded-xl space-y-1.5 text-slate-700 border border-slate-200/80">
              <div>
                • Nguồn: <strong className="text-[#0F172A]">{proofTargetItem.tenNguon}</strong>
              </div>
              <div>
                • Số lượng:{' '}
                <strong className="text-[#0F172A] tabular-nums">
                  {formatQuantity(proofTargetItem.soLuongNhap)} {proofTargetItem.donViNhap}
                </strong>
              </div>
              <div>
                • Số hóa đơn:{' '}
                <span className="font-mono font-semibold text-[#0F172A]">
                  {proofTargetItem.soHoaDon || 'Chưa ghi'}
                </span>
              </div>
            </div>

            <form onSubmit={handleUploadProofSubmit} className="space-y-4">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Chọn tệp tin (PDF, JPG, PNG, XLSX - tối đa 10MB):
                </label>
                <div className="border-2 border-dashed border-slate-300 hover:border-[#059669] rounded-xl p-6 text-center relative bg-[#F8FAFC] transition-colors">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.xlsx,.docx"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setProofFile(e.target.files[0]);
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    required
                  />
                  <Upload className="w-6 h-6 text-[#059669] mx-auto mb-1.5" />
                  {proofFile ? (
                    <span className="font-bold text-[#059669] block truncate">
                      ✓ {proofFile.name} ({(proofFile.size / 1024).toFixed(1)} KB)
                    </span>
                  ) : (
                    <span className="text-slate-500 font-medium">
                      Click hoặc kéo thả file chứng từ vào đây
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Ghi chú chứng từ (tùy chọn):
                </label>
                <input
                  type="text"
                  placeholder="VD: Hóa đơn điện lực kỳ 1 đã ký số"
                  value={proofNote}
                  onChange={(e) => setProofNote(e.target.value)}
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsProofModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUploadingProof || !proofFile}
                  className="px-5 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl font-semibold shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isUploadingProof ? 'Đang tải lên...' : 'Lưu Minh Chứng'}
                </button>
              </div>
            </form>
          </div>
        </ModalShell>
      )}

      {/* Modal Quản Lý Kỳ Báo Cáo & Khóa Sổ */}
      {canManagePeriods && isPeriodModalOpen && (
        <ModalShell
          title="Quản Lý Kỳ Báo Cáo Kiểm Kê & Khóa Sổ"
          subtitle="Tạo mới kỳ kiểm kê và quản lý trạng thái khóa sổ theo chuẩn ISO 14064-1"
          icon={<Calendar className="w-4 h-4" />}
          maxWidthClass="max-w-2xl"
          onClose={() => setIsPeriodModalOpen(false)}
        >
          <div className="space-y-5 text-xs">
            <div className="space-y-2.5">
              <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Danh Sách Kỳ Báo Cáo ({kyList.length})
              </h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-[11px]">
                    <tr>
                      <th className="px-3.5 py-2.5">Tên Kỳ</th>
                      <th className="px-3.5 py-2.5">Thời Gian</th>
                      <th className="px-3.5 py-2.5 text-right">Phát Thải</th>
                      <th className="px-3.5 py-2.5 text-center">Trạng Thái Sổ</th>
                      <th className="px-3.5 py-2.5 text-center">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {kyList.map((k) => (
                      <tr key={k.id} className="hover:bg-slate-50/80">
                        <td className="px-3.5 py-2.5 font-semibold text-[#0F172A]">
                          {formatPeriodLabel(k.tenKy)}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-500 tabular-nums">
                          {k.ngayBatDau} → {k.ngayKetThuc}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-bold text-[#059669] tabular-nums">
                          {k.tongPhatThaiTanCo2e?.toFixed(3)} tCO₂e
                        </td>
                        <td className="px-3.5 py-2.5 text-center">
                          {k.trangThaiKhoaSo === 'da_khoa_so' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              <Lock className="w-3 h-3" /> Đã khóa sổ
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-[#059669] border border-emerald-200">
                              <Unlock className="w-3 h-3" /> Đang mở sổ
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleLockPeriod(k.id, k.trangThaiKhoaSo || 'mo_so')
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                              k.trangThaiKhoaSo === 'da_khoa_so'
                                ? 'bg-emerald-50 text-[#059669] hover:bg-emerald-100 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                            }`}
                          >
                            {k.trangThaiKhoaSo === 'da_khoa_so' ? 'Mở lại sổ' : 'Khóa sổ'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <form
              onSubmit={handleCreatePeriod}
              className="space-y-3.5 pt-4 border-t border-slate-100"
            >
              <h4 className="font-bold text-[#0F172A]">Thêm Kỳ Báo Cáo Mới</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Tên kỳ:</label>
                  <input
                    type="text"
                    value={newPeriodData.tenKy}
                    onChange={(e) => setNewPeriodData({ ...newPeriodData, tenKy: e.target.value })}
                    className="cemis-input px-3 py-2 text-xs font-medium"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Từ ngày:</label>
                  <input
                    type="date"
                    value={newPeriodData.ngayBatDau}
                    onChange={(e) =>
                      setNewPeriodData({ ...newPeriodData, ngayBatDau: e.target.value })
                    }
                    className="cemis-input px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Đến ngày:</label>
                  <input
                    type="date"
                    value={newPeriodData.ngayKetThuc}
                    onChange={(e) =>
                      setNewPeriodData({ ...newPeriodData, ngayKetThuc: e.target.value })
                    }
                    className="cemis-input px-3 py-2 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl font-semibold shadow-sm cursor-pointer"
                >
                  Tạo Kỳ Mới
                </button>
              </div>
            </form>
          </div>
        </ModalShell>
      )}

      {/* Modal Kê Khai Mới */}
      {canModifyActivities && isCreateOpen && (
        <ModalShell
          title="Kê Khai Dữ Liệu Tiêu Thụ Năng Lượng / Nhiên Liệu"
          subtitle="Số liệu sau khi kê khai sẽ tự động chuyển vào quy trình thẩm định & tính toán tCO₂e"
          icon={<Plus className="w-4 h-4" />}
          onClose={() => setIsCreateOpen(false)}
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">Kỳ báo cáo:</label>
                <select
                  value={formData.idKyBaoCao}
                  onChange={(e) =>
                    setFormData({ ...formData, idKyBaoCao: Number(e.target.value) })
                  }
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                >
                  <option value={0}>Chọn kỳ đang mở</option>
                  {openPeriods.map((k) => (
                    <option key={k.id} value={k.id}>
                      {formatPeriodLabel(k.tenKy)}{' '}
                      {k.trangThaiKhoaSo === 'da_khoa_so' ? '(Đã khóa)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Nguồn phát thải:
                </label>
                <select
                  value={formData.idNguonPhatThai}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    const selectedSource = danhMucNguon.find((s) => s.id === id);
                    setFormData({
                      ...formData,
                      idNguonPhatThai: id,
                      donViNhap: selectedSource
                        ? selectedSource.donViTinhChuan
                        : formData.donViNhap,
                    });
                  }}
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                >
                  {danhMucNguon.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.tenNguon} ({s.phamVi.toUpperCase().replace('_', ' ')})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Số lượng tiêu thụ (*):
                </label>
                <input
                  type="number"
                  step="any"
                  value={formData.soLuongNhap}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      soLuongNhap: e.target.value === '' ? '' : Number(e.target.value),
                    })
                  }
                  min="0.00000001"
                  className="cemis-input px-3 py-2.5 text-xs font-bold text-[#0F172A] tabular-nums"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">Đơn vị nhập:</label>
                <input
                  type="text"
                  value={formData.donViNhap}
                  onChange={(e) => setFormData({ ...formData, donViNhap: e.target.value })}
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                  placeholder="kWh, lit, m3, kg, tan, BTU, GJ..."
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Số hóa đơn VAT / Chứng từ:
                </label>
                <input
                  type="text"
                  placeholder="VD: HD-EVN-00234"
                  value={formData.soHoaDon}
                  onChange={(e) => setFormData({ ...formData, soHoaDon: e.target.value })}
                  className="cemis-input px-3 py-2.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">Ngày hóa đơn:</label>
                <input
                  type="date"
                  value={formData.ngayHoaDon}
                  onChange={(e) => setFormData({ ...formData, ngayHoaDon: e.target.value })}
                  className="cemis-input px-3 py-2.5 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1.5">
                Nhà cung cấp / Đơn vị giao nhận:
              </label>
              <input
                type="text"
                placeholder="VD: Công ty Điện lực Tân Bình"
                value={formData.nhaCungCap}
                onChange={(e) => setFormData({ ...formData, nhaCungCap: e.target.value })}
                className="cemis-input px-3 py-2.5 text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1.5">Ghi chú:</label>
              <input
                type="text"
                placeholder="VD: Tiêu thụ điện xưởng A ca ngày"
                value={formData.ghiChu}
                onChange={(e) => setFormData({ ...formData, ghiChu: e.target.value })}
                className="cemis-input px-3 py-2.5 text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl font-semibold shadow-sm cursor-pointer"
              >
                Gửi Duyệt &amp; Tính Toán
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal Import Excel Mẫu */}
      {canModifyActivities && isImportOpen && (
        <ModalShell
          title="Import Dữ Liệu Tiêu Thụ Bằng File Excel Mẫu"
          subtitle="Hỗ trợ nhập hàng loạt hoạt động Scope 1, 2, 3 theo biểu mẫu chuẩn CEMIS"
          icon={<Upload className="w-4 h-4" />}
          onClose={() => setIsImportOpen(false)}
        >
          <div className="space-y-5 text-xs">
            {/* Bước 1: Tải file mẫu */}
            <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-3">
              <div className="flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <div className="text-emerald-950">
                  <strong className="block font-bold">
                    Bước 1: Tải file Excel mẫu đã chuẩn hóa
                  </strong>
                  <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
                    File mẫu chứa sẵn cấu trúc các cột và sheet{' '}
                    <strong>Danh_Muc_Ma_Nguon</strong> (Mã nguồn Scope 1, Scope 2, Scope 3) để bạn
                    tra cứu nhập liệu.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#059669] hover:bg-[#047857] text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Tải File Excel Mẫu (.xlsx)</span>
              </button>
            </div>

            {/* Bước 2: Upload file đã điền */}
            <form onSubmit={handleImportSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="import-facility" className="block font-semibold text-[#1E293B] mb-1.5">
                    Cơ sở nhận dữ liệu:
                  </label>
                  <select
                    id="import-facility"
                    value={importFacilityId || ''}
                    disabled={selectedFacility !== 'all' || isImporting}
                    onChange={(e) => {
                      setModalFacilityId(Number(e.target.value));
                      setImportKyId(0);
                    }}
                    className="cemis-input px-3 py-2.5 text-xs font-medium"
                    required
                  >
                    <option value="">Chọn cơ sở</option>
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.tenToChuc}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="import-period" className="block font-semibold text-[#1E293B] mb-1.5">
                    Kỳ báo cáo ({selectedYear}):
                  </label>
                  <select
                    id="import-period"
                    value={importKyId || ''}
                    onChange={(e) => setImportKyId(Number(e.target.value))}
                    disabled={isImporting}
                    className="cemis-input px-3 py-2.5 text-xs font-medium"
                    required
                  >
                    <option value="">Chọn kỳ báo cáo</option>
                    {importPeriods.map((k) => (
                      <option key={k.id} value={k.id}>
                        {formatPeriodLabel(k.tenKy)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {importPeriods.length === 0 && (
                <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  Cơ sở này chưa có kỳ đang mở trong năm đã chọn. Hãy kiểm tra tại “Kỳ Kiểm Kê &amp; Khóa Sổ”.
                </p>
              )}

              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Bước 2: Chọn hoặc Kéo thả file Excel đã điền dữ liệu:
                </label>
                <div className="border-2 border-dashed border-slate-300 hover:border-[#059669] rounded-xl p-6 text-center transition-colors bg-[#F8FAFC] relative">
                  <input
                    type="file"
                    accept=".xlsx, .xls"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setSelectedImportFile(e.target.files[0]);
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <FileSpreadsheet className="w-8 h-8 text-[#059669] mx-auto mb-2" />
                  {selectedImportFile ? (
                    <div className="text-xs font-bold text-[#059669]">
                      ✓ Đã chọn file: <span className="underline">{selectedImportFile.name}</span> (
                      {(selectedImportFile.size / 1024).toFixed(1)} KB)
                    </div>
                  ) : (
                    <div>
                      <span className="text-xs font-semibold text-[#0F172A] block">
                        Chọn file Excel (.xlsx, .xls)
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5 block">
                        Hỗ trợ nhập hàng loạt hàng trăm dòng số liệu
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {importSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                  <span className="font-medium">{importSuccessMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsImportOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={
                    isImporting ||
                    !selectedImportFile ||
                    !importPeriod ||
                    importPeriod.trangThaiKhoaSo === 'da_khoa_so'
                  }
                  className={`px-5 py-2 rounded-xl font-semibold text-white transition-all ${
                    isImporting || !selectedImportFile
                      ? 'bg-slate-300 cursor-not-allowed'
                      : 'bg-[#059669] hover:bg-[#047857] shadow-sm cursor-pointer'
                  }`}
                >
                  {isImporting ? 'Đang Import...' : 'Bắt Đầu Import Dữ Liệu'}
                </button>
              </div>
            </form>
          </div>
        </ModalShell>
      )}
    </div>
  );
};
