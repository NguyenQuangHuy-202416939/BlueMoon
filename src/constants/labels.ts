import type { TrangThaiTaiKhoan, VaiTro } from '../types/account';
import type {
  LoaiKhaiBao,
  TrangThaiCanHo,
  TrangThaiKhaiBao,
} from '../types/resident';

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

export const TRANG_THAI_CAN_HO_LABELS: Record<TrangThaiCanHo, string> = {
  DANG_O: 'Đang ở',
  TRONG: 'Trống',
  CHO_THUE: 'Cho thuê',
  NGUNG_SU_DUNG: 'Ngừng sử dụng',
};

export const TRANG_THAI_CAN_HO_BADGES: Record<TrangThaiCanHo, string> = {
  DANG_O: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
  TRONG: 'bg-[#F2EDE4] text-[#57534E] border-[#D8CFC0]',
  CHO_THUE: 'bg-[#EBF0F8] text-[#1E3A6D] border-[#C5D3EB]',
  NGUNG_SU_DUNG: 'bg-[#FBECEF] text-[#BE314F] border-[#F1C4CC]',
};

export const LOAI_CAN_HO_OPTIONS = [
  'Căn hộ tiêu chuẩn',
  'Căn hộ cao cấp',
  'Penthouse',
  'Kiot thương mại',
  'Tầng đế',
] as const;

export const LOAI_BIEN_DONG_LABELS: Record<string, string> = {
  CHUYEN_DEN: 'Chuyển đến',
  CHUYEN_DI: 'Chuyển đi',
  DOI_CHU_HO: 'Đổi chủ hộ',
  NHAP_HO: 'Nhập hộ',
};

export const LOAI_BIEN_DONG_BADGES: Record<string, string> = {
  CHUYEN_DEN: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
  CHUYEN_DI: 'bg-[#FBECEF] text-[#BE314F] border-[#F1C4CC]',
  DOI_CHU_HO: 'bg-[#FDF4E3] text-[#8F6820] border-[#F2D69E]',
  NHAP_HO: 'bg-[#EBF0F8] text-[#1E3A6D] border-[#C5D3EB]',
};

export const LOAI_KHAI_BAO_LABELS: Record<LoaiKhaiBao, string> = {
  TAM_TRU: 'Tạm trú',
  TAM_VANG: 'Tạm vắng',
};

export const LOAI_KHAI_BAO_BADGES: Record<LoaiKhaiBao, string> = {
  TAM_TRU: 'bg-[#EBF0F8] text-[#1E3A6D] border-[#C5D3EB]',
  TAM_VANG: 'bg-[#FDEEE7] text-[#B8501A] border-[#F3CBB6]',
};

export const TRANG_THAI_KHAI_BAO_LABELS: Record<TrangThaiKhaiBao, string> = {
  HIEU_LUC: 'Hiệu lực',
  HET_HAN: 'Hết hạn',
  DA_HUY: 'Đã hủy',
};

export const TRANG_THAI_KHAI_BAO_BADGES: Record<TrangThaiKhaiBao, string> = {
  HIEU_LUC: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
  HET_HAN: 'bg-[#FDF4E3] text-[#8F6820] border-[#F2D69E]',
  DA_HUY: 'bg-[#FBECEF] text-[#BE314F] border-[#F1C4CC]',
};

export const CCCD_REGEX = /^(\d{12})?$/;
export const PHONE_REGEX = /^((0|\+84)[0-9]{9})?$/;
