import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { apiClient } from '../../api/client';
import { ToChuc } from '../../types';

type Props = { onSaved: () => void; onCancel: () => void };

const inputClass = 'cemis-input px-3 py-2.5 text-xs font-medium';
const labelClass = 'block text-xs font-semibold text-[#1E293B] space-y-1.5';

const Details: React.FC<{ label: string }> = ({ label }) => (
  <>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      <label className={labelClass}>
        <span>Mã {label} (*)</span>
        <input
          name="code"
          placeholder={label === 'cơ sở' ? 'VD: NM-TANBINH' : 'VD: CN-XUONGA'}
          className={`${inputClass} font-mono uppercase`}
          required
          maxLength={50}
        />
      </label>
      <label className={labelClass}>
        <span>Tên {label} (*)</span>
        <input
          name="name"
          placeholder={`Nhập tên ${label}...`}
          className={inputClass}
          required
          maxLength={255}
        />
      </label>
    </div>

    <label className={labelClass}>
      <span>Địa chỉ</span>
      <input name="address" placeholder="Nhập địa chỉ..." className={inputClass} />
    </label>

    <div className="grid grid-cols-2 gap-3.5">
      <label className={labelClass}>
        <span>Diện tích sàn (m²)</span>
        <input
          name="area"
          type="number"
          min="0"
          step="any"
          placeholder="0"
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
          placeholder="0"
          className={`${inputClass} tabular-nums`}
        />
      </label>
    </div>
  </>
);

const payload = (data: FormData) => {
  const maToChuc = String(data.get('code') || '').trim().toUpperCase();
  const tenToChuc = String(data.get('name') || '').trim();
  if (!maToChuc || !tenToChuc) throw new Error('Vui lòng nhập mã và tên hợp lệ.');
  return {
    maToChuc,
    tenToChuc,
    diaChi: String(data.get('address') || '').trim(),
    dienTichSanM2: data.get('area') ? Number(data.get('area')) : null,
    soNhanVien: data.get('staff') ? Number(data.get('staff')) : null,
  };
};

const Actions: React.FC<{ busy: boolean; onCancel: () => void; label: string }> = ({
  busy,
  onCancel,
  label,
}) => (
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
      {busy ? 'Đang lưu...' : label}
    </button>
  </div>
);

export const FacilityForm: React.FC<Props> = ({ onSaved, onCancel }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      await apiClient.post('/ToChuc', {
        ...payload(data),
        loaiToChuc: String(data.get('type')),
        idToChucCha: null,
      });
      onSaved();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Không thể thêm cơ sở.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Details label="cơ sở" />
      <label className={labelClass}>
        <span>Loại cơ sở</span>
        <select name="type" className={inputClass}>
          <option value="nha_may">Nhà máy</option>
          <option value="tong_cong_ty">Tổng công ty</option>
          <option value="van_phong">Văn phòng</option>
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
      <Actions busy={busy} onCancel={onCancel} label="Lưu cơ sở" />
    </form>
  );
};

export const BranchForm: React.FC<Props & { facilities: ToChuc[] }> = ({
  facilities,
  onSaved,
  onCancel,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      const parentId = Number(data.get('parent'));
      if (!facilities.some((f) => f.id === parentId)) {
        throw new Error('Vui lòng chọn cơ sở trực thuộc.');
      }
      await apiClient.post('/ToChuc', {
        ...payload(data),
        loaiToChuc: 'chi_nhanh',
        idToChucCha: parentId,
      });
      onSaved();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Không thể thêm chi nhánh.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className={labelClass}>
        <span>Cơ sở trực thuộc (*)</span>
        <select name="parent" defaultValue="" className={inputClass} required>
          <option value="" disabled>
            Chọn cơ sở trực thuộc
          </option>
          {facilities.map((f) => (
            <option key={f.id} value={f.id}>
              {f.tenToChuc}
            </option>
          ))}
        </select>
      </label>
      {facilities.length === 0 && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
          Hãy thêm cơ sở trước khi tạo chi nhánh.
        </p>
      )}
      <Details label="chi nhánh" />
      {error && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <Actions busy={busy || facilities.length === 0} onCancel={onCancel} label="Lưu chi nhánh" />
    </form>
  );
};
