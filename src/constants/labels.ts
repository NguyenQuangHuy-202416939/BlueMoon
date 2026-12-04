import type { TrangThaiTaiKhoan, VaiTro } from '../types/account';

export const VAI_TRO_LABELS: Record<VaiTro, string> = {
  ADMIN: 'Quản trị viên (Admin)',
  TRUONG_BQT: 'Trưởng Ban Quản trị',
  KE_TOAN: 'Kế toán',
  QUAN_LY_DAN_CU: 'Quản lý dân cư',
};

export const VAI_TRO_BADGES: Record<VaiTro, string> = {
  ADMIN: 'bg-purple-100 text-purple-800 border-purple-200',
  TRUONG_BQT: 'bg-blue-100 text-blue-800 border-blue-200',
  KE_TOAN: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  QUAN_LY_DAN_CU: 'bg-amber-100 text-amber-800 border-amber-200',
};

export const TRANG_THAI_LABELS: Record<TrangThaiTaiKhoan, string> = {
  HOAT_DONG: 'Hoạt động',
  BI_KHOA: 'Bị khóa',
};

export const TRANG_THAI_BADGES: Record<TrangThaiTaiKhoan, string> = {
  HOAT_DONG: 'bg-green-100 text-green-800 border-green-200',
  BI_KHOA: 'bg-red-100 text-red-800 border-red-200',
};
