import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame,
  Plus,
  CheckCircle2,
  Globe,
  RefreshCw,
  AlertCircle,
  Search,
  PauseCircle,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { toast } from '../Common/Toast';
import { HeSoPhatThai, HeSoGwp, DanhMucNguon } from '../../types';
import {
  EmptyState,
  ErrorBanner,
  ModalShell,
  PageHeader,
  PaginationBar,
  ScopeBadge,
} from '../Common/UI';

interface EmissionFactorsViewProps {
  canManage: boolean;
}

export const EmissionFactorsView: React.FC<EmissionFactorsViewProps> = ({ canManage }) => {
  const [factors, setFactors] = useState<HeSoPhatThai[]>([]);
  const [gwpList, setGwpList] = useState<HeSoGwp[]>([]);
  const [danhMucNguon, setDanhMucNguon] = useState<DanhMucNguon[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const [activeGwpVersion, setActiveGwpVersion] = useState<string>('AR5');
  const [filterScope, setFilterScope] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<number | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    idNguonPhatThai: 4,
    idGwp: 1,
    tenHeSo: '',
    nguonGoc: 'IPCC 2006 Guidelines',
    namApDung: 2026,
    heSoCo2: 0,
    heSoCh4: 0,
    heSoN2o: 0,
    tongHeSoCo2e: 0,
    donViHeSo: 'kgCO2e/kWh',
    ghiChu: '',
  });

  const selectedGwp = gwpList.find((g) => g.id === formData.idGwp);
  const hasGasComponents =
    formData.heSoCo2 > 0 || formData.heSoCh4 > 0 || formData.heSoN2o > 0;
  const calculatedFactor = hasGasComponents
    ? formData.heSoCo2 * (selectedGwp?.gwpCo2 ?? 1) +
      formData.heSoCh4 * (selectedGwp?.gwpCh4 ?? 28) +
      formData.heSoN2o * (selectedGwp?.gwpN2o ?? 265)
    : formData.tongHeSoCo2e;

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [resEF, resGwp, resNguon] = await Promise.all([
        apiClient.get('/HeSoPhatThai'),
        apiClient.get('/HeSoPhatThai/gwp'),
        apiClient.get('/HeSoPhatThai/danh-muc-nguon'),
      ]);

      if (resEF.data?.data) setFactors(resEF.data.data);
      if (resGwp.data?.data) {
        setGwpList(resGwp.data.data);
        if (resGwp.data.data.length > 0) {
          setFormData((prev) => ({ ...prev, idGwp: resGwp.data.data[0].id }));
        }
      }
      if (resNguon.data?.data) {
        setDanhMucNguon(resNguon.data.data);
        if (resNguon.data.data.length > 0) {
          setFormData((prev) => ({
            ...prev,
            idNguonPhatThai: resNguon.data.data[0].id,
            donViHeSo: `kgCO2e/${resNguon.data.data[0].donViTinhChuan}`,
          }));
        }
      }
    } catch (err: any) {
      console.error('Error fetching emission factors:', err);
      setError(
        err.response?.data?.message || 'Không thể tải bảng hệ số phát thải từ máy chủ.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterScope, filterYear, searchTerm]);

  const handleToggleApply = async (id: number, currentStatus: boolean | undefined) => {
    if (!canManage) return;
    const nextStatus = !currentStatus;
    try {
      await apiClient.patch(`/HeSoPhatThai/${id}/ap-dung?apDung=${nextStatus}`);
      setFactors((prev) =>
        prev.map((f) => (f.id === id ? { ...f, apDung: nextStatus } : f))
      );
      toast.success(`Đã ${nextStatus ? 'áp dụng' : 'hủy áp dụng'} hệ số phát thải.`);
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Có lỗi khi cập nhật trạng thái áp dụng.'
      );
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    if (!formData.tenHeSo.trim() || calculatedFactor <= 0) {
      toast.warning('Vui lòng nhập tên hệ số và tổng hệ số phát thải > 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        idNguonPhatThai: Number(formData.idNguonPhatThai),
        idGwp: Number(formData.idGwp),
        tenHeSo: formData.tenHeSo.trim(),
        nguonGoc: formData.nguonGoc.trim(),
        namApDung: Number(formData.namApDung),
        heSoCo2: Number(formData.heSoCo2),
        heSoCh4: Number(formData.heSoCh4),
        heSoN2o: Number(formData.heSoN2o),
        tongHeSoCo2e: calculatedFactor,
        donViHeSo: formData.donViHeSo.trim(),
        ghiChu: formData.ghiChu,
      };

      await apiClient.post('/HeSoPhatThai', payload);
      toast.success('Thêm hệ số phát thải thành công!');
      setIsModalOpen(false);
      await fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi thêm hệ số.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const availableYears = useMemo(() => {
    const set = new Set(factors.map((f) => f.namApDung));
    return Array.from(set).sort((a, b) => b - a);
  }, [factors]);

  const filteredFactors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return factors.filter((f) => {
      const matchScope = filterScope === 'all' || f.phamVi === filterScope;
      const matchYear = filterYear === 'all' || f.namApDung === filterYear;
      const matchSearch =
        !q ||
        f.tenHeSo.toLowerCase().includes(q) ||
        f.tenNguon.toLowerCase().includes(q) ||
        f.nguonGoc.toLowerCase().includes(q);
      return matchScope && matchYear && matchSearch;
    });
  }, [factors, filterScope, filterYear, searchTerm]);

  const paginatedFactors = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredFactors.slice(start, start + pageSize);
  }, [filteredFactors, currentPage, pageSize]);

  return (
    <div className="p-5 sm:p-6 lg:p-7 space-y-6">
      <PageHeader
        icon={<Flame className="w-5 h-5" />}
        title="Danh Mục Hệ Số Phát Thải (Emission Factors - EF)"
        subtitle={
          <>
            Cấu hình các hệ số quy đổi theo chuẩn <strong className="text-[#1E293B]">IPCC 2006</strong>,{' '}
            <strong className="text-[#1E293B]">Bộ TN&amp;MT</strong> và tiềm năng nóng lên toàn cầu{' '}
            <strong className="text-[#1E293B]">GWP AR5 / AR6</strong>
          </>
        }
        actions={
          <>
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:text-[#059669] bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-xs text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#059669]' : ''}`} />
              <span>Làm mới</span>
            </button>

            {canManage && (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm Hệ Số Mới</span>
              </button>
            )}
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {factors.some((f) => f.coSaiLechHeSo) && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span className="leading-relaxed">
            Có hệ số lưu trong danh mục lệch với tổng CO₂ + CH₄×GWP + N₂O×GWP. Bảng hiển thị hệ số hiệu dụng đang dùng để tính; cần thẩm định nguồn hệ số trước khi chỉnh dữ liệu gốc.
          </span>
        </div>
      )}

      {/* GWP Reference Card */}
      <div className="bg-gradient-to-r from-[#0F172A] to-slate-800 text-white rounded-2xl p-5 sm:p-6 shadow-md border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-[15px] text-white">
              Tiềm Năng Nóng Lên Toàn Cầu (Global Warming Potential - GWP)
            </h2>
            <p className="text-[13px] text-slate-300 mt-0.5">
              Quy chuẩn tính toán tương đương CO₂ (tCO₂e) cho các khí CH₄ và N₂O theo báo cáo IPCC
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/80 p-1.5 rounded-xl border border-slate-700/80 flex-wrap">
          {gwpList.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveGwpVersion(g.phienBanIpcc)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                activeGwpVersion === g.phienBanIpcc
                  ? 'bg-[#059669] text-white shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              IPCC {g.phienBanIpcc} (CO₂={g.gwpCo2 || 1}, CH₄={g.gwpCh4}, N₂O={g.gwpN2o})
            </button>
          ))}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="cemis-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm tên hệ số, nguồn, xuất xứ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="cemis-input pl-9 pr-3 py-2 text-xs font-medium"
            />
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            {[
              { id: 'all', label: 'Tất cả', active: 'text-[#0F172A]' },
              { id: 'scope_1', label: 'Scope 1', active: 'text-orange-600' },
              { id: 'scope_2', label: 'Scope 2', active: 'text-[#0D9488]' },
              { id: 'scope_3', label: 'Scope 3', active: 'text-indigo-600' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setFilterScope(s.id)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  filterScope === s.id
                    ? `bg-white ${s.active} font-bold shadow-xs`
                    : 'text-slate-500 hover:text-[#0F172A]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {availableYears.length > 0 && (
            <select
              aria-label="Lọc theo năm áp dụng"
              value={filterYear}
              onChange={(e) =>
                setFilterYear(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="cemis-input !w-auto px-3 py-2 text-xs font-medium cursor-pointer"
            >
              <option value="all">Mọi năm áp dụng</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="text-xs text-slate-500 tabular-nums">
          Tổng số: <strong className="text-[#0F172A]">{filteredFactors.length}</strong> hệ số
        </div>
      </div>

      {/* Factors Table */}
      <div className="cemis-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-xs whitespace-nowrap">
              <tr>
                <th className="px-5 py-3.5">Nguồn Phát Thải</th>
                <th className="px-4 py-3.5">Phạm vi</th>
                <th className="px-4 py-3.5">Nguồn Gốc Dữ Liệu</th>
                <th className="px-4 py-3.5 text-right">Năm Áp Dụng</th>
                <th className="px-4 py-3.5 text-right">Hệ Số Hiệu Dụng (EF)</th>
                <th className="px-4 py-3.5">Đơn vị</th>
                <th className="px-5 py-3.5 text-center">Trạng Thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[#059669]" />
                    <div className="font-semibold text-[#0F172A]">Đang tải dữ liệu hệ số...</div>
                  </td>
                </tr>
              ) : paginatedFactors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-0">
                    <EmptyState
                      icon={<Flame className="w-6 h-6" />}
                      title="Không tìm thấy hệ số phát thải phù hợp"
                      description="Thử thay đổi bộ lọc phạm vi hoặc từ khóa tìm kiếm."
                    />
                  </td>
                </tr>
              ) : (
                paginatedFactors.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/90 transition-colors">
                    <td className="px-5 py-4 min-w-[200px]">
                      <div className="font-bold text-[#0F172A]">{f.tenHeSo}</div>
                      <span className="font-mono text-xs text-slate-500">{f.tenNguon}</span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <ScopeBadge scope={f.phamVi} />
                    </td>
                    <td className="px-4 py-4 text-slate-600 max-w-xs truncate" title={f.nguonGoc}>
                      {f.nguonGoc}
                    </td>
                    <td className="px-4 py-4 text-right font-mono font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {f.namApDung}
                    </td>
                    <td className="px-4 py-4 text-right font-mono font-bold text-[#059669] text-[14px] tabular-nums whitespace-nowrap">
                      <div>
                        {f.tongHeSoCo2e.toLocaleString('vi-VN', { maximumFractionDigits: 10 })}
                      </div>
                      {f.coSaiLechHeSo && (
                        <div
                          className="text-[11px] text-amber-700 font-semibold font-sans"
                          title="Giá trị gốc trong cơ sở dữ liệu được giữ nguyên"
                        >
                          Cần đối chiếu: danh mục{' '}
                          {f.tongHeSoCo2eDaLuu?.toLocaleString('vi-VN', {
                            maximumFractionDigits: 10,
                          })}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 font-mono text-slate-600 whitespace-nowrap">
                      {f.donViHeSo}
                    </td>
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={() => handleToggleApply(f.id, f.apDung || false)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                          canManage ? 'cursor-pointer' : 'cursor-default'
                        } ${
                          f.apDung
                            ? 'bg-emerald-50 text-[#059669] border border-emerald-200/80 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200/70'
                        }`}
                        title={
                          canManage
                            ? 'Click để bật/tắt áp dụng'
                            : 'Chỉ quản trị viên hệ thống được thay đổi hệ số'
                        }
                      >
                        {f.apDung ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <PauseCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{f.apDung ? 'Đang áp dụng' : 'Tạm dừng'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          totalItems={filteredFactors.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Modal Thêm Hệ Số Mới */}
      {canManage && isModalOpen && (
        <ModalShell
          title="Thêm Hệ Số Phát Thải Mới"
          subtitle="Khai báo hệ số quy đổi CO₂e hoặc thành phần CO₂, CH₄, N₂O theo chuẩn IPCC"
          icon={<Flame className="w-4 h-4" />}
          onClose={() => setIsModalOpen(false)}
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-[#1E293B] mb-1.5">
                Nguồn phát thải áp dụng (*):
              </label>
              <select
                value={formData.idNguonPhatThai}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  const s = danhMucNguon.find((item) => item.id === id);
                  setFormData({
                    ...formData,
                    idNguonPhatThai: id,
                    donViHeSo: s ? `kgCO2e/${s.donViTinhChuan}` : formData.donViHeSo,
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

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1.5">Tên hệ số (*):</label>
              <input
                type="text"
                placeholder="VD: Hệ số phát thải điện lưới 2026"
                value={formData.tenHeSo}
                onChange={(e) => setFormData({ ...formData, tenHeSo: e.target.value })}
                className="cemis-input px-3 py-2.5 text-xs font-semibold"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Nguồn gốc dữ liệu:
                </label>
                <input
                  type="text"
                  placeholder="VD: IPCC 2006 / Bộ TN&MT"
                  value={formData.nguonGoc}
                  onChange={(e) => setFormData({ ...formData, nguonGoc: e.target.value })}
                  className="cemis-input px-3 py-2.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">Năm áp dụng:</label>
                <input
                  type="number"
                  value={formData.namApDung}
                  onChange={(e) => setFormData({ ...formData, namApDung: Number(e.target.value) })}
                  className="cemis-input px-3 py-2.5 text-xs font-bold tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Tổng hệ số CO₂e {hasGasComponents ? '(tự tính theo GWP):' : '(*):'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={hasGasComponents ? calculatedFactor : formData.tongHeSoCo2e}
                  onChange={(e) =>
                    setFormData({ ...formData, tongHeSoCo2e: Number(e.target.value) })
                  }
                  readOnly={hasGasComponents}
                  className="cemis-input px-3 py-2.5 text-xs font-mono font-bold text-[#059669] tabular-nums"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">Đơn vị hệ số:</label>
                <input
                  type="text"
                  value={formData.donViHeSo}
                  onChange={(e) => setFormData({ ...formData, donViHeSo: e.target.value })}
                  className="cemis-input px-3 py-2.5 text-xs font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1.5">
                Bộ GWP dùng để tính các thành phần khí:
              </label>
              <select
                value={formData.idGwp}
                onChange={(e) => setFormData({ ...formData, idGwp: Number(e.target.value) })}
                className="cemis-input px-3 py-2.5 text-xs font-medium"
              >
                {gwpList.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.phienBanIpcc} – CH₄={g.gwpCh4}, N₂O={g.gwpN2o}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3 bg-[#F8FAFC] p-3.5 rounded-xl border border-slate-200/80">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Hệ số CO₂:
                </label>
                <input
                  type="number"
                  step="any"
                  value={formData.heSoCo2}
                  onChange={(e) => setFormData({ ...formData, heSoCo2: Number(e.target.value) })}
                  className="cemis-input !bg-white px-2.5 py-2 text-xs font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Hệ số CH₄:
                </label>
                <input
                  type="number"
                  step="any"
                  value={formData.heSoCh4}
                  onChange={(e) => setFormData({ ...formData, heSoCh4: Number(e.target.value) })}
                  className="cemis-input !bg-white px-2.5 py-2 text-xs font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Hệ số N₂O:
                </label>
                <input
                  type="number"
                  step="any"
                  value={formData.heSoN2o}
                  onChange={(e) => setFormData({ ...formData, heSoN2o: Number(e.target.value) })}
                  className="cemis-input !bg-white px-2.5 py-2 text-xs font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl font-semibold shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Đang lưu...' : 'Lưu Hệ Số'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};
