import { useState, type FormEvent } from 'react';
import { meService } from '../services';
import type { MeResponse } from '../types/account';
import { VAI_TRO_BADGES, VAI_TRO_LABELS } from '../constants/labels';
import { getErrorMessage } from '../utils/error';

interface ProfileSectionProps {
  user: MeResponse;
  onPasswordChanged: () => Promise<void>;
}

export function ProfileSection({ user, onPasswordChanged }: ProfileSectionProps) {
  const [matKhauCu, setMatKhauCu] = useState('');
  const [matKhauMoi, setMatKhauMoi] = useState('');
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (matKhauMoi.length < 8 || matKhauMoi.length > 72) {
      setError('Mật khẩu mới phải từ 8 đến 72 ký tự');
      return;
    }
    if (matKhauMoi !== xacNhanMatKhau) {
      setError('Xác nhận mật khẩu mới không khớp');
      return;
    }

    setSubmitting(true);
    try {
      await meService.changePassword({ matKhauCu, matKhauMoi });
      setMatKhauCu('');
      setMatKhauMoi('');
      setXacNhanMatKhau('');
      setSuccess('Đổi mật khẩu thành công');
      await onPasswordChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900">Thông tin tài khoản</h2>
        <dl className="divide-y divide-slate-100 text-sm">
          <InfoRow label="Mã thành viên" value={user.maTV} />
          <InfoRow label="Tên đăng nhập" value={user.tenDangNhap} />
          <InfoRow label="Họ và tên" value={user.hoTen} />
          <InfoRow label="Email" value={user.email || 'Chưa cập nhật'} />
          <InfoRow label="Số điện thoại" value={user.soDienThoai || 'Chưa cập nhật'} />
          <div className="py-3 flex items-center justify-between gap-4">
            <dt className="text-slate-500">Vai trò</dt>
            <dd>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  VAI_TRO_BADGES[user.vaiTro]
                }`}
              >
                {VAI_TRO_LABELS[user.vaiTro]}
              </span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Đổi mật khẩu</h2>
        <p className="text-xs text-slate-500 mt-1">
          Mật khẩu mới từ 8 đến 72 ký tự và phải khác mật khẩu hiện tại.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-lg bg-green-50 border border-green-200 px-3.5 py-2.5 text-sm text-green-700">
              {success}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mật khẩu hiện tại
            </label>
            <input
              type="password"
              required
              value={matKhauCu}
              onChange={(e) => setMatKhauCu(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mật khẩu mới
            </label>
            <input
              type="password"
              required
              value={matKhauMoi}
              onChange={(e) => setMatKhauMoi(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Xác nhận mật khẩu mới
            </label>
            <input
              type="password"
              required
              value={xacNhanMatKhau}
              onChange={(e) => setXacNhanMatKhau(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </button>
        </form>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-3 flex items-center justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900 text-right">{value}</dd>
    </div>
  );
}
