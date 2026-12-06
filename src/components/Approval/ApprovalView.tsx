import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  CheckCircle,
  XCircle,
  FileText,
  RefreshCw,
  ExternalLink,
  Search,
  User,
  Calendar,
} from 'lucide-react';
import { apiClient, viewProofFile } from '../../api/client';
import { toast } from '../Common/Toast';
import { DuLieuHoatDong } from '../../types';
import {
  ApprovalStatusBadge,
  EmptyState,
  ErrorBanner,
  LoadingState,
  ModalShell,
  PageHeader,
  PaginationBar,
  ScopeBadge,
} from '../Common/UI';
import { formatExact, formatPeriodLabel, formatQuantity } from '../../utils/format';

interface ApprovalViewProps {
  selectedFacility?: string;
  selectedYear?: number;
}

export const ApprovalView: React.FC<ApprovalViewProps> = ({ selectedFacility = 'all' }) => {
  const [items, setItems] = useState<DuLieuHoatDong[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'cho_duyet' | 'da_duyet' | 'tu_choi'>('cho_duyet');
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Reject Modal State
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [rejectItem, setRejectItem] = useState<DuLieuHoatDong | null>(null);
  const [rejectReason, setRejectReason] = useState('Số liệu không khớp với hóa đơn VAT đính kèm');

  const fetchItems = async () => {
    setLoading(true);
    setError('');
    try {
      const facilityParam = selectedFacility !== 'all' ? `toChucId=${selectedFacility}&` : '';
      const res = await apiClient.get(
        `/DuLieuHoatDong?${facilityParam}trangThaiDuyet=${statusFilter}`
      );
      if (res.data?.data) {
        setItems(res.data.data);
      } else {
        setItems([]);
      }
    } catch (err: any) {
      console.error('Error fetching approval items:', err);
      setError(
        err.response?.data?.message || 'Không thể tải danh sách phê duyệt từ máy chủ.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [selectedFacility, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedFacility, statusFilter, searchTerm]);

  const handleApprove = async (id: number) => {
    setProcessingId(id);
    try {
      await apiClient.post(`/DuLieuHoatDong/${id}/phe-duyet`, {
        hanhDong: 'da_duyet',
        ghiChu: 'Quản lý cơ sở đã thẩm tra và phê duyệt số liệu hợp lệ.',
      });
      setItems((prev) => prev.filter((i) => i.id !== id));
      toast.success(
        'Đã phê duyệt thành công! Động cơ tính toán phát thải KNK đã cập nhật số liệu.'
      );
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi phê duyệt bản ghi.');
    } finally {
      setProcessingId(null);
    }
  };

  const openRejectModal = (item: DuLieuHoatDong) => {
    setRejectItem(item);
    setIsRejectOpen(true);
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectItem) return;
    if (!rejectReason.trim()) {
      toast.warning('Vui lòng nhập lý do từ chối.');
      return;
    }

    setProcessingId(rejectItem.id);
    try {
      await apiClient.post(`/DuLieuHoatDong/${rejectItem.id}/phe-duyet`, {
        hanhDong: 'tu_choi',
        lyDoTuChoi: rejectReason,
      });
      setItems((prev) => prev.filter((i) => i.id !== rejectItem.id));
      setIsRejectOpen(false);
      toast.warning('Đã từ chối phiếu kê khai.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi từ chối bản ghi.');
    } finally {
      setProcessingId(null);
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.tenNguon.toLowerCase().includes(q) ||
        i.tenToChuc.toLowerCase().includes(q) ||
        i.tenNguoiNhap.toLowerCase().includes(q) ||
        (i.soHoaDon && i.soHoaDon.toLowerCase().includes(q))
    );
  }, [items, searchTerm]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  return (
    <div className="p-5 sm:p-6 lg:p-7 space-y-6">
      <PageHeader
        icon={<CheckSquare className="w-5 h-5" />}
        title="Trung Tâm Thẩm Định & Phê Duyệt Dữ Liệu"
        subtitle="Quy trình kiểm soát chất lượng dữ liệu 2 bước theo chuẩn ISO 14064-1 (Nhập liệu → Quản lý thẩm định → Khóa sổ)"
        actions={
          <button
            type="button"
            onClick={fetchItems}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:text-[#059669] bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-xs text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#059669]' : ''}`} />
            <span>Làm mới</span>
          </button>
        }
      />

      {/* Filter Toolbar */}
      <div className="cemis-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold w-fit">
          {[
            { id: 'cho_duyet' as const, label: 'Chờ phê duyệt', active: 'text-amber-700' },
            { id: 'da_duyet' as const, label: 'Đã phê duyệt', active: 'text-[#059669]' },
            { id: 'tu_choi' as const, label: 'Đã từ chối', active: 'text-rose-700' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === tab.id
                  ? `bg-white ${tab.active} shadow-xs font-bold`
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm nguồn, cơ sở, người kê khai, hóa đơn..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="cemis-input pl-9 pr-3 py-2 text-xs font-medium"
            />
          </div>
          <span className="text-xs text-slate-500 shrink-0 tabular-nums">
            <strong className="text-[#0F172A]">{filteredItems.length}</strong> phiếu
          </span>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchItems} />}

      {loading ? (
        <LoadingState message="Đang tải danh sách phiếu thẩm định..." />
      ) : filteredItems.length === 0 ? (
        <div className="cemis-card">
          <EmptyState
            icon={<CheckCircle className="w-6 h-6 text-[#059669]" />}
            title={
              statusFilter === 'cho_duyet'
                ? 'Không có phiếu kê khai nào đang chờ phê duyệt'
                : 'Không có dữ liệu trong danh mục này'
            }
            description={
              statusFilter === 'cho_duyet'
                ? 'Tất cả dữ liệu kê khai đã được kiểm tra và xử lý hoàn tất.'
                : 'Dữ liệu sẽ xuất hiện tại đây khi có hành động thẩm định tương ứng.'
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedItems.map((item) => (
            <div
              key={item.id}
              className="cemis-card cemis-card-interactive p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5"
            >
              <div className="space-y-3 flex-1 min-w-0 w-full">
                {/* Top Header Row */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  <ScopeBadge scope={item.phamVi} />
                  <span className="font-bold text-[15px] text-[#0F172A]">{item.tenNguon}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-[13px] font-semibold text-slate-700">{item.tenToChuc}</span>
                  <span className="text-[13px] text-slate-500">
                    ({formatPeriodLabel(item.tenKyBaoCao)})
                  </span>
                  <ApprovalStatusBadge status={item.trangThaiDuyet} />
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[13px] bg-[#F8FAFC] p-4 rounded-xl border border-slate-200/70">
                  <div>
                    <span className="text-slate-500 block text-xs font-medium">
                      Số lượng tiêu thụ
                    </span>
                    <strong className="text-[#0F172A] text-[15px] font-bold tabular-nums mt-0.5 block">
                      {formatQuantity(item.soLuongNhap)} {item.donViNhap}
                    </strong>
                    {item.soLuongQuyChuan !== item.soLuongNhap && (
                      <span className="block text-xs text-[#059669] font-mono">
                        Quy chuẩn: {formatQuantity(item.soLuongQuyChuan)}
                      </span>
                    )}
                  </div>

                  <div
                    title={
                      item.ketQuaPhatThaiTanCo2e != null
                        ? `${formatExact(item.ketQuaPhatThaiTanCo2e)} tCO₂e`
                        : undefined
                    }
                  >
                    <span className="text-slate-500 block text-xs font-medium">
                      Phát thải tính toán
                    </span>
                    <strong className="text-[#059669] text-[15px] font-extrabold font-mono tabular-nums mt-0.5 block">
                      {item.ketQuaPhatThaiTanCo2e != null
                        ? `${item.ketQuaPhatThaiTanCo2e.toFixed(4)} tCO₂e`
                        : 'Đang chờ tính'}
                    </strong>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-xs font-medium">
                      Hóa đơn / Chứng từ
                    </span>
                    <span
                      title={item.soHoaDon || undefined}
                      className="font-mono font-semibold text-[#1E293B] mt-0.5 block truncate"
                    >
                      {item.soHoaDon || 'Chưa có'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-xs font-medium">
                      Nhà cung cấp
                    </span>
                    <span
                      title={item.nhaCungCap || undefined}
                      className="font-medium text-[#1E293B] truncate block mt-0.5"
                    >
                      {item.nhaCungCap || 'Chưa rõ'}
                    </span>
                  </div>
                </div>

                {/* Meta & Attachments */}
                <div className="flex items-center gap-4 text-xs text-slate-600 flex-wrap">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    Người kê khai: <strong className="text-[#0F172A]">{item.tenNguoiNhap}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Ngày chứng từ: <span>{item.ngayHoaDon || item.ngaySuDung || 'N/A'}</span>
                  </span>

                  {item.minhChungs && item.minhChungs.length > 0 ? (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-slate-500">Minh chứng:</span>
                      {item.minhChungs.map((mc) => (
                        <button
                          key={mc.id}
                          type="button"
                          title={mc.tenFile}
                          onClick={() => viewProofFile(mc.id, mc.tenFile)}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 text-[#059669] hover:bg-emerald-100 border border-emerald-200/70 font-semibold transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span className="max-w-[180px] truncate">{mc.tenFile}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="text-slate-400 italic">Chưa đính kèm minh chứng</span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              {statusFilter === 'cho_duyet' && (
                <div className="flex items-center gap-2.5 self-end lg:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => openRejectModal(item)}
                    disabled={processingId === item.id}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Từ chối</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprove(item.id)}
                    disabled={processingId === item.id}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#059669] text-white hover:bg-[#047857] text-xs font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>
                      {processingId === item.id ? 'Đang duyệt...' : 'Phê duyệt & Tính toán'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          ))}

          <div className="cemis-card overflow-hidden">
            <PaginationBar
              totalItems={filteredItems.length}
              currentPage={currentPage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {isRejectOpen && rejectItem && (
        <ModalShell
          title="Từ Chối Phiếu Kê Khai Dữ Liệu"
          subtitle={`Phản hồi yêu cầu hiệu chỉnh tới ${rejectItem.tenNguoiNhap}`}
          icon={<XCircle className="w-4 h-4 text-rose-600" />}
          maxWidthClass="max-w-md"
          onClose={() => setIsRejectOpen(false)}
        >
          <form onSubmit={handleConfirmReject} className="space-y-4 text-xs">
            <p className="text-slate-600 leading-relaxed">
              Vui lòng nhập lý do từ chối cho nguồn{' '}
              <strong className="text-[#0F172A]">{rejectItem.tenNguon}</strong> ({rejectItem.tenToChuc}) để nhân viên kê khai điều chỉnh chính xác.
            </p>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1.5">
                Lý do từ chối (*):
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="cemis-input p-3 text-xs font-medium"
                rows={3}
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsRejectOpen(false)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={processingId === rejectItem.id}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {processingId === rejectItem.id ? 'Đang xử lý...' : 'Xác Nhận Từ Chối'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};
