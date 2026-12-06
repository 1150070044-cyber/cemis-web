import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  UserPlus,
  Building,
  CheckCircle2,
  Lock,
  Unlock,
  Edit3,
  RefreshCw,
  Mail,
  Phone,
  Search,
  Shield,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { toast } from '../Common/Toast';
import { ToChuc } from '../../types';
import {
  EmptyState,
  ErrorBanner,
  ModalShell,
  PageHeader,
  PaginationBar,
} from '../Common/UI';

interface UserItem {
  id: number;
  tenDangNhap: string;
  hoTen: string;
  email: string;
  soDienThoai?: string;
  idVaiTro: number;
  maVaiTro: string;
  tenVaiTro: string;
  idToChuc?: number;
  tenToChuc?: string;
  trangThai: string;
  duongDanChuKyAnh?: string;
}

interface RoleItem {
  id: number;
  maVaiTro: string;
  tenVaiTro: string;
  moTa?: string;
}

export const UserManagementView: React.FC = () => {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [facilities, setFacilities] = useState<ToChuc[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createForm, setCreateForm] = useState({
    tenDangNhap: '',
    matKhau: '123456',
    hoTen: '',
    email: '',
    soDienThoai: '',
    idVaiTro: 3,
    idToChuc: 2 as number | null,
  });

  const [editForm, setEditForm] = useState({
    tenDangNhap: '',
    hoTen: '',
    email: '',
    soDienThoai: '',
    idVaiTro: 3,
    idToChuc: 2 as number | null,
    matKhauMoi: '',
    duongDanChuKyAnh: '',
  });

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [resUsers, resRoles, resFacs] = await Promise.all([
        apiClient.get('/NguoiDung'),
        apiClient.get('/NguoiDung/vai-tro'),
        apiClient.get('/ToChuc/flat'),
      ]);

      if (resUsers.data?.data) setUsers(resUsers.data.data);
      if (resRoles.data?.data) {
        setRoles(resRoles.data.data);
        if (resRoles.data.data.length > 0) {
          setCreateForm((prev) => ({ ...prev, idVaiTro: resRoles.data.data[0].id }));
        }
      }
      if (resFacs.data?.data) {
        setFacilities(resFacs.data.data);
        if (resFacs.data.data.length > 0) {
          setCreateForm((prev) => ({ ...prev, idToChuc: resFacs.data.data[0].id }));
        }
      }
    } catch (err: any) {
      console.error('Error fetching users:', err);
      setError(
        err.response?.data?.message || 'Không thể tải danh sách tài khoản từ máy chủ.'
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
  }, [searchTerm, filterRole, filterStatus]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        tenDangNhap: createForm.tenDangNhap.trim(),
        matKhau: createForm.matKhau,
        hoTen: createForm.hoTen.trim(),
        email: createForm.email.trim(),
        soDienThoai: createForm.soDienThoai.trim(),
        idVaiTro: Number(createForm.idVaiTro),
        idToChuc: createForm.idToChuc ? Number(createForm.idToChuc) : null,
      };

      await apiClient.post('/NguoiDung', payload);
      toast.success('Tạo tài khoản người dùng thành công!');
      setIsCreateOpen(false);
      setCreateForm({
        tenDangNhap: '',
        matKhau: '123456',
        hoTen: '',
        email: '',
        soDienThoai: '',
        idVaiTro: roles[0]?.id || 3,
        idToChuc: facilities[0]?.id || 2,
      });
      await fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi khi tạo tài khoản.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (u: UserItem) => {
    setEditingUser(u);
    setEditForm({
      tenDangNhap: u.tenDangNhap,
      hoTen: u.hoTen,
      email: u.email,
      soDienThoai: u.soDienThoai || '',
      idVaiTro: u.idVaiTro,
      idToChuc: u.idToChuc || null,
      matKhauMoi: '',
      duongDanChuKyAnh: u.duongDanChuKyAnh || '',
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editForm.tenDangNhap.trim()) {
      toast.error('Vui lòng nhập tên đăng nhập.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        tenDangNhap: editForm.tenDangNhap.trim(),
        hoTen: editForm.hoTen.trim(),
        email: editForm.email.trim(),
        soDienThoai: editForm.soDienThoai.trim(),
        idVaiTro: Number(editForm.idVaiTro),
        idToChuc: editForm.idToChuc ? Number(editForm.idToChuc) : null,
        trangThai: editingUser.trangThai,
        matKhauMoi: editForm.matKhauMoi.trim() || null,
        duongDanChuKyAnh: editForm.duongDanChuKyAnh.trim() || null,
      };

      await apiClient.put(`/NguoiDung/${editingUser.id}`, payload);
      toast.success('Cập nhật tài khoản thành công!');
      setIsEditOpen(false);
      await fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi khi cập nhật tài khoản.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLock = async (u: UserItem) => {
    const nextAction = u.trangThai === 'khoa' ? 'mở khóa' : 'khóa';
    if (!window.confirm(`Bạn có chắc muốn ${nextAction} tài khoản "${u.tenDangNhap}"?`)) return;

    try {
      await apiClient.patch(`/NguoiDung/${u.id}/khoa`);
      setUsers((prev) =>
        prev.map((item) =>
          item.id === u.id
            ? { ...item, trangThai: item.trangThai === 'khoa' ? 'hoat_dong' : 'khoa' }
            : item
        )
      );
      toast.success(`Đã ${nextAction} tài khoản thành công!`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi khi thay đổi trạng thái.');
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      const matchSearch =
        !q ||
        u.hoTen.toLowerCase().includes(q) ||
        u.tenDangNhap.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.tenToChuc && u.tenToChuc.toLowerCase().includes(q));
      const matchRole = filterRole === 'all' || u.maVaiTro === filterRole;
      const matchStatus = filterStatus === 'all' || u.trangThai === filterStatus;
      return matchSearch && matchRole && matchStatus;
    });
  }, [users, searchTerm, filterRole, filterStatus]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  const stats = useMemo(() => {
    const active = users.filter((u) => u.trangThai === 'hoat_dong').length;
    const locked = users.filter((u) => u.trangThai === 'khoa').length;
    return { active, locked };
  }, [users]);

  const getRoleBadgeClass = (maVaiTro: string) => {
    if (maVaiTro === 'super_admin')
      return 'bg-[#0F172A] text-emerald-300 border border-slate-800';
    if (maVaiTro === 'quan_ly_co_so')
      return 'bg-teal-50 text-[#0D9488] border border-teal-200/80';
    if (maVaiTro === 'nhan_vien_nhap_lieu')
      return 'bg-emerald-50 text-[#059669] border border-emerald-200/80';
    return 'bg-amber-50 text-amber-700 border border-amber-200/80';
  };

  return (
    <div className="p-5 sm:p-6 lg:p-7 space-y-6">
      <PageHeader
        icon={<Users className="w-5 h-5" />}
        title="Quản Trị Người Dùng & Phân Quyền (RBAC)"
        subtitle="Quản lý tài khoản, gán vai trò quyền hạn và phân bổ nhân sự theo từng cơ sở trực thuộc"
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

            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Thêm Tài Khoản</span>
            </button>
          </>
        }
      />

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-slate-600">Tổng số tài khoản</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
            {users.length}
          </div>
        </div>
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-[#059669]">Đang hoạt động</div>
          <div className="text-2xl font-extrabold text-[#059669] mt-1 tabular-nums">
            {stats.active}
          </div>
        </div>
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-rose-600">Tài khoản bị khóa</div>
          <div className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">
            {stats.locked}
          </div>
        </div>
        <div className="cemis-card p-4">
          <div className="text-xs font-medium text-slate-600">Nhóm vai trò RBAC</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
            {roles.length}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="cemis-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm họ tên, tài khoản, email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="cemis-input pl-9 pr-3 py-2 text-xs font-medium"
            />
          </div>

          <select
            aria-label="Lọc theo vai trò"
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="cemis-input !w-auto px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="all">Tất cả vai trò</option>
            {roles.map((r) => (
              <option key={r.id} value={r.maVaiTro}>
                {r.tenVaiTro}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo trạng thái"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="cemis-input !w-auto px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="hoat_dong">Đang hoạt động</option>
            <option value="khoa">Đã khóa</option>
          </select>
        </div>

        <div className="text-xs text-slate-500 tabular-nums">
          Hiển thị <strong className="text-[#0F172A]">{filteredUsers.length}</strong> tài khoản
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {/* Users Table */}
      <div className="cemis-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-xs whitespace-nowrap">
              <tr>
                <th className="px-5 py-3.5">Họ Tên / Tài Khoản</th>
                <th className="px-4 py-3.5">Vai Trò Hệ Thống</th>
                <th className="px-4 py-3.5">Cơ Sở Trực Thuộc</th>
                <th className="px-4 py-3.5">Liên Hệ</th>
                <th className="px-4 py-3.5 text-center">Trạng Thái</th>
                <th className="px-5 py-3.5 text-center">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[#059669]" />
                    <div className="font-semibold text-[#0F172A]">
                      Đang tải danh sách người dùng...
                    </div>
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-0">
                    <EmptyState
                      icon={<Users className="w-6 h-6" />}
                      title="Không tìm thấy tài khoản phù hợp"
                      description="Thử thay đổi bộ lọc tìm kiếm hoặc thêm tài khoản người dùng mới."
                    />
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const initials = u.hoTen
                    .split(' ')
                    .filter(Boolean)
                    .slice(-2)
                    .map((w) => w.charAt(0).toUpperCase())
                    .join('');

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/90 transition-colors">
                      <td className="px-5 py-4 min-w-[200px]">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-[#0F172A] font-bold text-xs flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-[#0F172A] truncate">{u.hoTen}</div>
                            <span className="font-mono text-xs text-slate-500">
                              @{u.tenDangNhap}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${getRoleBadgeClass(
                            u.maVaiTro
                          )}`}
                        >
                          <Shield className="w-3.5 h-3.5" />
                          {u.tenVaiTro}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-slate-700 font-medium min-w-[180px]">
                        <div className="flex items-center gap-1.5">
                          <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{u.tenToChuc || 'Toàn tập đoàn (Tất cả cơ sở)'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-slate-600 space-y-1 text-xs whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{u.email}</span>
                        </div>
                        {u.soDienThoai && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{u.soDienThoai}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-center whitespace-nowrap">
                        {u.trangThai === 'hoat_dong' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#059669] border border-emerald-200/80">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Hoạt động
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
                            <Lock className="w-3.5 h-3.5" /> Đã khóa
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="p-2 text-slate-600 hover:text-[#059669] bg-white hover:bg-emerald-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                            title="Chỉnh sửa thông tin"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleLock(u)}
                            className={`p-2 border rounded-lg transition-colors cursor-pointer ${
                              u.trangThai === 'khoa'
                                ? 'text-[#059669] border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100'
                                : 'text-amber-700 border-amber-200 bg-amber-50/70 hover:bg-amber-100'
                            }`}
                            title={u.trangThai === 'khoa' ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                          >
                            {u.trangThai === 'khoa' ? (
                              <Unlock className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          totalItems={filteredUsers.length}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Modal Thêm Tài Khoản Mới */}
      {isCreateOpen && (
        <ModalShell
          title="Tạo Tài Khoản Người Dùng Mới"
          subtitle="Cấp quyền truy cập theo vai trò RBAC và cơ sở trực thuộc"
          icon={<UserPlus className="w-4 h-4" />}
          onClose={() => setIsCreateOpen(false)}
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Tên đăng nhập (*):
                </label>
                <input
                  type="text"
                  placeholder="VD: quanly_dn"
                  value={createForm.tenDangNhap}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, tenDangNhap: e.target.value })
                  }
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Mật khẩu ban đầu (*):
                </label>
                <input
                  type="password"
                  value={createForm.matKhau}
                  onChange={(e) => setCreateForm({ ...createForm, matKhau: e.target.value })}
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1.5">Họ và tên (*):</label>
              <input
                type="text"
                placeholder="VD: Hoàng Văn Quản Lý"
                value={createForm.hoTen}
                onChange={(e) => setCreateForm({ ...createForm, hoTen: e.target.value })}
                className="cemis-input px-3 py-2.5 text-xs font-medium"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">Email (*):</label>
                <input
                  type="email"
                  placeholder="VD: quanly.dn@greentech.vn"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Số điện thoại:
                </label>
                <input
                  type="text"
                  placeholder="VD: 0912345678"
                  value={createForm.soDienThoai}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, soDienThoai: e.target.value })
                  }
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Vai trò quyền hạn (*):
                </label>
                <select
                  value={createForm.idVaiTro}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, idVaiTro: Number(e.target.value) })
                  }
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.tenVaiTro}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Cơ sở phân công:
                </label>
                <select
                  value={createForm.idToChuc || ''}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      idToChuc: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                >
                  <option value="">Toàn tập đoàn (Tất cả)</option>
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.tenToChuc}
                    </option>
                  ))}
                </select>
              </div>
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
                disabled={isSubmitting}
                className="px-5 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl font-semibold shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Đang tạo...' : 'Lưu Tài Khoản'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Modal Chỉnh Sửa */}
      {isEditOpen && editingUser && (
        <ModalShell
          title={`Hiệu Chỉnh Tài Khoản: @${editingUser.tenDangNhap}`}
          subtitle="Cập nhật thông tin hồ sơ, vai trò, cơ sở phân công và ảnh chữ ký PDF"
          icon={<Edit3 className="w-4 h-4" />}
          onClose={() => setIsEditOpen(false)}
        >
          <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
            <div>
              <label htmlFor="edit-username" className="block font-semibold text-[#1E293B] mb-1.5">
                Tên đăng nhập (*):
              </label>
              <input
                id="edit-username"
                type="text"
                value={editForm.tenDangNhap}
                onChange={(e) => setEditForm({ ...editForm, tenDangNhap: e.target.value })}
                maxLength={100}
                autoComplete="off"
                className="cemis-input px-3 py-2.5 text-xs font-medium font-mono"
                required
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Dùng tên mới để đăng nhập sau khi lưu. Tên đăng nhập được chuẩn hóa thành chữ thường.
              </p>
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1.5">Họ và tên (*):</label>
              <input
                type="text"
                value={editForm.hoTen}
                onChange={(e) => setEditForm({ ...editForm, hoTen: e.target.value })}
                className="cemis-input px-3 py-2.5 text-xs font-medium"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">Email (*):</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Số điện thoại:
                </label>
                <input
                  type="text"
                  value={editForm.soDienThoai}
                  onChange={(e) => setEditForm({ ...editForm, soDienThoai: e.target.value })}
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Vai trò quyền hạn (*):
                </label>
                <select
                  value={editForm.idVaiTro}
                  onChange={(e) => setEditForm({ ...editForm, idVaiTro: Number(e.target.value) })}
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.tenVaiTro}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#1E293B] mb-1.5">
                  Cơ sở phân công:
                </label>
                <select
                  value={editForm.idToChuc || ''}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      idToChuc: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="cemis-input px-3 py-2.5 text-xs font-medium"
                >
                  <option value="">Toàn tập đoàn (Tất cả)</option>
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.tenToChuc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1.5">
                Đặt lại mật khẩu mới (bỏ trống nếu không đổi):
              </label>
              <input
                type="password"
                placeholder="Nhập mật khẩu mới nếu muốn đổi"
                value={editForm.matKhauMoi}
                onChange={(e) => setEditForm({ ...editForm, matKhauMoi: e.target.value })}
                className="cemis-input px-3 py-2.5 text-xs font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#1E293B] mb-1.5">
                Đường dẫn ảnh chữ ký tay (URL hoặc tệp cục bộ):
              </label>
              <input
                type="text"
                placeholder="VD: https://domain/sign.png hoặc /uploads/signatures/sign.png"
                value={editForm.duongDanChuKyAnh}
                onChange={(e) =>
                  setEditForm({ ...editForm, duongDanChuKyAnh: e.target.value })
                }
                className="cemis-input px-3 py-2.5 text-xs font-mono"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Định dạng ảnh PNG nền trong suốt để nhúng vào báo cáo kiểm kê KNK khi xuất bản PDF.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-xl font-semibold shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Đang lưu...' : 'Lưu Thay Đổi'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
};
