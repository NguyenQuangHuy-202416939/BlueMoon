import type { TrangThaiTaiKhoan, VaiTro } from '../types/account';
import type {
  LoaiKhaiBao,
  TrangThaiCanHo,
  TrangThaiKhaiBao,
} from '../types/resident';
import type {
  HinhThucThanhToan,
  LoaiThu,
  TrangThaiDotThu,
  TrangThaiKhoanThu,
  TrangThaiThongBao,
} from '../types/fee';
import type { NhomKhoanThu } from '../types/statistics';

export const VAI_TRO_LABELS: Record<VaiTro, string> = {
  ADMIN: 'Quản trị viên (Admin)',
  TRUONG_BQT: 'Trưởng Ban Quản trị',
  KE_TOAN: 'Kế toán',
  QUAN_LY_DAN_CU: 'Quản lý dân cư',
  CU_DAN: 'Cư dân (Chủ hộ)',
};

export const VAI_TRO_CHART_COLORS: Record<VaiTro, string> = {
  ADMIN: '#0F6B5B',
  TRUONG_BQT: '#C9A25B',
  KE_TOAN: '#1E3A6D',
  QUAN_LY_DAN_CU: '#E06D2B',
  CU_DAN: '#0891B2',
};

export const VAI_TRO_BADGES: Record<VaiTro, string> = {
  ADMIN: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
  TRUONG_BQT: 'bg-[#FDF4E3] text-[#8F6820] border-[#F2D69E]',
  KE_TOAN: 'bg-[#EBF0F8] text-[#1E3A6D] border-[#C5D3EB]',
  QUAN_LY_DAN_CU: 'bg-[#FDEEE7] text-[#B8501A] border-[#F3CBB6]',
  CU_DAN: 'bg-[#E6F4F6] text-[#0E7490] border-[#B6E0E8]',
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

export const LOAI_THU_LABELS: Record<LoaiThu, string> = {
  BAT_BUOC: 'Bắt buộc',
  TU_NGUYEN: 'Tự nguyện',
};

export const LOAI_THU_BADGES: Record<LoaiThu, string> = {
  BAT_BUOC: 'bg-[#EBF0F8] text-[#1E3A6D] border-[#C5D3EB]',
  TU_NGUYEN: 'bg-[#FDF4E3] text-[#8F6820] border-[#F2D69E]',
};

export const CACH_TINH_LABELS: Record<string, string> = {
  THEO_DIEN_TICH: 'Theo diện tích (m²)',
  THEO_PHUONG_TIEN: 'Theo phương tiện',
  THU_HO: 'Thu hộ (theo thông báo)',
  CHI_SO_DONG_HO: 'Theo chỉ số đồng hồ',
  THEO_CHI_SO: 'Theo chỉ số',
  TU_NGUYEN: 'Đóng góp tự nguyện',
  CO_DINH: 'Cố định',
};

export const CHU_KY_THU_LABELS: Record<string, string> = {
  HANG_THANG: 'Hàng tháng',
  THEO_DOT: 'Theo đợt',
};

export const TRANG_THAI_KHOAN_THU_LABELS: Record<TrangThaiKhoanThu, string> = {
  HOAT_DONG: 'Đang áp dụng',
  NGUNG: 'Ngừng áp dụng',
};

export const TRANG_THAI_KHOAN_THU_BADGES: Record<TrangThaiKhoanThu, string> = {
  HOAT_DONG: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
  NGUNG: 'bg-[#F2EDE4] text-[#78716C] border-[#D8CFC0]',
};

export const TRANG_THAI_DOT_THU_LABELS: Record<TrangThaiDotThu, string> = {
  CHUA_MO: 'Chưa mở',
  DANG_MO: 'Đang mở',
  DA_KHOA: 'Đã khóa',
};

export const TRANG_THAI_DOT_THU_BADGES: Record<TrangThaiDotThu, string> = {
  CHUA_MO: 'bg-[#FDF4E3] text-[#8F6820] border-[#F2D69E]',
  DANG_MO: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
  DA_KHOA: 'bg-[#F2EDE4] text-[#57534E] border-[#D8CFC0]',
};

export const TRANG_THAI_THONG_BAO_LABELS: Record<TrangThaiThongBao, string> = {
  CHUA_THANH_TOAN: 'Chưa thanh toán',
  CON_THIEU: 'Còn thiếu',
  DA_THANH_TOAN: 'Đã thanh toán',
};

export const TRANG_THAI_THONG_BAO_BADGES: Record<TrangThaiThongBao, string> = {
  CHUA_THANH_TOAN: 'bg-[#FBECEF] text-[#BE314F] border-[#F1C4CC]',
  CON_THIEU: 'bg-[#FDF4E3] text-[#8F6820] border-[#F2D69E]',
  DA_THANH_TOAN: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
};

export const HINH_THUC_TT_LABELS: Record<HinhThucThanhToan, string> = {
  TIEN_MAT: 'Tiền mặt',
  CHUYEN_KHOAN: 'Chuyển khoản',
};

export const TRANG_THAI_HO_LABELS: Record<string, string> = {
  DANG_O: 'Đang ở',
  DA_CHUYEN_DI: 'Đã chuyển đi',
};

export const NHOM_KHOAN_THU_LABELS: Record<NhomKhoanThu, string> = {
  DOANH_THU_BQT: 'Doanh thu BQT',
  THU_HO: 'Thu hộ dịch vụ',
  TU_NGUYEN: 'Quỹ tự nguyện',
};

export const NHOM_KHOAN_THU_BADGES: Record<NhomKhoanThu, string> = {
  DOANH_THU_BQT: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
  THU_HO: 'bg-[#EBF0F8] text-[#1E3A6D] border-[#C5D3EB]',
  TU_NGUYEN: 'bg-[#FDF4E3] text-[#8F6820] border-[#F2D69E]',
};
