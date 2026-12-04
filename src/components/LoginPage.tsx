import { useState, type FormEvent } from 'react';
import { authService } from '../services';
import type { LoginResponse } from '../types/account';
import { getErrorMessage } from '../utils/error';
import { useToast } from './ui/ToastProvider';

interface LoginPageProps {
  onLoginSuccess: (res: LoginResponse) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const toast = useToast();
  const [tenDangNhap, setTenDangNhap] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Left Brand Panel (Desktop) */}
      <div className="hidden lg:flex lg:w-[46%] bg-[#0F172A] text-white flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(37,99,235,0.28),_transparent_55%)] pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#2563EB] flex items-center justify-center font-bold text-base shadow-lg shadow-blue-900/40">
            BM
          </div>
          <div>
            <div className="font-bold text-lg tracking-tight">BlueMoon</div>
            <div className="text-xs text-slate-400">Apartment Management Platform</div>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs font-medium text-blue-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Hệ thống quản trị Ban Quản trị chung cư
          </div>
          <h1 className="text-3xl font-bold tracking-tight leading-snug">
            Điều hành tòa nhà tập trung, minh bạch và an toàn.
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Cổng quản lý nội bộ dành cho Ban Quản trị, Kế toán và Quản lý dân cư chung cư BlueMoon.
            Bảo mật xác thực JWT và phân quyền theo vai trò.
          </p>
        </div>

        <div className="relative z-10 text-xs text-slate-500">
          © {new Date().getFullYear()} BlueMoon Residence · Internal Admin Portal
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-[#2563EB] text-white flex items-center justify-center font-bold text-base">
              BM
            </div>
            <div>
              <div className="font-bold text-lg text-slate-900">BlueMoon</div>
              <div className="text-xs text-slate-500">Hệ thống quản lý chung cư</div>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200/90 shadow-sm p-8">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">Đăng nhập hệ thống</h2>
              <p className="text-sm text-slate-500 mt-1">
                Nhập thông tin tài khoản Ban Quản trị để tiếp tục.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="tenDangNhap"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Tên đăng nhập
                </label>
                <input
                  id="tenDangNhap"
                  type="text"
                  autoComplete="username"
                  value={tenDangNhap}
                  onChange={(e) => setTenDangNhap(e.target.value)}
                  placeholder="Ví dụ: admin_dung"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="matKhau"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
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
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-16 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 px-3 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showPassword ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
