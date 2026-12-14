import { useState, type FormEvent } from 'react';
import { authService } from '../services';
import type { LoginResponse } from '../types/account';
import { getErrorMessage } from '../utils/error';
import { BlueMoonLogo } from './ui/BlueMoonLogo';
import { useToast } from './ui/ToastProvider';

interface LoginPageProps {
  onLoginSuccess: (res: LoginResponse) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const toast = useToast();
  const [tenDangNhap, setTenDangNhap] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [bgError, setBgError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!tenDangNhap.trim() || !matKhau.trim()) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.login({
        tenDangNhap: tenDangNhap.trim(),
        matKhau,
      });
      toast.success(`Chào mừng ${res.hoTen} quay trở lại!`);
      onLoginSuccess(res);
    } catch (err) {
      const msg = getErrorMessage(err, 'Sai tên đăng nhập hoặc mật khẩu');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#092E2F] flex flex-col items-center justify-center p-4 sm:p-6">
      {/* Full-Screen High-Rise Apartment Background */}
      {!bgError && (
        <img
          src="/images/banner-overview.jpg"
          alt=""
          aria-hidden="true"
          onError={() => setBgError(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
      )}

      {/* Atmospheric Radial Emerald Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(9, 46, 47, 0.52) 0%, rgba(9, 46, 47, 0.78) 65%, rgba(6, 30, 31, 0.92) 100%)',
        }}
      />

      {/* Centered Login Card */}
      <div className="relative z-10 w-full max-w-[430px] space-y-5">
        <div className="animate-modal-in rounded-2xl bg-[#FCFBF8]/95 backdrop-blur-md border border-[#C9A25B]/40 shadow-[0_24px_60px_rgba(4,24,25,0.45)] p-7 sm:p-9">
          {/* Logo Header */}
          <div className="flex flex-col items-center text-center mb-6">
            <BlueMoonLogo size="lg" theme="light" />
            <div className="mt-4 mb-3 h-px w-20 bg-gradient-to-r from-transparent via-[#C9A25B]/70 to-transparent" />
            <h1 className="text-xl font-bold text-[#092E2F] tracking-tight">Đăng nhập hệ thống</h1>
            <p className="text-xs sm:text-sm text-[#57534E] mt-1">
              Cổng Ban Quản trị &amp; Cư dân chung cư BlueMoon
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-3.5 py-2.5 text-sm text-[#BE314F]"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="tenDangNhap"
                className="block text-xs font-semibold text-[#44403C] mb-1.5"
              >
                Tên đăng nhập
              </label>
              <input
                id="tenDangNhap"
                type="text"
                autoComplete="username"
                value={tenDangNhap}
                onChange={(e) => setTenDangNhap(e.target.value)}
                placeholder="Ví dụ: admin_dung hoặc cudan_501"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="matKhau"
                className="block text-xs font-semibold text-[#44403C] mb-1.5"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="matKhau"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={matKhau}
                  onChange={(e) => setMatKhau(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 pr-16 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 px-3.5 text-xs font-semibold text-[#57534E] hover:text-[#0B3B3C] cursor-pointer"
                >
                  {showPassword ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 rounded-xl bg-[#0B3B3C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#124E4F] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C] focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] cursor-pointer"
            >
              {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-[#F3EFE6]/75 tracking-wide">
          © {new Date().getFullYear()} BlueMoon Residence ·{' '}
          <span className="font-mono text-[#E8CF98]/90">JWT Secured Portal</span>
        </p>
      </div>
    </div>
  );
}
