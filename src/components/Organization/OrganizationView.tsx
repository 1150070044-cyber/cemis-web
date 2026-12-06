import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  GitBranch,
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  MapPin,
  CheckCircle2,
  PauseCircle,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { toast } from '../Common/Toast';
import { ToChuc } from '../../types';
import { FacilityForm, BranchForm } from './OrganizationForms';
import { OrganizationEditForm } from './OrganizationEditForm';
import {
  EmptyState,
  ErrorBanner,
  ModalShell,
  PageHeader,
  PaginationBar,
} from '../Common/UI';
import { formatQuantity } from '../../utils/format';

export const OrganizationView: React.FC<{
  mode?: 'facilities' | 'branches';
  canManage?: boolean;
}> = ({ mode = 'facilities', canManage = false }) => {
  const [organizations, setOrganizations] = useState<ToChuc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [parent, setParent] = useState('');
  const [filter, setFilter] = useState({ name: '', parent: '' });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<ToChuc | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const isBranch = mode === 'branches';

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/ToChuc/flat');
      setOrganizations(res.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể tải danh sách.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter.name, filter.parent, mode]);

  const deleteOrganization = async (org: ToChuc) => {
    if (!window.confirm(`Xóa ${org.tenToChuc}? Thao tác này không thể hoàn tác.`)) return;
    setDeleting(org.id);
    try {
      await apiClient.delete(`/ToChuc/${org.id}`);
      toast.success('Đã xóa đơn vị.');
      await load();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Không thể xóa đơn vị đang có dữ liệu liên quan.'
      );
    } finally {
      setDeleting(null);
    }
  };

  const facilities = useMemo(
    () => organizations.filter((o) => !o.idToChucCha),
    [organizations]
  );

  const allScopedRows = useMemo(
    () => organizations.filter((o) => Boolean(o.idToChucCha) === isBranch),
    [organizations, isBranch]
  );

  const rows = useMemo(
    () =>
      allScopedRows
        .filter((o) =>
          o.tenToChuc
            .toLocaleLowerCase('vi')
            .includes(filter.name.toLocaleLowerCase('vi'))
        )
        .filter((o) => !isBranch || !filter.parent || String(o.idToChucCha) === filter.parent),
    [allScopedRows, filter, isBranch]
  );

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, currentPage, pageSize]);

  const stats = useMemo(() => {
    const activeCount = allScopedRows.filter((o) => o.trangThai === 'hoat_dong').length;
    const totalArea = allScopedRows.reduce((s, o) => s + (o.dienTichSanM2 || 0), 0);
    const totalStaff = allScopedRows.reduce((s, o) => s + (o.soNhanVien || 0), 0);
    return { activeCount, totalArea, totalStaff };
  }, [allScopedRows]);

  const onSaved = () => {
    setAdding(false);
    toast.success(isBranch ? 'Đã thêm chi nhánh.' : 'Đã thêm cơ sở.');
    load();
  };

  const colSpan = (isBranch ? 7 : 6) + (canManage ? 1 : 0);

  return (
    <div className="p-5 sm:p-6 lg:p-7 space-y-6">
      <PageHeader
        icon={isBranch ? <GitBranch className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
        title={isBranch ? 'Quản Lý Danh Mục Chi Nhánh' : 'Quản Lý Danh Mục Cơ Sở'}
        subtitle={
          isBranch
            ? 'Quản lý các chi nhánh, phân xưởng trực thuộc từng cơ sở phục vụ phân bổ và kiểm kê KNK'
            : 'Quản lý thông tin nhà máy, văn phòng, diện tích sàn và quy mô nhân sự phục vụ tính cường độ phát thải'
        }
        actions={
          <>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#059669]' : ''}`} />
              <span>Làm mới</span>
            </button>
            {canManage && (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white px-4 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isBranch ? 'Thêm chi nhánh' : 'Thêm cơ sở'}</span>
              </button>
            )}
          </>
        }
      />

      {/* Quick KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-slate-600">
            Tổng số {isBranch ? 'chi nhánh' : 'cơ sở'}
          </div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
            {allScopedRows.length}
          </div>
        </div>
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-[#059669]">Đang hoạt động</div>
          <div className="text-2xl font-extrabold text-[#059669] mt-1 tabular-nums">
            {stats.activeCount}
          </div>
        </div>
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-slate-600">Tổng diện tích sàn</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
            {formatQuantity(stats.totalArea, 0)}{' '}
            <span className="text-xs font-medium text-slate-500">m²</span>
          </div>
        </div>
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-slate-600">Tổng quy mô nhân sự</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
            {formatQuantity(stats.totalStaff, 0)}{' '}
            <span className="text-xs font-medium text-slate-500">người</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setFilter({ name: name.trim(), parent });
        }}
        className="cemis-card p-4 flex flex-wrap items-center gap-3"
      >
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            aria-label="Tìm theo tên"
            placeholder={isBranch ? 'Tìm tên chi nhánh...' : 'Tìm tên cơ sở...'}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setFilter((prev) => ({ ...prev, name: e.target.value.trim() }));
            }}
            className="cemis-input pl-9 pr-3 py-2 text-xs font-medium"
          />
        </div>

        {isBranch && (
          <select
            aria-label="Lọc theo cơ sở"
            value={parent}
            onChange={(e) => {
              setParent(e.target.value);
              setFilter((prev) => ({ ...prev, parent: e.target.value }));
            }}
            className="cemis-input !w-auto px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="">Tất cả cơ sở trực thuộc</option>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.tenToChuc}
              </option>
            ))}
          </select>
        )}

        <button
          type="submit"
          className="px-4 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
        >
          Lọc
        </button>
      </form>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {/* Data Table */}
      <div className="cemis-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
              <tr>
                <th className="px-5 py-3.5">Mã</th>
                <th className="px-4 py-3.5">{isBranch ? 'Tên chi nhánh' : 'Tên cơ sở'}</th>
                {isBranch && <th className="px-4 py-3.5">Cơ sở trực thuộc</th>}
                <th className="px-4 py-3.5">Địa chỉ</th>
                <th className="px-4 py-3.5 text-right">Diện tích (m²)</th>
                <th className="px-4 py-3.5 text-right">Nhân sự</th>
                <th className="px-4 py-3.5 text-center">Trạng thái</th>
                {canManage && <th className="px-5 py-3.5 text-center">Tác vụ</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={colSpan} className="px-5 py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[#059669]" />
                    <div className="font-semibold text-[#0F172A]">Đang tải dữ liệu...</div>
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} className="p-0">
                    <EmptyState
                      icon={
                        isBranch ? (
                          <GitBranch className="w-6 h-6" />
                        ) : (
                          <Building2 className="w-6 h-6" />
                        )
                      }
                      title={`Không có ${isBranch ? 'chi nhánh' : 'cơ sở'} phù hợp`}
                      description="Thử điều chỉnh từ khóa tìm kiếm hoặc thêm mới đơn vị tổ chức."
                    />
                  </td>
                </tr>
              ) : (
                paginatedRows.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/90 transition-colors">
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-md">
                        {o.maToChuc}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-bold text-[#0F172A] min-w-[180px]">
                      {o.tenToChuc}
                    </td>
                    {isBranch && (
                      <td className="px-4 py-4 text-slate-700 font-medium min-w-[160px]">
                        {o.tenToChucCha || '—'}
                      </td>
                    )}
                    <td className="px-4 py-4 text-slate-600 max-w-xs" title={o.diaChi || undefined}>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{o.diaChi || '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-semibold text-[#1E293B] tabular-nums whitespace-nowrap">
                      {o.dienTichSanM2?.toLocaleString('vi-VN') ?? '—'}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold text-[#1E293B] tabular-nums whitespace-nowrap">
                      {o.soNhanVien?.toLocaleString('vi-VN') ?? '—'}
                    </td>
                    <td className="px-4 py-4 text-center whitespace-nowrap">
                      {o.trangThai === 'hoat_dong' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-[#059669] border border-emerald-200/80 text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold">
                          <PauseCircle className="w-3.5 h-3.5" />
                          Ngừng hoạt động
                        </span>
                      )}
                    </td>
                    {canManage && (
                      <td className="px-5 py-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Sửa ${o.tenToChuc}`}
                            onClick={() => setEditing(o)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Xóa ${o.tenToChuc}`}
                            disabled={deleting !== null}
                            onClick={() => deleteOrganization(o)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{deleting === o.id ? 'Đang xóa...' : 'Xóa'}</span>
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          totalItems={rows.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Add Modal */}
      {adding && (
        <ModalShell
          title={isBranch ? 'Thêm Chi Nhánh Mới' : 'Thêm Cơ Sở Mới'}
          subtitle="Nhập thông tin đơn vị tổ chức để quản lý kiểm kê phát thải phân cấp"
          icon={isBranch ? <GitBranch className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
          onClose={() => setAdding(false)}
        >
          {isBranch ? (
            <BranchForm
              facilities={facilities}
              onSaved={onSaved}
              onCancel={() => setAdding(false)}
            />
          ) : (
            <FacilityForm onSaved={onSaved} onCancel={() => setAdding(false)} />
          )}
        </ModalShell>
      )}

      {/* Edit Modal */}
      {editing && (
        <ModalShell
          title={isBranch ? 'Cập Nhật Thông Tin Chi Nhánh' : 'Cập Nhật Thông Tin Cơ Sở'}
          subtitle={`Mã đơn vị: ${editing.maToChuc}`}
          icon={<Pencil className="w-4 h-4" />}
          onClose={() => setEditing(null)}
        >
          <OrganizationEditForm
            key={editing.id}
            organization={editing}
            facilities={facilities}
            onSaved={() => {
              setEditing(null);
              toast.success('Đã cập nhật thông tin.');
              load();
            }}
            onCancel={() => setEditing(null)}
          />
        </ModalShell>
      )}
    </div>
  );
};
