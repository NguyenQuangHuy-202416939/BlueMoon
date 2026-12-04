import { useState, type FormEvent } from 'react';
import { authService } from '../services';
import type { LoginResponse } from '../types/account';
import { getErrorMessage } from '../utils/error';

interface LoginPageProps {
  onLoginSuccess: (res: LoginResponse) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [tenDangNhap, setTenDangNhap] = useState('');
  const [matKhau, setMatKhau] = useState('');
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
      onLoginSuccess(res);
    } catch (err) {
      setError(getErrorMessage(err, 'Sai tên đăng nhập hoặc mật khẩu'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden">
        <div className="bg-blue-700 px-8 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center font-bold text-lg">
              BM
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">BlueMoon Apartment</h1>
              <p className="text-xs text-blue-100">Hệ thống quản lý chung cư &amp; Ban Quản trị</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Đăng nhập hệ thống</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Sử dụng tài khoản thành viên Ban Quản trị để tiếp tục.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="tenDangNhap" className="block text-sm font-medium text-slate-700 mb-1.5">
              Tên đăng nhập
            </label>
            <input
              id="tenDangNhap"
              type="text"
              autoComplete="username"
              value={tenDangNhap}
              onChange={(e) => setTenDangNhap(e.target.value)}
              placeholder="Ví dụ: admin"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label htmlFor="matKhau" className="block text-sm font-medium text-slate-700 mb-1.5">
              Mật khẩu
            </label>
            <input
              id="matKhau"
              type="password"
              autoComplete="current-password"
              value={matKhau}
              onChange={(e) => setMatKhau(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  );
}
