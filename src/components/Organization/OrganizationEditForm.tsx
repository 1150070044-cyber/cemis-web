import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { apiClient } from '../../api/client';
import { ToChuc } from '../../types';

export const OrganizationEditForm: React.FC<{
  organization: ToChuc;
  facilities: ToChuc[];
  onSaved: () => void;
  onCancel: () => void;
}> = ({ organization, facilities, onSaved, onCancel }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isBranch = Boolean(organization.idToChucCha);
  const inputClass = 'cemis-input px-3 py-2.5 text-xs font-medium';
  const labelClass = 'block text-xs font-semibold text-[#1E293B] space-y-1.5';

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const tenToChuc = String(data.get('name') || '').trim();
    if (!tenToChuc) {
      setError('Vui lòng nhập tên hợp lệ.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiClient.put(`/ToChuc/${organization.id}`, {
        tenToChuc,
        loaiToChuc: isBranch ? organization.loaiToChuc : String(data.get('type')),
        idToChucCha: isBranch ? Number(data.get('parent')) : null,
        diaChi: String(data.get('address') || '').trim(),
        dienTichSanM2: data.get('area') ? Number(data.get('area')) : null,
        soNhanVien: data.get('staff') ? Number(data.get('staff')) : null,
        trangThai: String(data.get('status')),
      });
      onSaved();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể cập nhật.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className={labelClass}>
          <span>Mã đơn vị</span>
          <input value={organization.maToChuc} readOnly className={`${inputClass} font-mono bg-slate-100 text-slate-500`} />
        </label>
        <label className={labelClass}>
          <span>{isBranch ? 'Tên chi nhánh' : 'Tên cơ sở'} (*)</span>
          <input
            name="name"
            defaultValue={organization.tenToChuc}
            required
            maxLength={255}
            className={inputClass}
          />
        </label>
      </div>

      {isBranch ? (
        <label className={labelClass}>
          <span>Cơ sở trực thuộc (*)</span>
          <select
            name="parent"
            defaultValue={organization.idToChucCha}
            required
            className={inputClass}
          >
            {!facilities.some((f) => f.id === organization.idToChucCha) && (
              <option value={organization.idToChucCha}>{organization.tenToChucCha}</option>
            )}
            {facilities
              .filter((f) => f.id !== organization.id)
              .map((f) => (
                <option key={f.id} value={f.id}>
                  {f.tenToChuc}
                </option>
              ))}
          </select>
        </label>
      ) : (
        <label className={labelClass}>
          <span>Loại cơ sở</span>
          <select name="type" defaultValue={organization.loaiToChuc} className={inputClass}>
            <option value="nha_may">Nhà máy</option>
            <option value="tong_cong_ty">Tổng công ty</option>
            <option value="van_phong">Văn phòng</option>
          </select>
        </label>
      )}

      <label className={labelClass}>
        <span>Địa chỉ</span>
        <input name="address" defaultValue={organization.diaChi || ''} className={inputClass} />
      </label>

      <div className="grid grid-cols-2 gap-3.5">
        <label className={labelClass}>
          <span>Diện tích sàn (m²)</span>
          <input
            name="area"
            type="number"
            min="0"
            step="any"
            defaultValue={organization.dienTichSanM2 ?? ''}
            className={`${inputClass} tabular-nums`}
          />
        </label>
        <label className={labelClass}>
          <span>Số nhân viên</span>
          <input
            name="staff"
            type="number"
            min="0"
            step="1"
            defaultValue={organization.soNhanVien ?? ''}
            className={`${inputClass} tabular-nums`}
          />
        </label>
      </div>

      <label className={labelClass}>
        <span>Trạng thái</span>
        <select
          name="status"
          defaultValue={organization.trangThai || 'hoat_dong'}
          className={inputClass}
        >
          <option value="hoat_dong">Hoạt động</option>
          <option value="ngung_hoat_dong">Ngừng hoạt động</option>
        </select>
      </label>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          Hủy
        </button>
        <button
          disabled={busy}
          className="rounded-xl bg-[#059669] hover:bg-[#047857] px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer disabled:opacity-50"
        >
          {busy ? 'Đang lưu...' : 'Lưu thay đổi'}
        </button>
      </div>
    </form>
  );
};
