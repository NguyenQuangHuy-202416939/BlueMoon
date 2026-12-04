import type { TrangThaiTaiKhoan, VaiTro } from '../types/account';

export const VAI_TRO_LABELS: Record<VaiTro, string> = {
  ADMIN: 'Quản trị viên (Admin)',
  TRUONG_BQT: 'Trưởng Ban Quản trị',
  KE_TOAN: 'Kế toán',
  QUAN_LY_DAN_CU: 'Quản lý dân cư',
};

export const VAI_TRO_CHART_COLORS: Record<VaiTro, string> = {
  ADMIN: '#0F6B5B',
  TRUONG_BQT: '#C9A25B',
  KE_TOAN: '#1E3A6D',
  QUAN_LY_DAN_CU: '#E06D2B',
};

export const VAI_TRO_BADGES: Record<VaiTro, string> = {
  ADMIN: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
  TRUONG_BQT: 'bg-[#FDF4E3] text-[#8F6820] border-[#F2D69E]',
  KE_TOAN: 'bg-[#EBF0F8] text-[#1E3A6D] border-[#C5D3EB]',
  QUAN_LY_DAN_CU: 'bg-[#FDEEE7] text-[#B8501A] border-[#F3CBB6]',
};

export const TRANG_THAI_LABELS: Record<TrangThaiTaiKhoan, string> = {
  HOAT_DONG: 'Hoạt động',
  BI_KHOA: 'Bị khóa',
};

export const TRANG_THAI_BADGES: Record<TrangThaiTaiKhoan, string> = {
  HOAT_DONG: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
  BI_KHOA: 'bg-[#FBECEF] text-[#BE314F] border-[#F1C4CC]',
};

const JEWEL_AVATAR_TONES = [
  'bg-[#0F6B5B] text-[#F3EFE6] border-[#0B5246]',
  'bg-[#B88A38] text-white border-[#9B722A]',
  'bg-[#1E3A6D] text-[#F3EFE6] border-[#152B52]',
  'bg-[#C85A22] text-white border-[#A34719]',
];

export function getAvatarToneClass(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return JEWEL_AVATAR_TONES[hash % JEWEL_AVATAR_TONES.length];
}
