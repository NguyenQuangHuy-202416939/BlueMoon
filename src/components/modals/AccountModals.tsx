import { useState, type FormEvent } from 'react';
import { adminAccountService } from '../../services';
import type {
  AccountCreatedResponse,
  AccountResponse,
  CreateAccountRequest,
  VaiTro,
} from '../../types/account';
import {
  TRANG_THAI_BADGES,
  TRANG_THAI_LABELS,
  VAI_TRO_BADGES,
  VAI_TRO_LABELS,
  getAvatarToneClass,
} from '../../constants/labels';
import { getErrorMessage } from '../../utils/error';
import { useToast } from '../ui/ToastProvider';

const ALL_ROLES: VaiTro[] = ['ADMIN', 'TRUONG_BQT', 'KE_TOAN', 'QUAN_LY_DAN_CU'];

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'BM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function CreateAccountModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (res: AccountCreatedResponse) => void;
}) {
  const toast = useToast();
  const [tenDangNhap, setTenDangNhap] = useState('');
  const [hoTen, setHoTen] = useState('');
  const [email, setEmail] = useState('');
  const [soDienThoai, setSoDienThoai] = useState('');
  const [vaiTro, setVaiTro] = useState<VaiTro>('KE_TOAN');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const payload: CreateAccountRequest = {
      tenDangNhap: tenDangNhap.trim(),
      hoTen: hoTen.trim(),
      vaiTro,
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(soDienThoai.trim() ? { soDienThoai: soDienThoai.trim() } : {}),
    };

    setSubmitting(true);
    try {
      const res = await adminAccountService.create(payload);
      toast.success(`Đã tạo tài khoản ${res.account.hoTen} (${res.account.maTV})`);
      onCreated(res);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-lg rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4]">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">Tạo tài khoản BQT mới</h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Hệ thống sẽ tự sinh mã BQT và mật khẩu tạm thời 12 ký tự
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="h-8 w-8 rounded-lg text-[#57534E] hover:bg-[#E6DFD3] hover:text-[#092E2F] flex items-center justify-center cursor-pointer transition-all duration-200 ease-out active:scale-[0.97]"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-3.5 py-2.5 text-sm text-[#BE314F]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Tên đăng nhập *
              </label>
              <input
                type="text"
                required
                value={tenDangNhap}
                onChange={(e) => setTenDangNhap(e.target.value)}
                placeholder="ketoan01"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Vai trò *
              </label>
              <select
                value={vaiTro}
                onChange={(e) => setVaiTro(e.target.value as VaiTro)}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {VAI_TRO_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
              Họ và tên *
            </label>
            <input
              type="text"
              required
              value={hoTen}
              onChange={(e) => setHoTen(e.target.value)}
              placeholder="Nguyễn Văn B"
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@bluemoon.vn"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Số điện thoại
              </label>
              <input
                type="text"
                value={soDienThoai}
                onChange={(e) => setSoDienThoai(e.target.value)}
                placeholder="0912345678"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F2EDE4] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#0B3B3C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#124E4F] disabled:opacity-60 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
            >
              {submitting ? 'Đang tạo...' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TempPasswordModal({
  title,
  username,
  password,
  onClose,
}: {
  title: string;
  username?: string;
  password: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      toast.info('Đã sao chép mật khẩu tạm thời');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Không thể sao chép tự động, vui lòng bôi đen để sao chép');
    }
  }

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-md rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-full bg-[#FDF4E3] border border-[#F2D69E] text-[#8F6820] flex items-center justify-center shrink-0">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-bold text-[#1C1917]">{title}</h3>
            <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
              Hãy gửi mật khẩu tạm thời này cho thành viên. Tài khoản sẽ được yêu cầu đổi mật khẩu
              mới ngay sau khi đăng nhập.
            </p>
          </div>
        </div>

        {username && (
          <div className="text-sm text-[#44403C]">
            Tên đăng nhập:{' '}
            <span className="font-mono font-semibold text-[#0B3B3C]">@{username}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F2EDE4] border border-[#D8CFC0] px-4 py-3">
          <code className="font-mono text-base font-bold text-[#092E2F] select-all tracking-wide">
            {password}
          </code>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="rounded-lg bg-white border border-[#D8CFC0] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#FCFBF8] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
          >
            {copied ? 'Đã sao chép' : 'Sao chép'}
          </button>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0B3B3C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#124E4F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
          >
            Hoàn tất
          </button>
        </div>
      </div>
    </div>
  );
}

export function AccountDetailModal({
  account,
  onClose,
}: {
  account: AccountResponse;
  onClose: () => void;
}) {
  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-md rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4]">
          <div className="flex items-center gap-3">
            <div
              className={`h-9 w-9 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${getAvatarToneClass(
                account.maTV,
              )}`}
            >
              {getInitials(account.hoTen)}
            </div>
            <div>
              <h3 className="text-base font-bold text-[#092E2F] leading-tight">
                {account.hoTen}
              </h3>
              <span className="font-mono text-xs font-semibold text-[#57534E]">
                {account.maTV}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="h-8 w-8 rounded-lg text-[#57534E] hover:bg-[#E6DFD3] hover:text-[#092E2F] flex items-center justify-center cursor-pointer transition-all duration-200 ease-out active:scale-[0.97]"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-4">
          <dl className="divide-y divide-[#E5E0D8] text-sm">
            <DetailRow label="Tên đăng nhập" value={`@${account.tenDangNhap}`} mono />
            <DetailRow label="Email" value={account.email || 'Chưa cập nhật'} />
            <DetailRow label="Số điện thoại" value={account.soDienThoai || 'Chưa cập nhật'} mono />
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#78716C]">Vai trò</dt>
              <dd>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    VAI_TRO_BADGES[account.vaiTro]
                  }`}
                >
                  {VAI_TRO_LABELS[account.vaiTro]}
                </span>
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#78716C]">Trạng thái</dt>
              <dd>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    TRANG_THAI_BADGES[account.trangThai]
                  }`}
                >
                  {TRANG_THAI_LABELS[account.trangThai]}
                </span>
              </dd>
            </div>
            <DetailRow
              label="Yêu cầu đổi mật khẩu"
              value={account.batBuocDoiMatKhau ? 'Có (đang dùng mật khẩu tạm)' : 'Không'}
            />
            <DetailRow label="Ngày tạo" value={formatDateTime(account.ngayTao)} mono />
          </dl>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#0B3B3C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#124E4F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="py-3 flex items-center justify-between gap-4">
      <dt className="text-[#78716C] shrink-0">{label}</dt>
      <dd className={`font-medium text-[#1C1917] text-right truncate ${mono ? 'font-mono' : ''}`}>
        {value}
      </dd>
    </div>
  );
}
