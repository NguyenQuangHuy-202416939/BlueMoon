export type LoaiXe = 'XE_MAY' | 'O_TO';

export type TrangThaiPhuongTien = 'DANG_GUI' | 'NGUNG_GUI';

export interface HoDangOOption {
  maHGD: string;
  tenHo: string | null;
  maCanHo: string;
  soCanHo: string;
  tang: number;
  dienTich: number;
  tenChuHo: string | null;
  soDienThoaiChuHo: string | null;
}

export interface PhuongTienResponse {
  maPhuongTien: string;
  bienSoXe: string;
  loaiXe: LoaiXe;
  ngayDangKy: string;
  ngayBatDauGui: string;
  ngayKetThucGui: string | null;
  trangThai: TrangThaiPhuongTien;
  maHGD: string;
  tenHo: string | null;
  trangThaiHo: string | null;
  maCanHo: string | null;
  soCanHo: string | null;
  tang: number | null;
  tenChuHo: string | null;
  soDienThoaiChuHo: string | null;
}

export interface PhuongTienCreateRequest {
  maHGD: string;
  bienSoXe: string;
  loaiXe: LoaiXe;
  ngayBatDauGui: string;
}

export interface PhuongTienUpdateRequest {
  maHGD?: string;
  bienSoXe: string;
  loaiXe: LoaiXe;
  ngayBatDauGui: string;
}

export interface PhuongTienStopRequest {
  ngayKetThucGui?: string;
}

export interface PhuongTienSearchParams {
  keyword?: string;
  maHGD?: string;
  loaiXe?: LoaiXe | '';
  trangThai?: TrangThaiPhuongTien | '';
}

export const LOAI_XE_LABELS: Record<LoaiXe, string> = {
  XE_MAY: 'Xe máy',
  O_TO: 'Ô tô',
};

export const LOAI_XE_BADGES: Record<LoaiXe, string> = {
  XE_MAY: 'bg-[#EBF0F8] text-[#1E3A6D] border-[#C5D3EB]',
  O_TO: 'bg-[#FDF4E3] text-[#8F6820] border-[#F2D69E]',
};

export const TRANG_THAI_PT_LABELS: Record<TrangThaiPhuongTien, string> = {
  DANG_GUI: 'Đang gửi',
  NGUNG_GUI: 'Ngừng gửi',
};

export const TRANG_THAI_PT_BADGES: Record<TrangThaiPhuongTien, string> = {
  DANG_GUI: 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]',
  NGUNG_GUI: 'bg-[#F2EDE4] text-[#57534E] border-[#D8CFC0]',
};
