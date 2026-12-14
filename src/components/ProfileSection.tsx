import { useState, type FormEvent } from 'react';
import { meService } from '../services';
import type { MeResponse } from '../types/account';
import { VAI_TRO_BADGES, VAI_TRO_LABELS, getAvatarToneClass } from '../constants/labels';
import { getErrorMessage } from '../utils/error';
import { useToast } from './ui/ToastProvider';

interface ProfileSectionProps {
  user: MeResponse;
  onPasswordChanged: () => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'BM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ProfileSection({ user, onPasswordChanged }: ProfileSectionProps) {
  const toast = useToast();
  const [matKhauCu, setMatKhauCu] = useState('');
  const [matKhauMoi, setMatKhauMoi] = useState('');
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [bannerImgError, setBannerImgError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const lengthValid = matKhauMoi.length >= 8 && matKhauMoi.length <= 72;
  const diffValid = matKhauMoi.length > 0 && matKhauMoi !== matKhauCu;
  const matchValid = xacNhanMatKhau.length > 0 && matKhauMoi === xacNhanMatKhau;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!lengthValid) {
      const msg = 'Mật khẩu mới phải từ 8 đến 72 ký tự';
      setError(msg);
      toast.error(msg);
      return;
    }
    if (matKhauMoi !== xacNhanMatKhau) {
      const msg = 'Xác nhận mật khẩu mới không khớp';
      setError(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    try {
      await meService.changePassword({ matKhauCu, matKhauMoi });
      setMatKhauCu('');
      setMatKhauMoi('');
      setXacNhanMatKhau('');
      setSuccess('Đổi mật khẩu thành công');
      toast.success('Đổi mật khẩu thành công');
      await onPasswordChanged();
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Profile Header Banner with Luxury Apartment Lobby Photo */}
      <section className="rounded-2xl bg-[#092E2F] border border-[#092E2F] p-6 sm:p-7 text-white relative overflow-hidden">
        {!bannerImgError && (
          <img
            src="/images/banner-profile.jpg"
            alt=""
            aria-hidden="true"
            onError={() => setBannerImgError(true)}
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-full lg:w-[68%] object-cover object-center"
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #092E2F 32%, rgba(9, 46, 47, 0.94) 44%, rgba(9, 46, 47, 0.32) 64%, rgba(9, 46, 47, 0.04) 100%)',
          }}
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className={`h-14 w-14 rounded-full border-2 flex items-center justify-center text-base font-bold shrink-0 ${getAvatarToneClass(
                user.maTV,
              )}`}
            >
              {getInitials(user.hoTen)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold tracking-tight truncate">{user.hoTen}</h2>
                <span className="rounded-full border border-[#C9A25B]/50 bg-[#C9A25B]/20 backdrop-blur-sm px-2.5 py-0.5 font-mono text-xs font-semibold text-[#F4DDA9]">
                  {user.maTV}
                </span>
              </div>
              <p className="font-mono text-xs text-white/80 mt-1">@{user.tenDangNhap}</p>
            </div>
          </div>

          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur-sm ${
              user.batBuocDoiMatKhau
                ? 'bg-[#FDF4E3] text-[#8F6820] border-[#F2D69E]'
                : 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]'
            }`}
          >
            {user.batBuocDoiMatKhau ? 'Đang chờ đổi mật khẩu' : 'Mật khẩu an toàn'}
          </span>
        </div>
      </section>

      {/* 2 Warm Ivory Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] overflow-hidden">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-6 py-4">
            <h3 className="text-base font-bold text-[#092E2F]">Thông tin tài khoản</h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              {user.vaiTro === 'CU_DAN'
                ? 'Thông tin định danh tài khoản Cổng Cư dân theo hộ gia đình'
                : 'Thông tin định danh thành viên Ban Quản trị'}
            </p>
          </div>
          <div className="p-6">
            <dl className="divide-y divide-[#E5E0D8] text-sm">
              <InfoRow
                label={user.vaiTro === 'CU_DAN' ? 'Mã tài khoản' : 'Mã thành viên'}
                value={user.maTV}
                mono
              />
              {user.vaiTro === 'CU_DAN' && user.soCanHo && (
                <InfoRow
                  label="Căn hộ & Hộ gia đình"
                  value={`Phòng ${user.soCanHo}${user.tenHo ? ` · ${user.tenHo}` : ''}${user.maHGD ? ` (${user.maHGD})` : ''}`}
                />
              )}
              <InfoRow label="Tên đăng nhập" value={`@${user.tenDangNhap}`} mono />
              <InfoRow label="Họ và tên" value={user.hoTen} />
              <InfoRow label="Email" value={user.email || 'Chưa cập nhật'} />
              <InfoRow
                label="Số điện thoại"
                value={user.soDienThoai || 'Chưa cập nhật'}
                mono={Boolean(user.soDienThoai)}
              />
              <div className="py-3.5 flex items-center justify-between gap-4">
                <dt className="text-[#78716C]">Vai trò</dt>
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
        </div>

        <div className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] overflow-hidden">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-6 py-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#092E2F]">Đổi mật khẩu</h3>
              <p className="text-xs text-[#57534E] mt-0.5">
                Mật khẩu mới từ 8 đến 72 ký tự và phải khác mật khẩu hiện tại
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              className="rounded-full border border-[#D8CFC0] bg-white px-3 py-1 text-xs font-semibold text-[#44403C] hover:bg-[#FAF9F6] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.97]"
            >
              {showPasswords ? 'Ẩn MK' : 'Hiện MK'}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-3.5 py-2.5 text-sm text-[#BE314F]">
                {error}
              </div>
            )}
            {success && (
              <div className="rounded-xl bg-[#E6F4EE] border border-[#B3DEC9] px-3.5 py-2.5 text-sm text-[#0B5A48]">
                {success}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Mật khẩu hiện tại
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={matKhauCu}
                onChange={(e) => setMatKhauCu(e.target.value)}
                placeholder="Nhập mật khẩu hiện tại"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Mật khẩu mới
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={matKhauMoi}
                onChange={(e) => setMatKhauMoi(e.target.value)}
                placeholder="Từ 8 đến 72 ký tự"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Xác nhận mật khẩu mới
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                value={xacNhanMatKhau}
                onChange={(e) => setXacNhanMatKhau(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>

            {/* Password Rule Checklist matching Backend rules */}
            <div className="rounded-xl bg-[#F2EDE4] border border-[#D8CFC0] px-4 py-3 space-y-1.5">
              <RuleItem ok={lengthValid} text="Độ dài từ 8 đến 72 ký tự" />
              <RuleItem ok={diffValid} text="Khác mật khẩu hiện tại" />
              <RuleItem ok={matchValid} text="Khớp với mật khẩu xác nhận" />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#0B3B3C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#124E4F] disabled:opacity-60 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
              >
                {submitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

function RuleItem({ ok, text }: { ok: boolean; text: string }) {
  return (
    <div className={`flex items-center gap-2 text-xs ${ok ? 'text-[#0B5A48] font-medium' : 'text-[#57534E]'}`}>
      <span
        className={`h-4 w-4 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
          ok ? 'bg-[#0B5A48] text-white' : 'bg-[#E6DFD3] text-[#78716C]'
        }`}
      >
        {ok ? '✓' : '•'}
      </span>
      <span>{text}</span>
    </div>
  );
}

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="py-3.5 flex items-center justify-between gap-4">
      <dt className="text-[#78716C]">{label}</dt>
      <dd className={`font-medium text-[#1C1917] text-right ${mono ? 'font-mono' : ''}`}>
        {value}
      </dd>
    </div>
  );
}
